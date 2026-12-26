import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  isSarvamConfigured,
  SarvamError,
  sarvamTextToSpeech,
} from "@/lib/sarvam/client";
import { DEFAULT_TTS_MODEL_ID } from "@/lib/sarvam/models";
import { getCurrentUser } from "@/lib/server/session";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  text: z.string().trim().min(1).max(20_000),
  languageCode: z.string().trim().min(2).max(10).optional(),
});

/**
 * Reads an AI answer aloud using Sarvam Bulbul. The audio is returned as
 * base64 and played in the browser; it is not stored by this app.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "You must be signed in." },
      { status: 401 },
    );
  }

  const limit = await checkRateLimit(`speak:${user.id}`, 20, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many audio requests. Wait a minute and try again." },
      { status: 429 },
    );
  }

  if (!isSarvamConfigured()) {
    return NextResponse.json(
      {
        error:
          "Audio summaries need SARVAM_API_KEY on the server.",
      },
      { status: 503 },
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 },
    );
  }

  const parsed = bodySchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Send text between 1 and 1500 characters." },
      { status: 400 },
    );
  }

  const model = process.env.SARVAM_TTS_MODEL ?? DEFAULT_TTS_MODEL_ID;

  try {
    const result = await sarvamTextToSpeech({
      text: parsed.data.text.slice(0, 2500),
      languageCode: parsed.data.languageCode,
      model,
    });
    return NextResponse.json({
      audioBase64: result.audioBase64,
      mimeType: result.mimeType,
      model: result.model,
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
      { error: "Could not create the audio summary." },
      { status: 502 },
    );
  }
}
