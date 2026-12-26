import { NextResponse } from "next/server";
import { z } from "zod";
import { loadOrganisationSnapshot } from "@/db/services/assistant";
import { getOrganisationAiSettings } from "@/db/services/ai-settings";
import { checkRateLimit } from "@/lib/rate-limit";
import { canViewAnalytics } from "@/lib/rbac";
import {
  runChatAgent,
  type ChatAttachment,
  type ChatTurn,
} from "@/lib/sarvam/chat-agent";
import {
  detectUploadKind,
  isGoogleFormLink,
  MAX_DOCUMENT_BYTES,
} from "@/lib/sarvam/document";
import {
  getCurrentUser,
  getOrganisationAccess,
} from "@/lib/server/session";

export const dynamic = "force-dynamic";

const jsonSchema = z.object({
  message: z.string().trim().max(4000).default(""),
  organisationId: z.string().uuid().optional(),
  language: z.string().trim().min(2).max(10).optional(),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(8000),
      }),
    )
    .max(20)
    .optional(),
  googleFormUrl: z.string().trim().max(500).optional(),
});

function parseHistory(raw: FormDataEntryValue | null): ChatTurn[] {
  if (typeof raw !== "string" || !raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is ChatTurn =>
          Boolean(item) &&
          typeof item === "object" &&
          (item as ChatTurn).role !== undefined &&
          ((item as ChatTurn).role === "user" ||
            (item as ChatTurn).role === "assistant") &&
          typeof (item as ChatTurn).content === "string",
      )
      .slice(-10);
  } catch {
    return [];
  }
}

/**
 * The ChatGPT-style DevRel Assistant. Accepts text, CSV, images, PDFs and
 * Google Forms links. Images and PDFs go through Document AI (Sarvam
 * Vision); the reply is translated with Mayura or Sarvam Translate when
 * the chosen language is not English.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "You must be signed in." },
      { status: 401 },
    );
  }

  const limit = await checkRateLimit(`chat:${user.id}`, 30, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many messages. Wait a minute and try again." },
      { status: 429 },
    );
  }

  const contentType = request.headers.get("content-type") ?? "";
  let message = "";
  let organisationId: string | undefined;
  let language = "en-IN";
  let history: ChatTurn[] = [];
  let attachment: ChatAttachment | undefined;

  if (contentType.includes("multipart/form-data")) {
    const declaredLength = Number(request.headers.get("content-length") ?? "0");
    if (Number.isFinite(declaredLength) && declaredLength > MAX_DOCUMENT_BYTES) {
      return NextResponse.json(
        { error: "The file is too large. Keep it under 20 MB." },
        { status: 413 },
      );
    }
    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      return NextResponse.json(
        { error: "Send the message as multipart form data." },
        { status: 400 },
      );
    }
    message =
      typeof form.get("message") === "string" ? String(form.get("message")) : "";
    organisationId =
      typeof form.get("organisationId") === "string" && form.get("organisationId")
        ? String(form.get("organisationId"))
        : undefined;
    language =
      typeof form.get("language") === "string" && form.get("language")
        ? String(form.get("language"))
        : "en-IN";
    history = parseHistory(form.get("history"));

    const googleFormUrl =
      typeof form.get("googleFormUrl") === "string"
        ? String(form.get("googleFormUrl"))
        : "";
    if (googleFormUrl && isGoogleFormLink(googleFormUrl)) {
      attachment = { kind: "google_form_link", url: googleFormUrl };
    }

    const file = form.get("file");
    if (file instanceof Blob && file.size > 0) {
      const filename =
        typeof form.get("filename") === "string" && form.get("filename")
          ? String(form.get("filename"))
          : "upload";
      const kind = detectUploadKind(filename, file.type);
      if (kind === "csv" || kind === "text") {
        attachment = { kind: "csv", filename, text: await file.text() };
      } else {
        attachment = {
          kind: "document",
          filename,
          blob: file,
          mimeType: file.type,
        };
      }
    }
  } else {
    let payload: unknown;
    try {
      payload = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400 },
      );
    }
    const parsed = jsonSchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Send a message or an attachment." },
        { status: 400 },
      );
    }
    message = parsed.data.message;
    organisationId = parsed.data.organisationId;
    language = parsed.data.language ?? "en-IN";
    history = parsed.data.history ?? [];
    if (parsed.data.googleFormUrl) {
      if (!isGoogleFormLink(parsed.data.googleFormUrl)) {
        return NextResponse.json(
          { error: "Only docs.google.com and forms.gle links are supported." },
          { status: 400 },
        );
      }
      attachment = {
        kind: "google_form_link",
        url: parsed.data.googleFormUrl,
      };
    }
  }

  if (!message.trim() && !attachment) {
    return NextResponse.json(
      { error: "Send a message or attach a file." },
      { status: 400 },
    );
  }

  if (organisationId) {
    const access = await getOrganisationAccess(user.id, organisationId);
    if (!access || !canViewAnalytics(access.role)) {
      return NextResponse.json(
        { error: "You do not have access to this organisation." },
        { status: 403 },
      );
    }
  }

  try {
    const snapshot = organisationId
      ? await loadOrganisationSnapshot(organisationId)
      : null;
    const aiSettings = organisationId
      ? await getOrganisationAiSettings(organisationId)
      : null;
    const result = await runChatAgent({
      message,
      history,
      language,
      organisationName: snapshot?.organisationName,
      organisationSnapshot: snapshot?.snapshotText,
      attachment,
      primaryModel: aiSettings?.primaryChatModel,
      fallbackModel: aiSettings?.fallbackChatModel,
    });
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Could not answer right now." },
      { status: 502 },
    );
  }
}
