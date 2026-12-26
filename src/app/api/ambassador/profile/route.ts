import { NextResponse } from "next/server";
import { z } from "zod";
import {
  AmbassadorNotFoundError,
  AmbassadorProfileError,
  updateAmbassadorProfile,
} from "@/db/services/ambassadors";
import { enforceRateLimit } from "@/lib/rate-limit-http";
import { getWorkspaceContextCached } from "@/lib/server/session";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  displayName: z.string().trim().min(2).max(120),
  stateId: z.string().uuid().nullable().optional(),
  cityId: z.string().uuid().nullable().optional(),
  collegeId: z.string().uuid().nullable().optional(),
  affiliation: z.string().trim().max(160).nullable().optional(),
  publicProfileUrl: z.string().trim().max(500).nullable().optional(),
});

export async function PATCH(request: Request) {
  const context = await getWorkspaceContextCached();
  if (!context) {
    return NextResponse.json(
      { error: "You must be signed in." },
      { status: 401 },
    );
  }
  if (!context.ambassador) {
    return NextResponse.json(
      { error: "Only ambassadors can update this profile." },
      { status: 403 },
    );
  }
  const limited = await enforceRateLimit(
    `ambassador-profile:${context.user.id}`,
    30,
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
      { error: "Check the profile fields and try again." },
      { status: 400 },
    );
  }

  try {
    const profile = await updateAmbassadorProfile({
      ambassadorId: context.ambassador.id,
      organisationId: context.ambassador.organisationId,
      actorUserId: context.user.id,
      displayName: parsed.data.displayName,
      stateId: parsed.data.stateId ?? null,
      cityId: parsed.data.cityId ?? null,
      collegeId: parsed.data.collegeId ?? null,
      affiliation: parsed.data.affiliation ?? null,
      publicProfileUrl: parsed.data.publicProfileUrl || null,
    });
    return NextResponse.json({ ok: true, profile });
  } catch (error) {
    if (error instanceof AmbassadorProfileError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof AmbassadorNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    throw error;
  }
}
