import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { auditLogs, projectSubmissions } from "@/db/schema";
import { createParticipant } from "@/db/services/events";
import {
  ingestCanonicalEvents,
  TelemetryValidationError,
  validateEventReferences,
} from "@/db/services/telemetry";
import { checkRateLimit } from "@/lib/rate-limit";
import { simulatedDataKey } from "@/lib/cache-keys";
import { invalidateCacheKey } from "@/lib/shared-cache";
import { canManageProgramme } from "@/lib/rbac";
import {
  getCurrentUser,
  getOrganisationAccess,
} from "@/lib/server/session";
import {
  generateEventId,
  type CanonicalEventInput,
  type CanonicalEventName,
} from "@/lib/telemetry";

export const dynamic = "force-dynamic";

const actionSchema = z.enum([
  "full_journey",
  "account_created",
  "api_key_created",
  "first_api_call",
  "api_call_failed",
  "repeated_usage",
  "project_created",
  "developer_returned",
]);

const bodySchema = z.object({
  organisationId: z.string().uuid(),
  action: actionSchema,
  participantId: z.string().uuid().optional(),
  participantName: z.string().trim().min(1).max(100).optional(),
  campaignId: z.string().uuid().optional(),
  campaignSourceId: z.string().uuid().optional(),
  ambassadorId: z.string().uuid().optional(),
  eventRecordId: z.string().uuid().optional(),
});

const SINGLE_ACTION_EVENTS: Record<
  Exclude<z.infer<typeof actionSchema>, "full_journey">,
  CanonicalEventName
> = {
  account_created: "developer_account_created",
  api_key_created: "api_key_created",
  first_api_call: "first_api_call_succeeded",
  api_call_failed: "api_call_failed",
  repeated_usage: "repeated_api_usage",
  project_created: "project_created",
  developer_returned: "developer_returned",
};

const FULL_JOURNEY_STEPS: Array<{
  eventName: CanonicalEventName;
  offsetMs: number;
}> = [
  { eventName: "developer_account_created", offsetMs: 0 },
  { eventName: "api_key_created", offsetMs: 2 * 60_000 },
  { eventName: "api_call_failed", offsetMs: 3 * 60_000 },
  { eventName: "first_api_call_succeeded", offsetMs: 5 * 60_000 },
  { eventName: "api_call_succeeded", offsetMs: 86_400_000 },
  { eventName: "repeated_api_usage", offsetMs: 86_400_000 + 5 * 60_000 },
  { eventName: "project_created", offsetMs: 2 * 86_400_000 },
  { eventName: "project_submitted", offsetMs: 2 * 86_400_000 + 10 * 60_000 },
  { eventName: "developer_returned", offsetMs: 7 * 86_400_000 },
];

/**
 * Simulated developer platform. Every event goes through the canonical
 * pipeline with source_type=simulated and verification_status=simulated,
 * so it is visibly labelled and excluded from production reports.
 */
export async function POST(request: Request) {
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
  const parsed = bodySchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid simulator request." },
      { status: 400 },
    );
  }
  const access = await getOrganisationAccess(
    user.id,
    parsed.data.organisationId,
  );
  if (!access || access.role === "ambassador" || !canManageProgramme(access.role)) {
    return NextResponse.json(
      { error: "Your role cannot run the simulator." },
      { status: 403 },
    );
  }

  const limit = await checkRateLimit(`simulator:${user.id}`, 30, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many simulator runs. Wait a minute and try again." },
      { status: 429 },
    );
  }

  try {
    await validateEventReferences({
      organisationId: parsed.data.organisationId,
      participantId: parsed.data.participantId ?? null,
      ambassadorId: parsed.data.ambassadorId ?? null,
      campaignId: parsed.data.campaignId ?? null,
      campaignSourceId: parsed.data.campaignSourceId ?? null,
      eventRecordId: parsed.data.eventRecordId ?? null,
    });
  } catch (error) {
    if (error instanceof TelemetryValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error;
  }

  let participantId = parsed.data.participantId;
  if (!participantId) {
    const created = await createParticipant({
      organisationId: parsed.data.organisationId,
      displayName:
        parsed.data.participantName ??
        `Demo Developer ${Math.floor(Math.random() * 9000 + 1000)}`,
    });
    participantId = created.id;
  }

  const baseMetadata = {
    event_category: "simulated_demo",
    integration_provider: "simulator",
  };
  const common = {
    participantId,
    campaignId: parsed.data.campaignId,
    campaignSourceId: parsed.data.campaignSourceId,
    ambassadorId: parsed.data.ambassadorId,
    eventRecordId: parsed.data.eventRecordId,
    environment: "demo" as const,
    metadata: baseMetadata,
  };

  let events: CanonicalEventInput[];
  if (parsed.data.action === "full_journey") {
    const base = Date.now() - 7 * 86_400_000;
    events = FULL_JOURNEY_STEPS.map((step) => ({
      ...common,
      eventId: generateEventId("sim"),
      eventName: step.eventName,
      occurredAt: new Date(base + step.offsetMs).toISOString(),
    }));
  } else {
    events = [
      {
        ...common,
        eventId: generateEventId("sim"),
        eventName: SINGLE_ACTION_EVENTS[parsed.data.action],
        occurredAt: new Date().toISOString(),
      },
    ];
  }

  const result = await ingestCanonicalEvents({
    organisationId: parsed.data.organisationId,
    sourceType: "simulated",
    verificationStatus: "simulated",
    events,
  });
  await invalidateCacheKey(simulatedDataKey(parsed.data.organisationId));

  const db = getDb();
  await db.insert(auditLogs).values({
    organisationId: parsed.data.organisationId,
    actorUserId: user.id,
    action: "simulator.events_ingested",
    resourceType: "participant",
    resourceId: participantId,
    metadata: {
      action: parsed.data.action,
      accepted: result.accepted,
      duplicates: result.duplicates,
      rejected: result.rejected.length,
    },
  });

  let projectSubmissionId: string | null = null;
  if (parsed.data.action === "full_journey") {
    const [submission] = await db
      .insert(projectSubmissions)
      .values({
        organisationId: parsed.data.organisationId,
        participantId,
        campaignId: parsed.data.campaignId ?? null,
        eventId: parsed.data.eventRecordId ?? null,
        description: "Simulated demo project (labelled demo data)",
        status: "submitted",
      })
      .returning({ id: projectSubmissions.id });
    projectSubmissionId = submission.id;
  }

  return NextResponse.json(
    {
      participantId,
      accepted: result.accepted,
      duplicates: result.duplicates,
      rejected: result.rejected,
      events: events.map((event) => ({
        eventId: event.eventId,
        eventName: event.eventName,
        occurredAt: event.occurredAt,
      })),
      projectSubmissionId,
    },
    { status: 201 },
  );
}
