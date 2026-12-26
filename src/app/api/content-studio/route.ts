import { NextResponse } from "next/server";
import { z } from "zod";
import { loadOrganisationSnapshot } from "@/db/services/assistant";
import { getOrganisationAiSettings } from "@/db/services/ai-settings";
import { checkRateLimit } from "@/lib/rate-limit";
import { canViewAnalytics } from "@/lib/rbac";
import { generateContent } from "@/lib/sarvam/content-studio";
import {
  getCurrentUser,
  getOrganisationAccess,
} from "@/lib/server/session";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  organisationId: z.string().uuid(),
  brief: z.string().trim().min(10).max(4000),
  format: z.enum([
    "blog_post",
    "social_post",
    "newsletter",
    "event_recap",
    "release_notes",
    "video_script",
  ]),
  tone: z.enum(["professional", "friendly", "concise", "enthusiastic"]),
  language: z.string().trim().min(2).max(10).default("en-IN"),
  audience: z.string().trim().max(200).optional(),
});

/**
 * Content Studio: drafts DevRel content with Sarvam 105B and translates
 * it with Mayura or Sarvam Translate when a non-English language is
 * chosen. The draft is always labelled as AI-generated.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "You must be signed in." },
      { status: 401 },
    );
  }

  const limit = await checkRateLimit(`content-studio:${user.id}`, 15, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many drafts. Wait a minute and try again." },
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
      { error: "Add a brief between 10 and 4000 characters." },
      { status: 400 },
    );
  }

  const access = await getOrganisationAccess(
    user.id,
    parsed.data.organisationId,
  );
  if (!access || !canViewAnalytics(access.role)) {
    return NextResponse.json(
      { error: "You do not have access to this organisation." },
      { status: 403 },
    );
  }

  try {
    const snapshot = await loadOrganisationSnapshot(
      parsed.data.organisationId,
    );
    const aiSettings = await getOrganisationAiSettings(
      parsed.data.organisationId,
    );
    const result = await generateContent({
      brief: parsed.data.brief,
      format: parsed.data.format,
      tone: parsed.data.tone,
      language: parsed.data.language,
      audience: parsed.data.audience,
      organisationName: snapshot.organisationName,
      primaryModel: aiSettings.primaryChatModel,
      fallbackModel: aiSettings.fallbackChatModel,
    });
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Could not draft the content right now." },
      { status: 502 },
    );
  }
}
