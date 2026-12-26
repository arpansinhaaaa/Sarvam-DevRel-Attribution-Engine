import { NextResponse } from "next/server";
import { z } from "zod";
import { previewActivationBlueprint } from "@/db/services/activation";
import { enforceRateLimit } from "@/lib/rate-limit-http";
import { canViewAnalytics } from "@/lib/rbac";
import {
  getCurrentUser,
  getOrganisationAccess,
} from "@/lib/server/session";
import { CANONICAL_EVENT_NAMES } from "@/lib/telemetry";

export const dynamic = "force-dynamic";

const eventNameSchema = z.enum(CANONICAL_EVENT_NAMES);

const previewSchema = z.object({
  organisationId: z.string().uuid(),
  name: z.string().trim().min(2).max(100).optional(),
  requiredEvents: z.array(eventNameSchema).min(1).max(10),
  supportingEvents: z.array(eventNameSchema).max(10).optional(),
  timeWindowDays: z.number().int().min(1).max(365).optional(),
  builderCriteria: z
    .object({ projectStatus: z.enum(["approved", "any"]) })
    .optional(),
  retentionCriteria: z
    .object({
      windowDays: z.number().int().min(1).max(365),
      activityEvents: z.array(eventNameSchema).min(1).max(10),
    })
    .optional(),
  verificationRules: z.object({ requireVerified: z.boolean() }).optional(),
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
    `activation-blueprint-preview:${user.id}`,
    30,
    60_000,
    "Too many previews. Try again shortly.",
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
  const parsed = previewSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid activation blueprint preview." },
      { status: 400 },
    );
  }
  const access = await getOrganisationAccess(
    user.id,
    parsed.data.organisationId,
  );
  if (!access || access.role === "ambassador" || !canViewAnalytics(access.role)) {
    return NextResponse.json(
      { error: "You do not have access to this organisation." },
      { status: 403 },
    );
  }

  const metrics = await previewActivationBlueprint({
    organisationId: parsed.data.organisationId,
    blueprint: {
      id: null,
      name: parsed.data.name ?? "Preview",
      requiredEvents: parsed.data.requiredEvents,
      supportingEvents: parsed.data.supportingEvents ?? [],
      timeWindowDays: parsed.data.timeWindowDays ?? 30,
      builderCriteria: parsed.data.builderCriteria ?? {
        projectStatus: "approved",
      },
      retentionCriteria: parsed.data.retentionCriteria ?? {
        windowDays: 30,
        activityEvents: [
          "api_call_succeeded",
          "repeated_api_usage",
          "first_api_call_succeeded",
        ],
      },
      verificationRules: parsed.data.verificationRules ?? {
        requireVerified: true,
      },
      isDefault: false,
    },
  });
  return NextResponse.json({ metrics });
}
