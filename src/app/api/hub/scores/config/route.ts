import { NextResponse } from "next/server";
import { z } from "zod";
import { saveScoreConfig } from "@/db/services/hub";
import { enforceRateLimit } from "@/lib/rate-limit-http";
import { canConfigureScoring } from "@/lib/rbac";
import { SCORE_FACTOR_KEYS } from "@/lib/scoring";
import {
  getCurrentUser,
  getOrganisationAccess,
} from "@/lib/server/session";

export const dynamic = "force-dynamic";

const weightsSchema = z.object(
  Object.fromEntries(
    SCORE_FACTOR_KEYS.map((key) => [key, z.number().min(0).max(100)]),
  ) as Record<(typeof SCORE_FACTOR_KEYS)[number], z.ZodNumber>,
);

const bodySchema = z.object({
  organisationId: z.string().uuid(),
  name: z.string().trim().min(1).max(100).optional(),
  weights: weightsSchema,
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
    `score-config:${user.id}`,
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
      { error: "Invalid score weights." },
      { status: 400 },
    );
  }
  const access = await getOrganisationAccess(
    user.id,
    parsed.data.organisationId,
  );
  if (!access || access.role === "ambassador" || !canConfigureScoring(access.role)) {
    return NextResponse.json(
      { error: "Your role cannot configure scoring." },
      { status: 403 },
    );
  }
  const result = await saveScoreConfig({
    organisationId: parsed.data.organisationId,
    actorUserId: user.id,
    name: parsed.data.name,
    weights: parsed.data.weights,
  });
  return NextResponse.json(result, { status: 201 });
}
