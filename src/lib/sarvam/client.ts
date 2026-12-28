import { logger } from "@/lib/logger";
import { SARVAM_API_BASE_URL } from "./models";

export class SarvamError extends Error {
  status: number;
  code: string | null;
  requestId: string | null;

  constructor(
    message: string,
    input: { status: number; code?: string | null; requestId?: string | null },
  ) {
    super(message);
    this.name = "SarvamError";
    this.status = input.status;
    this.code = input.code ?? null;
    this.requestId = input.requestId ?? null;
  }
}

export function isSarvamConfigured(): boolean {
  const key = process.env.SARVAM_API_KEY;
  return typeof key === "string" && key.length > 0;
}

function getApiKey(): string {
  const key = process.env.SARVAM_API_KEY;
  if (!key) {
    throw new SarvamError("Sarvam API key is not configured.", {
      status: 503,
      code: "not_configured",
    });
  }
  return key;
}

const RETRYABLE_STATUS = new Set([429, 503]);
const MAX_ATTEMPTS = 3;
const DEFAULT_DEADLINE_MS = 45_000;

async function sarvamRequest<T>(
  path: string,
  init: RequestInit & { timeoutMs?: number; deadlineMs?: number } = {},
): Promise<T> {
  const apiKey = getApiKey();
  const url = `${SARVAM_API_BASE_URL}${path}`;
  const timeoutMs = init.timeoutMs ?? 30_000;
  const deadline =
    Date.now() + (init.deadlineMs ?? Math.max(timeoutMs, DEFAULT_DEADLINE_MS));
  let attempt = 0;

  while (true) {
    attempt += 1;
    const remaining = deadline - Date.now();
    if (remaining <= 0) {
      throw new SarvamError("Sarvam request timed out.", {
        status: 504,
        code: "timeout",
      });
    }
    const controller = new AbortController();
    const timer = setTimeout(
      () => controller.abort(),
      Math.min(timeoutMs, remaining),
    );
    try {
      const response = await fetch(url, {
        ...init,
        headers: {
          "api-subscription-key": apiKey,
          ...(init.headers ?? {}),
        },
        signal: controller.signal,
      });
      const text = await response.text();
      let body: unknown = null;
      try {
        body = text ? JSON.parse(text) : null;
      } catch {
        body = null;
      }

      if (!response.ok) {
        const errorBody = body as
          | {
              error?: { message?: string; code?: string; request_id?: string };
              message?: string;
              code?: string;
            }
          | null;
        const message =
          errorBody?.error?.message ??
          errorBody?.message ??
          `Sarvam request failed with status ${response.status}.`;
        const code = errorBody?.error?.code ?? errorBody?.code ?? null;
        const requestId =
          errorBody?.error?.request_id ??
          response.headers.get("x-request-id");
        if (RETRYABLE_STATUS.has(response.status) && attempt < MAX_ATTEMPTS) {
          const retryAfter = Number(response.headers.get("retry-after") ?? "0");
          const delay = Math.min(
            5000,
            Math.max(250, retryAfter * 1000 || 250 * attempt),
          );
          if (Date.now() + delay >= deadline) {
            throw new SarvamError("Sarvam request timed out.", {
              status: 504,
              code: "timeout",
            });
          }
          logger.debug("Retrying Sarvam request.", {
            path,
            status: response.status,
            attempt,
          });
          await new Promise((resolve) => setTimeout(resolve, delay));
          continue;
        }
        logger.warn("Sarvam request failed.", {
          path,
          status: response.status,
          code,
          requestId,
          attempt,
        });
        throw new SarvamError(message, {
          status: response.status,
          code,
          requestId,
        });
      }

      return body as T;
    } catch (error) {
      if (error instanceof SarvamError) throw error;
      if (attempt < MAX_ATTEMPTS) {
        const delay = 250 * attempt;
        if (Date.now() + delay >= deadline) {
          throw new SarvamError("Sarvam request timed out.", {
            status: 504,
            code: "timeout",
          });
        }
        await new Promise((resolve) => setTimeout(resolve, delay));
        continue;
      }
      logger.warn("Sarvam request error.", {
        path,
        attempt,
        error: error instanceof Error ? error.message : String(error),
      });
      throw new SarvamError(
        error instanceof Error ? error.message : "Sarvam request failed.",
        { status: 0 },
      );
    } finally {
      clearTimeout(timer);
    }
  }
}

export type SarvamChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export async function sarvamChatCompletion(input: {
  model: string;
  messages: SarvamChatMessage[];
  maxTokens?: number;
  temperature?: number;
  timeoutMs?: number;
  deadlineMs?: number;
}): Promise<{
  content: string;
  model: string;
  usage: { inputTokens: number | null; outputTokens: number | null };
}> {
  const body = await sarvamRequest<{
    model?: string;
    choices?: Array<{ message?: { content?: string | null } }>;
    usage?: {
      prompt_tokens?: number;
      completion_tokens?: number;
      input_tokens?: number;
      output_tokens?: number;
    };
  }>("/v2/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: input.model,
      messages: input.messages,
      max_tokens: input.maxTokens ?? 600,
      ...(input.temperature !== undefined
        ? { temperature: input.temperature }
        : {}),
    }),
    timeoutMs: input.timeoutMs,
    deadlineMs: input.deadlineMs,
  });

  const content = body.choices?.[0]?.message?.content?.trim() ?? "";
  if (!content) {
    throw new SarvamError("Sarvam returned an empty answer.", {
      status: 502,
      code: "empty_response",
    });
  }
  return {
    content,
    model: body.model ?? input.model,
    usage: {
      inputTokens: body.usage?.prompt_tokens ?? body.usage?.input_tokens ?? null,
      outputTokens:
        body.usage?.completion_tokens ?? body.usage?.output_tokens ?? null,
    },
  };
}

export type SarvamDecisionQuestion =
  | {
      type: "noul";
      instructions?: string;
      criteria?: { true: string; false: string };
    }
  | { type: "choice"; instructions?: string; criteria: Record<string, string> }
  | { type: "score"; instructions?: string; criteria: string[] };

export type SarvamDecisionAnswer =
  | { type: "noul"; noul: number }
  | {
      type: "choice";
      choice: string;
      confidence: number;
      probabilities: Record<string, number>;
    }
  | {
      type: "score";
      score: number;
      confidence: number;
      legend: Record<string, string>;
      probabilities: Record<string, number>;
    };

export async function sarvamDecision(input: {
  model: string;
  state: string | Record<string, unknown> | unknown[];
  questions: Record<string, SarvamDecisionQuestion>;
}): Promise<{
  model: string;
  answers: Record<string, SarvamDecisionAnswer>;
  usage: { inputTokens: number | null; outputTokens: number | null };
}> {
  const body = await sarvamRequest<{
    model?: string;
    answers?: Record<string, SarvamDecisionAnswer>;
    usage?: { input_tokens?: number; output_tokens?: number };
  }>("/v2/systemone", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: input.model,
      state: input.state,
      questions: input.questions,
    }),
  });

  return {
    model: body.model ?? input.model,
    answers: body.answers ?? {},
    usage: {
      inputTokens: body.usage?.input_tokens ?? null,
      outputTokens: body.usage?.output_tokens ?? null,
    },
  };
}

/**
 * Browsers record audio with codec parameters such as
 * "audio/webm;codecs=opus". Sarvam accepts only the base media type
 * ("audio/webm"), so strip the parameters before uploading.
 */
function withNormalizedAudioType(file: Blob): Blob {
  const base = file.type.split(";")[0]?.trim().toLowerCase() ?? "";
  if (!base || base === file.type) return file;
  return new Blob([file], { type: base });
}

export async function sarvamSpeechToText(input: {
  file: Blob;
  filename: string;
  languageCode?: string;
  model?: string;
}): Promise<{
  model: string;
  transcript: string;
  languageCode: string | null;
}> {
  const form = new FormData();
  form.append("file", withNormalizedAudioType(input.file), input.filename);
  if (input.languageCode) form.append("language_code", input.languageCode);
  if (input.model) form.append("model", input.model);

  const body = await sarvamRequest<{
    model?: string;
    transcript?: string;
    language_code?: string | null;
  }>("/speech-to-text", {
    method: "POST",
    body: form,
    timeoutMs: 60_000,
  });

  return {
    model: body.model ?? input.model ?? "saaras:v4",
    transcript: body.transcript ?? "",
    languageCode: body.language_code ?? null,
  };
}

export async function sarvamTextToSpeech(input: {
  text: string;
  languageCode?: string;
  speaker?: string;
  model?: string;
}): Promise<{
  model: string;
  audioBase64: string;
  mimeType: string;
}> {
  const body = await sarvamRequest<{
    model?: string;
    audios?: string[];
  }>("/text-to-speech", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: input.model ?? "bulbul:v4-flash",
      text: input.text,
      language_code: input.languageCode ?? "en-IN",
      ...(input.speaker ? { speaker: input.speaker } : {}),
    }),
    timeoutMs: 60_000,
  });

  const audioBase64 = body.audios?.[0] ?? "";
  if (!audioBase64) {
    throw new SarvamError("Sarvam returned no audio.", {
      status: 502,
      code: "empty_audio",
    });
  }
  return {
    model: body.model ?? input.model ?? "bulbul:v4-flash",
    audioBase64,
    mimeType: "audio/wav",
  };
}

export async function sarvamDictateClip(input: {
  file: Blob;
  filename: string;
  languageCode?: string;
  mode?: "transcribe" | "translate" | "verbatim" | "translit" | "codemix";
  model?: string;
}): Promise<{
  model: string;
  transcript: string;
  text: string;
  languageCode: string | null;
  degraded: string | null;
}> {
  const form = new FormData();
  form.append("file", withNormalizedAudioType(input.file), input.filename);
  if (input.languageCode) form.append("language_code", input.languageCode);
  if (input.mode) form.append("mode", input.mode);
  if (input.model) form.append("model", input.model);

  const body = await sarvamRequest<{
    model?: string;
    transcript?: string;
    text?: string;
    language_code?: string | null;
    degraded?: string | null;
  }>("/v2/dictate", {
    method: "POST",
    body: form,
    timeoutMs: 60_000,
  });

  return {
    model: body.model ?? input.model ?? "dictate",
    transcript: body.transcript ?? "",
    text: body.text ?? "",
    languageCode: body.language_code ?? null,
    degraded: body.degraded ?? null,
  };
}

export type SarvamTranslateMode =
  | "formal"
  | "modern-colloquial"
  | "classic-colloquial"
  | "code-mixed";

/**
 * Translates text with Mayura (short and medium text) or Sarvam Translate
 * (long-form text). Both use POST /v2/translate.
 */
export async function sarvamTranslate(input: {
  text: string;
  targetLanguage: string;
  sourceLanguage?: string;
  model?: string;
  mode?: SarvamTranslateMode;
}): Promise<{ translatedText: string; model: string }> {
  const body = await sarvamRequest<{
    translated_text?: string;
    translation?: string;
    output?: string;
    model?: string;
  }>("/translate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      input: input.text,
      source_language_code: input.sourceLanguage ?? "auto",
      target_language_code: input.targetLanguage,
      model: input.model ?? "mayura:v1",
      mode: input.mode ?? "formal",
    }),
    timeoutMs: 60_000,
  });

  const translatedText =
    body.translated_text ?? body.translation ?? body.output ?? "";
  if (!translatedText) {
    throw new SarvamError("Sarvam returned an empty translation.", {
      status: 502,
      code: "empty_translation",
    });
  }
  return {
    translatedText,
    model: body.model ?? input.model ?? "mayura:v1",
  };
}

export async function sarvamEmbeddings(input: {
  texts: string[];
  model?: string;
}): Promise<{ model: string; embeddings: number[][] }> {
  const body = await sarvamRequest<{
    model?: string;
    data?: Array<{ embedding?: number[] }>;
    embeddings?: number[][];
  }>("/v2/embeddings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      input: input.texts,
      model: input.model ?? "embeddinggemma-2",
    }),
  });
  const embeddings =
    body.embeddings ??
    body.data?.map((item) => item.embedding ?? []) ??
    [];
  return {
    model: body.model ?? input.model ?? "embeddinggemma-2",
    embeddings,
  };
}

function collectDocumentText(value: unknown, parts: string[]): void {
  if (typeof value === "string") return;
  if (Array.isArray(value)) {
    for (const item of value) collectDocumentText(item, parts);
    return;
  }
  if (!value || typeof value !== "object") return;
  const record = value as Record<string, unknown>;
  for (const key of ["text", "content", "markdown", "md"]) {
    const candidate = record[key];
    if (typeof candidate === "string" && candidate.trim()) {
      parts.push(candidate.trim());
    }
  }
  for (const [key, child] of Object.entries(record)) {
    if (["text", "content", "markdown", "md"].includes(key)) continue;
    collectDocumentText(child, parts);
  }
}

/**
 * Document AI (Sarvam Vision) Parse job. Submits the file, polls the job
 * until it reaches a terminal status, then reads the text blocks from the
 * results JSON.
 */
export async function sarvamDocumentParse(input: {
  file: Blob;
  filename: string;
  language?: string;
  outputFormat?: "md" | "html" | "json";
  model?: string;
  pollIntervalMs?: number;
  timeoutMs?: number;
}): Promise<{
  jobId: string;
  status: string;
  text: string;
  model: string;
}> {
  const form = new FormData();
  form.append("file", input.file, input.filename);
  form.append("language", input.language ?? "en-IN");
  form.append("output_format", input.outputFormat ?? "md");
  form.append("model", input.model ?? "sarvam-vision-v1");

  const job = await sarvamRequest<{ job_id?: string; status?: string }>(
    "/doc-ai/v1/job/parse",
    { method: "POST", body: form, timeoutMs: 60_000 },
  );
  const jobId = job.job_id;
  if (!jobId) {
    throw new SarvamError("Sarvam Document AI did not return a job id.", {
      status: 502,
      code: "missing_job_id",
    });
  }

  const terminal = new Set([
    "completed",
    "partially_completed",
    "failed",
    "rejected",
  ]);
  let status = job.status ?? "pending";
  const deadline = Date.now() + (input.timeoutMs ?? 90_000);
  while (!terminal.has(status)) {
    if (Date.now() > deadline) {
      throw new SarvamError("Document AI job timed out.", {
        status: 504,
        code: "timeout",
      });
    }
    await new Promise((resolve) =>
      setTimeout(resolve, input.pollIntervalMs ?? 1500),
    );
    const poll = await sarvamRequest<{ status?: string }>(
      `/doc-ai/v1/job/${jobId}/status`,
      { method: "GET" },
    );
    status = poll.status ?? status;
  }
  if (status === "failed" || status === "rejected") {
    throw new SarvamError(`Document AI job ${status}.`, {
      status: 502,
      code: status,
    });
  }

  const results = await sarvamRequest<unknown>(
    `/doc-ai/v1/job/${jobId}/results`,
    { method: "GET" },
  );
  const parts: string[] = [];
  collectDocumentText(results, parts);
  return {
    jobId,
    status,
    text: parts.join("\n\n").trim(),
    model: input.model ?? "sarvam-vision-v1",
  };
}
