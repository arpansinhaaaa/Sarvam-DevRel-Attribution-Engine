import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  isSarvamConfigured,
  SarvamError,
  sarvamDictateClip,
} from "@/lib/sarvam/client";
import { DEFAULT_DICTATE_MODEL_ID } from "@/lib/sarvam/models";
import {
  getCurrentUser,
  getOrganisationAccess,
} from "@/lib/server/session";

export const dynamic = "force-dynamic";

const MAX_BYTES = 25 * 1024 * 1024;

const fieldsSchema = z.object({
  organisationId: z.string().uuid().optional(),
  languageCode: z.string().trim().min(2).max(10).optional(),
  mode: z
    .enum(["transcribe", "translate", "verbatim", "translit", "codemix"])
    .optional(),
});

/**
 * Dictate voice notes: records a short clip in the browser and returns a
 * transcript the user can edit before saving. The audio is sent to Sarvam
 * Dictate and is not stored by this app.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "You must be signed in." },
      { status: 401 },
    );
  }

  const limit = await checkRateLimit(`dictate:${user.id}`, 20, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many voice notes. Wait a minute and try again." },
      { status: 429 },
    );
  }

  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BYTES) {
    return NextResponse.json(
      { error: "The recording is too large. Keep it under 30 seconds." },
      { status: 413 },
    );
  }

  if (!isSarvamConfigured()) {
    return NextResponse.json(
      {
        error:
          "Voice notes need SARVAM_API_KEY on the server. You can still type the note.",
      },
      { status: 503 },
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

  const parsed = fieldsSchema.safeParse({
    organisationId: form.get("organisationId") || undefined,
    languageCode: form.get("languageCode") || undefined,
    mode: form.get("mode") || undefined,
  });
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid voice note options." },
      { status: 400 },
    );
  }

  if (parsed.data.organisationId) {
    const access = await getOrganisationAccess(
      user.id,
      parsed.data.organisationId,
    );
    if (!access) {
      return NextResponse.json(
        { error: "You do not have access to this organisation." },
        { status: 403 },
      );
    }
  }

  const file = form.get("file");
  if (!(file instanceof Blob)) {
    return NextResponse.json(
      { error: "No recording was attached." },
      { status: 400 },
    );
  }
  if (file.size === 0) {
    return NextResponse.json(
      { error: "The recording is empty." },
      { status: 400 },
    );
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: "The recording is too large. Keep it under 30 seconds." },
      { status: 413 },
    );
  }

  const filename =
    file instanceof File && file.name ? file.name : "voice-note.webm";
  const model = process.env.SARVAM_DICTATE_MODEL ?? DEFAULT_DICTATE_MODEL_ID;

  try {
    const result = await sarvamDictateClip({
      file,
      filename,
      languageCode: parsed.data.languageCode,
      mode: parsed.data.mode,
      model,
    });
    return NextResponse.json({
      transcript: result.transcript || result.text,
      model: result.model,
      languageCode: result.languageCode,
      degraded: result.degraded,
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
      { error: "Could not transcribe the voice note." },
      { status: 502 },
    );
  }
}
