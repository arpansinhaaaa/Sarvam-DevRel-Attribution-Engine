import { NextResponse } from "next/server";
import { z } from "zod";
import { loadOrganisationSnapshot } from "@/db/services/assistant";
import { getOrganisationAiSettings } from "@/db/services/ai-settings";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  isSarvamConfigured,
  SarvamError,
  sarvamSpeechToText,
  sarvamTextToSpeech,
} from "@/lib/sarvam/client";
import { DEFAULT_STT_MODEL_ID, DEFAULT_TTS_MODEL_ID } from "@/lib/sarvam/models";
import { runVoiceAgentTurn } from "@/lib/sarvam/voice-agent";
import {
  getCurrentUser,
  getOrganisationAccess,
} from "@/lib/server/session";

export const dynamic = "force-dynamic";

const MAX_BYTES = 25 * 1024 * 1024;

const jsonSchema = z.object({
  text: z.string().trim().min(1).max(2000),
  organisationId: z.string().uuid().optional(),
  language: z.string().trim().min(2).max(10).optional(),
  speak: z.boolean().optional(),
});

/**
 * Voice Agents loop: Saaras transcribes the clip, Sarvam 105B answers,
 * Mayura or Sarvam Translate localises the reply, and Bulbul reads it
 * aloud. Audio is returned as base64 and is not stored by this app.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "You must be signed in." },
      { status: 401 },
    );
  }

  const limit = await checkRateLimit(`voice-agent:${user.id}`, 15, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many voice turns. Wait a minute and try again." },
      { status: 429 },
    );
  }

  if (!isSarvamConfigured()) {
    return NextResponse.json(
      {
        error:
          "Voice Agents need SARVAM_API_KEY on the server. You can still type the message.",
      },
      { status: 503 },
    );
  }

  const contentType = request.headers.get("content-type") ?? "";
  let transcript = "";
  let language = "en-IN";
  let organisationId: string | undefined;
  let speak = true;
  let pendingFile: Blob | null = null;
  let pendingFilename = "recording.webm";
  let pendingText: string | null = null;

  if (contentType.includes("multipart/form-data")) {
    const declaredLength = Number(request.headers.get("content-length") ?? "0");
    if (Number.isFinite(declaredLength) && declaredLength > MAX_BYTES) {
      return NextResponse.json(
        { error: "The recording is too large. Keep it under 30 seconds." },
        { status: 413 },
      );
    }
    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      return NextResponse.json(
        { error: "Send the recording as multipart form data." },
        { status: 400 },
      );
    }
    language =
      typeof form.get("language") === "string" && form.get("language")
        ? String(form.get("language"))
        : "en-IN";
    organisationId =
      typeof form.get("organisationId") === "string" &&
      form.get("organisationId")
        ? String(form.get("organisationId"))
        : undefined;
    speak = form.get("speak") !== "false";
    const file = form.get("file");
    if (file instanceof Blob) {
      pendingFile = file;
      pendingFilename =
        typeof form.get("filename") === "string" && form.get("filename")
          ? String(form.get("filename"))
          : "recording.webm";
    } else if (typeof form.get("text") === "string") {
      pendingText = String(form.get("text"));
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
        { error: "Send a message between 1 and 2000 characters." },
        { status: 400 },
      );
    }
    transcript = parsed.data.text;
    language = parsed.data.language ?? "en-IN";
    organisationId = parsed.data.organisationId;
    speak = parsed.data.speak !== false;
  }

  if (organisationId) {
    const access = await getOrganisationAccess(user.id, organisationId);
    if (!access) {
      return NextResponse.json(
        { error: "You do not have access to this organisation." },
        { status: 403 },
      );
    }
  }

  if (pendingFile) {
    const stt = await sarvamSpeechToText({
      file: pendingFile,
      filename: pendingFilename,
      languageCode: language,
      model: process.env.SARVAM_STT_MODEL ?? DEFAULT_STT_MODEL_ID,
    });
    transcript = stt.transcript;
  } else if (pendingText !== null) {
    transcript = pendingText;
  }

  if (!transcript.trim()) {
    return NextResponse.json(
      { error: "No speech was recognised. Try again or type the message." },
      { status: 400 },
    );
  }

  try {
    const snapshot = organisationId
      ? await loadOrganisationSnapshot(organisationId)
      : null;
    const aiSettings = organisationId
      ? await getOrganisationAiSettings(organisationId)
      : null;
    const result = await runVoiceAgentTurn({
      transcript,
      language,
      organisationName: snapshot?.organisationName,
      organisationSnapshot: snapshot?.snapshotText,
      primaryModel: aiSettings?.primaryChatModel,
      fallbackModel: aiSettings?.fallbackChatModel,
    });

    let audioBase64: string | null = null;
    let mimeType: string | null = null;
    if (speak && result.reply) {
      try {
        const tts = await sarvamTextToSpeech({
          text: result.reply,
          languageCode: language,
          model: process.env.SARVAM_TTS_MODEL ?? DEFAULT_TTS_MODEL_ID,
        });
        audioBase64 = tts.audioBase64;
        mimeType = tts.mimeType;
      } catch {
        // The text reply is still useful when audio synthesis fails.
      }
    }

    return NextResponse.json({
      transcript,
      ...result,
      audioBase64,
      mimeType,
    });
  } catch (error) {
    if (error instanceof SarvamError) {
      const status = error.status === 0 ? 502 : error.status;
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: status >= 400 && status < 600 ? status : 502 },
      );
    }
    return NextResponse.json(
      { error: "Could not run the voice agent right now." },
      { status: 502 },
    );
  }
}
