import { randomUUID } from "node:crypto";
import {
  MANAGED_AGENTS_BASE_URL,
  MANAGED_AGENTS_ORIGIN_HEADER,
  MANAGED_AGENTS_ORIGIN_VALUE,
} from "@/lib/cowork";

export class CoworkError extends Error {
  status: number;

  constructor(message: string, status = 502) {
    super(message);
    this.name = "CoworkError";
    this.status = status;
  }
}

export function isCoworkConfigured(): boolean {
  return Boolean(
    process.env.SARVAM_API_KEY && process.env.SARVAM_COWORK_AGENT_ID,
  );
}

function extractParts(parts: unknown): string | null {
  if (!Array.isArray(parts)) return null;
  const texts: string[] = [];
  for (const part of parts) {
    if (part && typeof part === "object") {
      const text = (part as Record<string, unknown>).text;
      if (typeof text === "string") texts.push(text);
    }
  }
  return texts.length > 0 ? texts.join("") : null;
}

function extractDeltaFromObject(value: unknown): string | null {
  if (!value || typeof value !== "object") return null;
  const obj = value as Record<string, unknown>;
  if (typeof obj.delta === "string" && obj.delta.length > 0) return obj.delta;
  if (obj.delta && typeof obj.delta === "object") {
    const nested = obj.delta as Record<string, unknown>;
    if (typeof nested.text === "string") return nested.text;
    if (typeof nested.content === "string") return nested.content;
  }
  const choices = obj.choices;
  if (Array.isArray(choices) && choices[0] && typeof choices[0] === "object") {
    const choice = choices[0] as Record<string, unknown>;
    const delta = choice.delta as Record<string, unknown> | undefined;
    if (delta && typeof delta.content === "string") return delta.content;
  }
  return null;
}

function extractTextFromObject(value: unknown): string | null {
  if (!value || typeof value !== "object") return null;
  const obj = value as Record<string, unknown>;
  if (typeof obj.output_text === "string" && obj.output_text.trim()) {
    return obj.output_text;
  }
  if (typeof obj.text === "string" && obj.text.trim()) return obj.text;
  if (typeof obj.content === "string" && obj.content.trim()) {
    return obj.content;
  }
  const message = obj.message as Record<string, unknown> | undefined;
  if (message) {
    const partsText = extractParts(message.parts);
    if (partsText) return partsText;
  }
  const partsText = extractParts(obj.parts);
  if (partsText) return partsText;
  const choices = obj.choices;
  if (Array.isArray(choices) && choices[0] && typeof choices[0] === "object") {
    const choice = choices[0] as Record<string, unknown>;
    const msg = choice.message as Record<string, unknown> | undefined;
    if (msg && typeof msg.content === "string" && msg.content.trim()) {
      return msg.content;
    }
  }
  const response = obj.response as Record<string, unknown> | undefined;
  if (response && Array.isArray(response.output)) {
    const texts: string[] = [];
    for (const item of response.output) {
      if (item && typeof item === "object") {
        const content = (item as Record<string, unknown>).content;
        if (Array.isArray(content)) {
          for (const part of content) {
            if (part && typeof part === "object") {
              const text = (part as Record<string, unknown>).text;
              if (typeof text === "string") texts.push(text);
            }
          }
        }
      }
    }
    if (texts.length > 0) return texts.join("");
  }
  return null;
}

/**
 * Tolerant parser for Managed Agents responses. The API may stream SSE
 * deltas or return a single JSON body; both are reduced to plain text.
 */
export function extractCoworkText(raw: string, contentType: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  const isSse =
    contentType.includes("text/event-stream") || /^data:/m.test(trimmed);
  if (!isSse) {
    try {
      const parsed: unknown = JSON.parse(trimmed);
      const text = extractTextFromObject(parsed);
      if (text) return text.trim();
    } catch {
      // Not JSON; fall through to plain text.
    }
    return trimmed;
  }

  const deltas: string[] = [];
  const fullTexts: string[] = [];
  for (const line of trimmed.split(/\r?\n/)) {
    const dataLine = line.startsWith("data:") ? line.slice(5).trim() : null;
    if (!dataLine || dataLine === "[DONE]") continue;
    let parsed: unknown;
    try {
      parsed = JSON.parse(dataLine);
    } catch {
      continue;
    }
    const delta = extractDeltaFromObject(parsed);
    if (delta) deltas.push(delta);
    const full = extractTextFromObject(parsed);
    if (full) fullTexts.push(full);
  }
  if (deltas.length > 0) return deltas.join("").trim();
  if (fullTexts.length > 0) return fullTexts[fullTexts.length - 1].trim();
  return "";
}

/**
 * Runs the connected CoWork agent through the Managed Agents REST API.
 * The agent only drafts; a person reviews and publishes.
 */
export async function runCoworkDraft(input: {
  prompt: string;
  timeoutMs?: number;
}): Promise<{ draft: string; agentId: string; sessionId: string }> {
  const apiKey = process.env.SARVAM_API_KEY;
  const agentId = process.env.SARVAM_COWORK_AGENT_ID;
  if (!apiKey || !agentId) {
    throw new CoworkError(
      "CoWork is not configured. Add SARVAM_API_KEY and SARVAM_COWORK_AGENT_ID to .env.local.",
      503,
    );
  }
  const base =
    process.env.SARVAM_MANAGED_AGENTS_BASE_URL ?? MANAGED_AGENTS_BASE_URL;
  const headers = {
    Authorization: `Bearer ${apiKey}`,
    [MANAGED_AGENTS_ORIGIN_HEADER]: MANAGED_AGENTS_ORIGIN_VALUE,
    "Content-Type": "application/json",
  };
  const timeoutMs = input.timeoutMs ?? 120_000;

  let conversationResponse: Response;
  try {
    conversationResponse = await fetch(`${base}/v1/conversations`, {
      method: "POST",
      headers,
      body: JSON.stringify({ agentId }),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    throw new CoworkError(
      `Could not reach the CoWork agent: ${
        error instanceof Error ? error.message : "network error"
      }`,
    );
  }
  if (!conversationResponse.ok) {
    const body = await conversationResponse.text().catch(() => "");
    throw new CoworkError(
      `CoWork rejected the conversation (${conversationResponse.status}). ${body.slice(0, 200)}`.trim(),
      conversationResponse.status === 401 || conversationResponse.status === 403
        ? 502
        : conversationResponse.status,
    );
  }
  const conversation = (await conversationResponse.json().catch(() => null)) as
    | { id?: string }
    | null;
  const sessionId = conversation?.id;
  if (!sessionId) {
    throw new CoworkError("CoWork did not return a conversation ID.");
  }

  let response: Response;
  try {
    response = await fetch(`${base}/v1/responses`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        id: sessionId,
        agentId,
        message: {
          id: randomUUID(),
          role: "user",
          parts: [{ type: "text", text: input.prompt }],
        },
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    throw new CoworkError(
      `Could not send the report to CoWork: ${
        error instanceof Error ? error.message : "network error"
      }`,
    );
  }
  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new CoworkError(
      `CoWork rejected the message (${response.status}). ${body.slice(0, 200)}`.trim(),
      response.status === 401 || response.status === 403
        ? 502
        : response.status,
    );
  }

  const raw = await response.text();
  const draft = extractCoworkText(raw, response.headers.get("content-type") ?? "");
  if (!draft) {
    throw new CoworkError("CoWork returned an empty draft.");
  }
  return { draft, agentId, sessionId };
}
