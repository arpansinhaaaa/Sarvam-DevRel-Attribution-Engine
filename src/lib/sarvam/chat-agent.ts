import { runSarvamChat, type SarvamChatMessage } from "./chat";
import {
  csvSummaryToText,
  detectUploadKind,
  parseCsv,
  parseUploadedDocument,
  summarizeCsv,
} from "./document";
import { languageLabel } from "./languages";
import { translateText } from "./translate";

export type ChatTurn = {
  role: "user" | "assistant";
  content: string;
};

export type ChatAttachment =
  | { kind: "csv"; filename: string; text: string }
  | { kind: "document"; filename: string; blob: Blob; mimeType: string }
  | { kind: "google_form_link"; url: string };

export type ChatAgentResult = {
  reply: string;
  modelId: string;
  liveModelCall: boolean;
  usedFallback: boolean;
  language: string;
  languageLabel: string;
  translated: boolean;
  attachmentSummary: string | null;
  usedDocumentAI: boolean;
  caveats: string[];
};

const PRODUCT_KNOWLEDGE = `You are the DevRel Assistant inside BuildTrail, a workspace for developer relations teams.

What the product does:
- Tracks ambassadors, events, campaigns, projects, journeys, geography, leaderboards and analytics.
- Uses one canonical event pipeline. Every event carries provenance: verified, observed, derived, imported or simulated. Simulated data is excluded from production reports.
- Verified API activations count only integration_verified or admin_verified events from integration or admin sources.
- Missing telemetry is shown as "not connected", never as zero.
- Pages: Overview, Ambassadors, Journeys, Evidence Graph, Events, Campaigns, Projects, Leaderboards, Geography, Analytics, AI Insights, Reports, Integrations, Settings, plus the new Assistant, Translate, Documents, Voice Agent and Content Studio pages.
- Sarvam products in use: Sarvam 105B (chat and summaries), Sarvam Prism (decision flags), Saaras (speech to text), Bulbul (text to speech), Dictate (voice notes), Mayura and Sarvam Translate (translation), Document AI / Sarvam Vision (document parsing), Voice Agents (voice loop), Content Studio (content drafting), Token Factory (model fallback), CoWork and Managed Agents (weekly report agent), and Embeddings (semantic search).

Rules:
- Never invent numbers, names, emails or quotes. Use only the supplied organisation snapshot, attachment content and conversation.
- If a number is not supplied, say it is not available in this workspace.
- When the user uploads a CSV, image, PDF or Google Forms link, explain what you found and ask a focused follow-up question.
- Keep answers clear and practical. Use short paragraphs and bullet lists when helpful.`;

function buildSystemPrompt(input: {
  mode: "chat" | "voice";
  organisationName?: string;
  organisationSnapshot?: string;
  attachmentSummary?: string | null;
}): string {
  const parts = [PRODUCT_KNOWLEDGE];
  if (input.organisationName) {
    parts.push(`Current organisation: ${input.organisationName}.`);
  }
  if (input.organisationSnapshot) {
    parts.push(
      `Organisation snapshot (aggregates only):\n${input.organisationSnapshot}`,
    );
  }
  if (input.attachmentSummary) {
    parts.push(
      `Attachment content supplied by the user:\n${input.attachmentSummary}`,
    );
  }
  if (input.mode === "voice") {
    parts.push(
      "This is a voice conversation. Keep the reply under 80 words, use plain spoken language and avoid markdown tables.",
    );
  }
  parts.push(
    "Answer in English. The app translates the reply to the user's chosen language when needed.",
  );
  return parts.join("\n\n");
}

function extractTitle(html: string): string | null {
  const match = html.match(/<title[^>]*>([^<]*)<\/title>/i);
  const title = match?.[1]?.trim();
  return title && title.length > 0 ? title : null;
}

function extractFormQuestions(html: string): string[] {
  const marker = "FB_PUBLIC_LOAD_DATA_";
  const start = html.indexOf(marker);
  if (start === -1) return [];
  const equals = html.indexOf("=", start);
  if (equals === -1) return [];
  const arrayStart = html.indexOf("[", equals);
  if (arrayStart === -1) return [];
  let depth = 0;
  let inString = false;
  let escaped = false;
  let end = -1;
  for (let index = arrayStart; index < html.length; index += 1) {
    const char = html[index];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (char === "\\") {
        escaped = true;
      } else if (char === '"') {
        inString = false;
      }
      continue;
    }
    if (char === '"') {
      inString = true;
      continue;
    }
    if (char === "[") depth += 1;
    if (char === "]") {
      depth -= 1;
      if (depth === 0) {
        end = index;
        break;
      }
    }
  }
  if (end === -1) return [];
  try {
    const parsed: unknown = JSON.parse(html.slice(arrayStart, end + 1));
    const data = parsed as unknown[];
    const items = (data?.[1] as unknown[])?.[1];
    if (!Array.isArray(items)) return [];
    const questions: string[] = [];
    for (const item of items) {
      if (Array.isArray(item) && typeof item[1] === "string") {
        const title = item[1].trim();
        if (title) questions.push(title);
      }
    }
    return questions.slice(0, 40);
  } catch {
    return [];
  }
}

export async function fetchGoogleFormSummary(
  url: string,
): Promise<{ ok: boolean; text: string }> {
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url);
  } catch {
    return { ok: false, text: "That Google Forms link is not a valid URL." };
  }
  const allowedHosts = new Set(["docs.google.com", "forms.gle"]);
  if (!allowedHosts.has(parsedUrl.hostname)) {
    return {
      ok: false,
      text: "Only docs.google.com and forms.gle links are supported.",
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);
  try {
    const response = await fetch(parsedUrl.toString(), {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: { "User-Agent": "DevRelAttributionEngine/1.0" },
    });
    if (!response.ok) {
      return {
        ok: false,
        text: `Google Forms returned status ${response.status}. Make sure the form is public, or export responses as CSV and upload that instead.`,
      };
    }
    const html = await response.text();
    const title = extractTitle(html);
    const questions = extractFormQuestions(html);
    const lines: string[] = [];
    lines.push(`Google Form: ${title ?? "Untitled form"}`);
    if (questions.length > 0) {
      lines.push("Questions:");
      for (const question of questions) lines.push(`- ${question}`);
    } else {
      lines.push(
        "The form questions could not be read from the page. Export the responses as CSV and upload that file to analyse answers.",
      );
    }
    return { ok: true, text: lines.join("\n") };
  } catch {
    return {
      ok: false,
      text: "Could not reach Google Forms. Check the link, or export the responses as CSV and upload that file instead.",
    };
  } finally {
    clearTimeout(timer);
  }
}

async function prepareAttachment(
  attachment: ChatAttachment | undefined,
): Promise<{
  summary: string | null;
  usedDocumentAI: boolean;
  error: string | null;
}> {
  if (!attachment) {
    return { summary: null, usedDocumentAI: false, error: null };
  }
  try {
    if (attachment.kind === "csv") {
      const parsed = parseCsv(attachment.text);
      const summary = summarizeCsv(parsed);
      return {
        summary: `CSV file: ${attachment.filename}\n${csvSummaryToText(summary)}`,
        usedDocumentAI: false,
        error: null,
      };
    }
    if (attachment.kind === "google_form_link") {
      const result = await fetchGoogleFormSummary(attachment.url);
      return {
        summary: result.text,
        usedDocumentAI: false,
        error: result.ok ? null : result.text,
      };
    }
    const kind = detectUploadKind(attachment.filename, attachment.mimeType);
    if (kind === "unsupported") {
      return {
        summary: null,
        usedDocumentAI: false,
        error: "Upload a CSV, image, PDF, or plain text file.",
      };
    }
    const parsed = await parseUploadedDocument({
      file: attachment.blob,
      filename: attachment.filename,
      mimeType: attachment.mimeType,
      summarize: false,
    });
    const text = parsed.text.trim();
    return {
      summary: `File: ${attachment.filename} (${parsed.kind})\n${text.slice(0, 12_000)}`,
      usedDocumentAI: parsed.kind === "image" || parsed.kind === "pdf",
      error: null,
    };
  } catch (error) {
    return {
      summary: null,
      usedDocumentAI: false,
      error:
        error instanceof Error
          ? error.message
          : "Could not read the attachment.",
    };
  }
}

function deterministicReply(input: {
  message: string;
  attachmentSummary: string | null;
  attachmentError: string | null;
}): string {
  const lines: string[] = [];
  if (input.attachmentError) {
    lines.push(`I could not read the attachment: ${input.attachmentError}`);
  } else if (input.attachmentSummary) {
    lines.push("Here is what I found in the attachment:");
    lines.push("");
    lines.push(input.attachmentSummary);
    lines.push("");
  }
  lines.push(
    "Live AI answers need SARVAM_API_KEY on the server. Add the key to .env.local and try again for a full answer.",
  );
  if (!input.attachmentSummary && !input.attachmentError) {
    lines.push(
      "You can still upload a CSV, image, PDF or Google Forms link, and I will read it for you.",
    );
  }
  return lines.join("\n");
}

/**
 * Runs one turn of the ChatGPT-style assistant. It accepts a text message,
 * optional conversation history and an optional attachment (CSV, image,
 * PDF or Google Forms link). Images and PDFs go through Document AI
 * (Sarvam Vision). The reply is translated with Mayura or Sarvam Translate
 * when the user's chosen language is not English.
 */
export async function runChatAgent(input: {
  message: string;
  history?: ChatTurn[];
  language?: string;
  mode?: "chat" | "voice";
  organisationName?: string;
  organisationSnapshot?: string;
  attachment?: ChatAttachment;
  primaryModel?: string;
  fallbackModel?: string;
}): Promise<ChatAgentResult> {
  const language = input.language ?? "en-IN";
  const mode = input.mode ?? "chat";
  const prepared = await prepareAttachment(input.attachment);
  const caveats: string[] = [];

  if (prepared.error) {
    caveats.push(prepared.error);
  }

  const history = (input.history ?? []).slice(-10);
  const messages: SarvamChatMessage[] = [
    {
      role: "system",
      content: buildSystemPrompt({
        mode,
        organisationName: input.organisationName,
        organisationSnapshot: input.organisationSnapshot,
        attachmentSummary: prepared.summary,
      }),
    },
    ...history.map((turn) => ({
      role: turn.role,
      content: turn.content,
    })),
    {
      role: "user",
      content: input.message.trim() || "Describe the attachment.",
    },
  ];

  const chat = await runSarvamChat({
    messages,
    task: "copilot",
    primaryModel: input.primaryModel,
    fallbackModel: input.fallbackModel,
    maxTokens: mode === "voice" ? 220 : 700,
    temperature: 0.3,
  });

  if (!chat.liveModelCall) {
    return {
      reply: deterministicReply({
        message: input.message,
        attachmentSummary: prepared.summary,
        attachmentError: prepared.error,
      }),
      modelId: chat.modelId,
      liveModelCall: false,
      usedFallback: false,
      language,
      languageLabel: languageLabel(language),
      translated: false,
      attachmentSummary: prepared.summary,
      usedDocumentAI: prepared.usedDocumentAI,
      caveats,
    };
  }

  let reply = chat.content;
  let translated = false;
  if (language !== "en-IN") {
    try {
      const result = await translateText({
        text: reply,
        targetLanguage: language,
        sourceLanguage: "en-IN",
      });
      reply = result.translatedText;
      translated = true;
    } catch {
      caveats.push(
        "Translation was not available, so the reply is in English.",
      );
    }
  }

  return {
    reply,
    modelId: chat.modelId,
    liveModelCall: true,
    usedFallback: chat.usedFallback,
    language,
    languageLabel: languageLabel(language),
    translated,
    attachmentSummary: prepared.summary,
    usedDocumentAI: prepared.usedDocumentAI,
    caveats,
  };
}
