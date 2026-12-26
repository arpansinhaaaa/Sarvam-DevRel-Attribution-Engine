import { NextResponse } from "next/server";
import { z } from "zod";
import {
  AiSettingsError,
  saveOrganisationAiSettings,
} from "@/db/services/ai-settings";
import { enforceRateLimit } from "@/lib/rate-limit-http";
import { canConfigureAi } from "@/lib/rbac";
import {
  getCurrentUser,
  getOrganisationAccess,
} from "@/lib/server/session";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  organisationId: z.string().uuid(),
  primaryChatModel: z.string().min(1).max(100),
  fallbackChatModel: z.string().min(1).max(100),
});

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "You must be signed in." },
      { status: 401 },
    );
  }

  const limited = await enforceRateLimit(
    `settings-ai:${user.id}`,
    60,
    60_000,
    "Too many requests. Try again shortly.",
  );
  if (limited) return limited;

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
      { error: "Choose a valid primary and fallback model." },
      { status: 400 },
    );
  }

  const access = await getOrganisationAccess(
    user.id,
    parsed.data.organisationId,
  );
  if (!access || access.role === "ambassador" || !canConfigureAi(access.role)) {
    return NextResponse.json(
      { error: "Your role cannot change AI settings." },
      { status: 403 },
    );
  }

  try {
    const settings = await saveOrganisationAiSettings({
      organisationId: parsed.data.organisationId,
      actorUserId: user.id,
      primaryChatModel: parsed.data.primaryChatModel,
      fallbackChatModel: parsed.data.fallbackChatModel,
    });
    return NextResponse.json({ ok: true, settings });
  } catch (error) {
    if (error instanceof AiSettingsError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error;
  }
}
