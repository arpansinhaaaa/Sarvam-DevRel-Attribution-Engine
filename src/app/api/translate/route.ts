import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit } from "@/lib/rate-limit";
import { SarvamError } from "@/lib/sarvam/client";
import { TranslateError, translateText } from "@/lib/sarvam/translate";
import { getCurrentUser } from "@/lib/server/session";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  text: z.string().trim().min(1).max(20_000),
  targetLanguage: z.string().trim().min(2).max(10),
  sourceLanguage: z.string().trim().min(2).max(10).optional(),
  model: z.enum(["mayura:v1", "sarvam-translate:v1"]).optional(),
  mode: z
    .enum(["formal", "modern-colloquial", "classic-colloquial", "code-mixed"])
    .optional(),
});

/**
 * Translates text with Mayura (short and medium text) or Sarvam Translate
 * (long-form text). The model is chosen from the text length unless the
 * caller asks for one.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "You must be signed in." },
      { status: 401 },
    );
  }

  const limit = await checkRateLimit(`translate:${user.id}`, 30, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many translations. Wait a minute and try again." },
      { status: 429 },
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
      { error: "Add text and choose a supported target language." },
      { status: 400 },
    );
  }

  try {
    const result = await translateText({
      text: parsed.data.text,
      targetLanguage: parsed.data.targetLanguage,
      sourceLanguage: parsed.data.sourceLanguage,
      model: parsed.data.model,
      mode: parsed.data.mode,
    });
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof TranslateError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }
    if (error instanceof SarvamError) {
      const status = error.status === 0 ? 502 : error.status;
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: status >= 400 && status < 600 ? status : 502 },
      );
    }
    return NextResponse.json(
      { error: "Could not translate the text right now." },
      { status: 502 },
    );
  }
}
