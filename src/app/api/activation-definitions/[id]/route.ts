import { NextResponse } from "next/server";
import { z } from "zod";
import {
  ActivationDefinitionError,
  ActivationDefinitionNotFoundError,
  updateActivationDefinition,
} from "@/db/services/activation";
import { canConfigureScoring } from "@/lib/rbac";
import {
  getCurrentUser,
  getOrganisationAccess,
} from "@/lib/server/session";
import { CANONICAL_EVENT_NAMES } from "@/lib/telemetry";
import { isUuid } from "@/lib/validation";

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

const patchSchema = z.object({
  organisationId: z.string().uuid(),
  name: z.string().trim().min(2).max(100).optional(),
  requiredEvents: z.array(eventNameSchema).min(1).max(10).optional(),
  supportingEvents: z.array(eventNameSchema).max(10).optional(),
  timeWindowDays: z.number().int().min(1).max(365).optional(),
  builderCriteria: builderCriteriaSchema.optional(),
  retentionCriteria: retentionCriteriaSchema.optional(),
  verificationRules: verificationRulesSchema.optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!isUuid(id)) {
    return NextResponse.json(
      { error: "Invalid activation definition id." },
      { status: 400 },
    );
  }
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "You must be signed in." },
      { status: 401 },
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
  const parsed = patchSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid activation definition update." },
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
    await updateActivationDefinition({
      organisationId: parsed.data.organisationId,
      definitionId: id,
      actorUserId: user.id,
      name: parsed.data.name,
      requiredEvents: parsed.data.requiredEvents,
      supportingEvents: parsed.data.supportingEvents,
      timeWindowDays: parsed.data.timeWindowDays,
      builderCriteria: parsed.data.builderCriteria,
      retentionCriteria: parsed.data.retentionCriteria,
      verificationRules: parsed.data.verificationRules,
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof ActivationDefinitionNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof ActivationDefinitionError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error;
  }
}
