import { NextResponse } from "next/server";
import { z } from "zod";
import {
  ActivationDefinitionError,
  createActivationDefinition,
  listActivationDefinitions,
} from "@/db/services/activation";
import { enforceRateLimit } from "@/lib/rate-limit-http";
import { canConfigureScoring, canViewAnalytics } from "@/lib/rbac";
import {
  getCurrentUser,
  getOrganisationAccess,
} from "@/lib/server/session";
import { CANONICAL_EVENT_NAMES } from "@/lib/telemetry";

export const dynamic = "force-dynamic";

const eventNameSchema = z.enum(CANONICAL_EVENT_NAMES);

const builderCriteriaSchema = z.object({
  projectStatus: z.enum(["approved", "any"]),
});

const retentionCriteriaSchema = z.object({
  windowDays: z.number().int().min(1).max(365),
  activityEvents: z.array(eventNameSchema).min(1).max(10),
});

const verificationRulesSchema = z.object({
  requireVerified: z.boolean(),
});

const createSchema = z.object({
  organisationId: z.string().uuid(),
  name: z.string().trim().min(2).max(100),
  requiredEvents: z.array(eventNameSchema).min(1).max(10),
  supportingEvents: z.array(eventNameSchema).max(10).optional(),
  timeWindowDays: z.number().int().min(1).max(365).optional(),
  builderCriteria: builderCriteriaSchema.optional(),
  retentionCriteria: retentionCriteriaSchema.optional(),
  verificationRules: verificationRulesSchema.optional(),
});

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "You must be signed in." },
      { status: 401 },
    );
  }
  const url = new URL(request.url);
  const organisationId = url.searchParams.get("organisationId");
  if (!organisationId || !z.string().uuid().safeParse(organisationId).success) {
    return NextResponse.json(
      { error: "A valid organisationId is required." },
      { status: 400 },
    );
  }
  const access = await getOrganisationAccess(user.id, organisationId);
  if (!access || access.role === "ambassador" || !canViewAnalytics(access.role)) {
    return NextResponse.json(
      { error: "You do not have access to this organisation." },
      { status: 403 },
    );
  }
  const definitions = await listActivationDefinitions(organisationId);
  return NextResponse.json({ definitions });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "You must be signed in." },
      { status: 401 },
    );
  }
  const limited = await enforceRateLimit(
    `activation-definition-create:${user.id}`,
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
  const parsed = createSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid activation definition." },
      { status: 400 },
    );
  }
  const access = await getOrganisationAccess(
    user.id,
    parsed.data.organisationId,
  );
  if (!access || access.role === "ambassador" || !canConfigureScoring(access.role)) {
    return NextResponse.json(
      { error: "Your role cannot configure activation definitions." },
      { status: 403 },
    );
  }
  try {
    const result = await createActivationDefinition({
      organisationId: parsed.data.organisationId,
      actorUserId: user.id,
      name: parsed.data.name,
      requiredEvents: parsed.data.requiredEvents,
      supportingEvents: parsed.data.supportingEvents ?? [],
      timeWindowDays: parsed.data.timeWindowDays,
      builderCriteria: parsed.data.builderCriteria,
      retentionCriteria: parsed.data.retentionCriteria,
      verificationRules: parsed.data.verificationRules,
    });
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof ActivationDefinitionError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error;
  }
}
