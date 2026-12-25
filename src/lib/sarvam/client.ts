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

async function sarvamRequest<T>(
  path: string,
  init: RequestInit & { timeoutMs?: number } = {},
): Promise<T> {
  const apiKey = getApiKey();
  const url = `${SARVAM_API_BASE_URL}${path}`;
  const timeoutMs = init.timeoutMs ?? 30_000;
  let attempt = 0;

  while (true) {
    attempt += 1;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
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
          await new Promise((resolve) => setTimeout(resolve, delay));
          continue;
        }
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
        await new Promise((resolve) => setTimeout(resolve, 250 * attempt));
        continue;
      }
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
  form.append("file", input.file, input.filename);
  if (input.languageCode) form.append("language_code", input.languageCode);
  if (input.model) form.append("model", input.model);

  const body = await sarvamRequest<{
    model?: string;
    transcript?: string;
    language_code?: string | null;
  }>("/v2/speech-to-text", {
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
  }>("/v2/text-to-speech", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: input.model ?? "bulbul:v4-flash",
      text: input.text,
      language_code: input.languageCode ?? "en-IN",
      speaker: input.speaker ?? "anushka",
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
  form.append("file", input.file, input.filename);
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
