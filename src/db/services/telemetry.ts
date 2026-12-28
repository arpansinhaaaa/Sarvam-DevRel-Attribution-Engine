import { and, desc, eq, gte, inArray, isNotNull, lte, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  ambassadors,
  campaignSources,
  campaigns,
  canonicalEvents,
  events,
  integrations,
  participants,
} from "@/db/schema";
import { bumpAnalyticsVersion } from "@/lib/analytics-cache";
import {
  SIMULATED_DATA_CACHE_TTL_MS,
  simulatedDataKey,
} from "@/lib/cache-keys";
import { cachedValue } from "@/lib/shared-cache";
import {
  canonicalEventInputSchema,
  SOURCE_TYPES,
  VERIFICATION_STATUSES,
  type CanonicalEventInput,
} from "@/lib/telemetry";

export class TelemetryValidationError extends Error {}

type Tx = Parameters<
  Parameters<ReturnType<typeof getDb>["transaction"]>[0]
>[0];

export type EventReferences = {
  participantId?: string | null;
  ambassadorId?: string | null;
  eventRecordId?: string | null;
  campaignId?: string | null;
  campaignSourceId?: string | null;
};

async function assertReferencesInOrganisation(
  tx: Tx,
  organisationId: string,
  refs: EventReferences,
  integrationId?: string | null,
): Promise<{ campaignId: string | null }> {
  if (refs.participantId) {
    const [row] = await tx
      .select({ id: participants.id })
      .from(participants)
      .where(
        and(
          eq(participants.id, refs.participantId),
          eq(participants.organisationId, organisationId),
        ),
      )
      .limit(1);
    if (!row) {
      throw new TelemetryValidationError(
        "Participant not found in this organisation.",
      );
    }
  }
  if (refs.ambassadorId) {
    const [row] = await tx
      .select({ id: ambassadors.id })
      .from(ambassadors)
      .where(
        and(
          eq(ambassadors.id, refs.ambassadorId),
          eq(ambassadors.organisationId, organisationId),
        ),
      )
      .limit(1);
    if (!row) {
      throw new TelemetryValidationError(
        "Ambassador not found in this organisation.",
      );
    }
  }

  let campaignId = refs.campaignId ?? null;
  if (refs.eventRecordId) {
    const [row] = await tx
      .select({ id: events.id, campaignId: events.campaignId })
      .from(events)
      .where(
        and(
          eq(events.id, refs.eventRecordId),
          eq(events.organisationId, organisationId),
        ),
      )
      .limit(1);
    if (!row) {
      throw new TelemetryValidationError(
        "Event record not found in this organisation.",
      );
    }
    // Events linked to an ambassador event record inherit that event's
    // campaign so campaign attribution, evidence graph and hub filters see it.
    if (!campaignId && row.campaignId) {
      campaignId = row.campaignId;
    }
  }
  if (integrationId) {
    const [row] = await tx
      .select({ id: integrations.id })
      .from(integrations)
      .where(
        and(
          eq(integrations.id, integrationId),
          eq(integrations.organisationId, organisationId),
        ),
      )
      .limit(1);
    if (!row) {
      throw new TelemetryValidationError(
        "Integration not found in this organisation.",
      );
    }
  }

  if (refs.campaignSourceId) {
    const [source] = await tx
      .select({
        id: campaignSources.id,
        campaignId: campaignSources.campaignId,
      })
      .from(campaignSources)
      .where(
        and(
          eq(campaignSources.id, refs.campaignSourceId),
          eq(campaignSources.organisationId, organisationId),
        ),
      )
      .limit(1);
    if (!source) {
      throw new TelemetryValidationError(
        "Campaign source not found in this organisation.",
      );
    }
    if (campaignId && campaignId !== source.campaignId) {
      throw new TelemetryValidationError(
        "Campaign source does not belong to the supplied campaign.",
      );
    }
    campaignId = source.campaignId;
  }
  if (campaignId) {
    const [campaign] = await tx
      .select({ id: campaigns.id })
      .from(campaigns)
      .where(
        and(
          eq(campaigns.id, campaignId),
          eq(campaigns.organisationId, organisationId),
        ),
      )
      .limit(1);
    if (!campaign) {
      throw new TelemetryValidationError(
        "Campaign not found in this organisation.",
      );
    }
  }
  return { campaignId };
}

/**
 * Validates that every referenced record belongs to the organisation.
 * Used by callers such as the simulator before creating side records.
 */
export async function validateEventReferences(input: {
  organisationId: string;
} & EventReferences): Promise<void> {
  const db = getDb();
  await db.transaction(async (tx) => {
    await assertReferencesInOrganisation(tx, input.organisationId, input, null);
  });
}

export type IngestEventInput = {
  organisationId: string;
  sourceType:
    | "native"
    | "integration"
    | "participant_report"
    | "import"
    | "admin"
    | "simulated";
  verificationStatus:
    | "observed"
    | "integration_verified"
    | "participant_reported"
    | "imported"
    | "admin_verified"
    | "simulated";
  integrationId?: string | null;
  event: CanonicalEventInput;
};

/**
 * Ingests one canonical event inside an existing transaction so callers can
 * keep the event atomic with their own records. Duplicate deliveries return
 * the existing record with created=false.
 */
export async function ingestCanonicalEventInTransaction(
  tx: Tx,
  input: IngestEventInput,
): Promise<{ id: string; created: boolean }> {
  const parsed = canonicalEventInputSchema.safeParse(input.event);
  if (!parsed.success) {
    throw new TelemetryValidationError(
      parsed.error.issues[0]?.message ?? "Invalid canonical event.",
    );
  }
  if (
    (input.sourceType === "simulated") !==
    (input.verificationStatus === "simulated")
  ) {
    throw new TelemetryValidationError(
      "Simulated events must use simulated source and verification status.",
    );
  }
  const event = parsed.data;
  const { campaignId } = await assertReferencesInOrganisation(
    tx,
    input.organisationId,
    event,
    input.integrationId,
  );

  const [inserted] = await tx
    .insert(canonicalEvents)
    .values({
      organisationId: input.organisationId,
      externalEventId: event.eventId,
      eventName: event.eventName,
      ambassadorId: event.ambassadorId ?? null,
      campaignId,
      campaignSourceId: event.campaignSourceId ?? null,
      eventRecordId: event.eventRecordId ?? null,
      participantId: event.participantId ?? null,
      integrationId: input.integrationId ?? null,
      sourceType: input.sourceType,
      verificationStatus: input.verificationStatus,
      occurredAt: new Date(event.occurredAt),
      metadata: {
        ...event.metadata,
        ...(event.externalSubjectId
          ? { external_subject_id: event.externalSubjectId }
          : {}),
        ...(event.projectId ? { project_id: event.projectId } : {}),
        environment: event.environment,
      },
    })
    .onConflictDoNothing({
      target: [canonicalEvents.organisationId, canonicalEvents.externalEventId],
    })
    .returning({ id: canonicalEvents.id });

  if (inserted) {
    if (input.integrationId) {
      await tx
        .update(integrations)
        .set({ lastEventAt: new Date() })
        .where(
          and(
            eq(integrations.id, input.integrationId),
            eq(integrations.organisationId, input.organisationId),
          ),
        );
    }
    return { id: inserted.id, created: true };
  }
  const [existing] = await tx
    .select({ id: canonicalEvents.id })
    .from(canonicalEvents)
    .where(
      and(
        eq(canonicalEvents.organisationId, input.organisationId),
        eq(canonicalEvents.externalEventId, event.eventId),
      ),
    )
    .limit(1);
  return { id: existing.id, created: false };
}

/**
 * Ingests one canonical event with idempotency on
 * (organisation, external event id). Duplicate deliveries return the
 * existing record with created=false.
 */
export async function ingestCanonicalEvent(
  input: IngestEventInput,
): Promise<{ id: string; created: boolean }> {
  const db = getDb();
  const result = await db.transaction(async (tx) =>
    ingestCanonicalEventInTransaction(tx, input),
  );
  if (result.created) {
    await bumpAnalyticsVersion(input.organisationId);
  }
  return result;
}

export type BatchIngestResult = {
  accepted: number;
  duplicates: number;
  rejected: Array<{ eventId: string; reason: string }>;
};

/**
 * Ingests a batch of canonical events. Each event is validated and
 * reference-checked independently so one bad event never blocks the rest.
 */
export async function ingestCanonicalEvents(input: {
  organisationId: string;
  sourceType: IngestEventInput["sourceType"];
  verificationStatus: IngestEventInput["verificationStatus"];
  integrationId?: string | null;
  events: CanonicalEventInput[];
}): Promise<BatchIngestResult> {
  const result: BatchIngestResult = {
    accepted: 0,
    duplicates: 0,
    rejected: [],
  };
  for (const event of input.events) {
    try {
      const ingested = await ingestCanonicalEvent({
        organisationId: input.organisationId,
        sourceType: input.sourceType,
        verificationStatus: input.verificationStatus,
        integrationId: input.integrationId,
        event,
      });
      if (ingested.created) {
        result.accepted += 1;
      } else {
        result.duplicates += 1;
      }
    } catch (error) {
      if (error instanceof TelemetryValidationError) {
        result.rejected.push({
          eventId: event.eventId,
          reason: error.message,
        });
      } else {
        throw error;
      }
    }
  }
  return result;
}

export type RecentEventRow = {
  id: string;
  externalEventId: string;
  eventName: string;
  sourceType: string;
  verificationStatus: string;
  occurredAt: Date;
  receivedAt: Date;
  participantName: string | null;
  ambassadorName: string | null;
  campaignName: string | null;
  sourceLabel: string | null;
  integrationName: string | null;
  metadata: Record<string, string | number | boolean | null>;
};

export async function listRecentEvents(input: {
  organisationId: string;
  limit?: number;
  eventName?: string | null;
  verificationStatus?: string | null;
  integrationId?: string | null;
  sourceType?: string | null;
  eventNames?: string[];
}): Promise<RecentEventRow[]> {
  const db = getDb();
  const conditions = [eq(canonicalEvents.organisationId, input.organisationId)];
  if (input.eventName) {
    conditions.push(eq(canonicalEvents.eventName, input.eventName));
  }
  if (input.eventNames && input.eventNames.length > 0) {
    conditions.push(inArray(canonicalEvents.eventName, input.eventNames));
  }
  if (input.verificationStatus) {
    if (
      !(VERIFICATION_STATUSES as readonly string[]).includes(
        input.verificationStatus,
      )
    ) {
      throw new TelemetryValidationError("Invalid verification status filter.");
    }
    conditions.push(
      eq(
        canonicalEvents.verificationStatus,
        input.verificationStatus as
          | "observed"
          | "integration_verified"
          | "participant_reported"
          | "imported"
          | "admin_verified"
          | "simulated",
      ),
    );
  }
  if (input.integrationId) {
    conditions.push(eq(canonicalEvents.integrationId, input.integrationId));
  }
  if (input.sourceType) {
    if (!(SOURCE_TYPES as readonly string[]).includes(input.sourceType)) {
      throw new TelemetryValidationError("Invalid source type filter.");
    }
    conditions.push(
      eq(
        canonicalEvents.sourceType,
        input.sourceType as
          | "native"
          | "integration"
          | "participant_report"
          | "import"
          | "admin"
          | "simulated",
      ),
    );
  }
  return db
    .select({
      id: canonicalEvents.id,
      externalEventId: canonicalEvents.externalEventId,
      eventName: canonicalEvents.eventName,
      sourceType: canonicalEvents.sourceType,
      verificationStatus: canonicalEvents.verificationStatus,
      occurredAt: canonicalEvents.occurredAt,
      receivedAt: canonicalEvents.receivedAt,
      participantName: participants.displayName,
      ambassadorName: ambassadors.displayName,
      campaignName: campaigns.name,
      sourceLabel: campaignSources.label,
      integrationName: integrations.name,
      metadata: canonicalEvents.metadata,
    })
    .from(canonicalEvents)
    .leftJoin(participants, eq(canonicalEvents.participantId, participants.id))
    .leftJoin(ambassadors, eq(canonicalEvents.ambassadorId, ambassadors.id))
    .leftJoin(campaigns, eq(canonicalEvents.campaignId, campaigns.id))
    .leftJoin(
      campaignSources,
      eq(canonicalEvents.campaignSourceId, campaignSources.id),
    )
    .leftJoin(integrations, eq(canonicalEvents.integrationId, integrations.id))
    .where(and(...conditions))
    .orderBy(desc(canonicalEvents.occurredAt))
    .limit(input.limit ?? 100);
}

export async function countEventsByVerification(
  organisationId: string,
): Promise<Record<string, number>> {
  const db = getDb();
  const rows = await db
    .select({
      verificationStatus: canonicalEvents.verificationStatus,
      total: sql<number>`count(*)::int`,
    })
    .from(canonicalEvents)
    .where(eq(canonicalEvents.organisationId, organisationId))
    .groupBy(canonicalEvents.verificationStatus);
  const counts: Record<string, number> = {};
  for (const row of rows) {
    counts[row.verificationStatus] = row.total;
  }
  return counts;
}

const PRODUCT_EVENT_NAMES = [
  "api_key_created",
  "first_api_call_succeeded",
  "api_call_succeeded",
  "api_call_failed",
] as const;

export type ProductEventCounts = {
  connected: boolean;
  apiKeysCreated: number;
  apiCallsSucceeded: number;
  apiCallsFailed: number;
  repeatedApiUsers: number;
};

/**
 * Counts verified product events for the organisation. Simulated, imported
 * and participant-reported events are excluded so the cards reflect signed
 * integration or admin-verified telemetry only. `connected` reports whether
 * any verified product event exists for the organisation, independent of the
 * selected date range.
 */
export async function countProductEvents(input: {
  organisationId: string;
  from?: Date | null;
  to?: Date | null;
  campaignId?: string | null;
}): Promise<ProductEventCounts> {
  const db = getDb();
  const verifiedConditions = [
    inArray(canonicalEvents.verificationStatus, [
      "integration_verified",
      "admin_verified",
    ]),
    inArray(canonicalEvents.sourceType, ["integration", "admin"]),
  ];
  const [rows, connectedRows, repeatedRows] = await Promise.all([
    db
      .select({
        eventName: canonicalEvents.eventName,
        total: sql<number>`count(*)::int`,
      })
      .from(canonicalEvents)
      .where(
        and(
          eq(canonicalEvents.organisationId, input.organisationId),
          inArray(canonicalEvents.eventName, [...PRODUCT_EVENT_NAMES]),
          ...verifiedConditions,
          ...(input.campaignId
            ? [eq(canonicalEvents.campaignId, input.campaignId)]
            : []),
          ...(input.from ? [gte(canonicalEvents.occurredAt, input.from)] : []),
          ...(input.to ? [lte(canonicalEvents.occurredAt, input.to)] : []),
        ),
      )
      .groupBy(canonicalEvents.eventName),
    db
      .select({ id: canonicalEvents.id })
      .from(canonicalEvents)
      .where(
        and(
          eq(canonicalEvents.organisationId, input.organisationId),
          inArray(canonicalEvents.eventName, [...PRODUCT_EVENT_NAMES]),
          ...verifiedConditions,
        ),
      )
      .limit(1),
    db
      .select({
        participantId: canonicalEvents.participantId,
        eventName: canonicalEvents.eventName,
      })
      .from(canonicalEvents)
      .where(
        and(
          eq(canonicalEvents.organisationId, input.organisationId),
          inArray(canonicalEvents.eventName, [
            "repeated_api_usage",
            "api_call_succeeded",
          ]),
          isNotNull(canonicalEvents.participantId),
          ...verifiedConditions,
          ...(input.campaignId
            ? [eq(canonicalEvents.campaignId, input.campaignId)]
            : []),
          ...(input.from ? [gte(canonicalEvents.occurredAt, input.from)] : []),
          ...(input.to ? [lte(canonicalEvents.occurredAt, input.to)] : []),
        ),
      ),
  ]);
  const counts: ProductEventCounts = {
    connected: connectedRows.length > 0,
    apiKeysCreated: 0,
    apiCallsSucceeded: 0,
    apiCallsFailed: 0,
    repeatedApiUsers: 0,
  };
  for (const row of rows) {
    if (row.eventName === "api_key_created") {
      counts.apiKeysCreated += row.total;
    } else if (
      row.eventName === "first_api_call_succeeded" ||
      row.eventName === "api_call_succeeded"
    ) {
      counts.apiCallsSucceeded += row.total;
    } else if (row.eventName === "api_call_failed") {
      counts.apiCallsFailed += row.total;
    }
  }
  const repeatedByParticipant = new Map<
    string,
    { repeated: boolean; calls: number }
  >();
  for (const row of repeatedRows) {
    if (!row.participantId) continue;
    const entry = repeatedByParticipant.get(row.participantId) ?? {
      repeated: false,
      calls: 0,
    };
    if (row.eventName === "repeated_api_usage") entry.repeated = true;
    else entry.calls += 1;
    repeatedByParticipant.set(row.participantId, entry);
  }
  counts.repeatedApiUsers = Array.from(repeatedByParticipant.values()).filter(
    (entry) => entry.repeated || entry.calls >= 2,
  ).length;
  return counts;
}

export async function countEventsForIntegration(
  organisationId: string,
  integrationId: string,
): Promise<number> {
  const db = getDb();
  const [row] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(canonicalEvents)
    .where(
      and(
        eq(canonicalEvents.organisationId, organisationId),
        eq(canonicalEvents.integrationId, integrationId),
      ),
    );
  return row?.total ?? 0;
}

/**
 * True when the workspace has at least one simulated canonical event. Used
 * by the top bar to show a Demo data badge without loading the full metrics.
 */
export async function hasSimulatedData(
  organisationId: string,
): Promise<boolean> {
  return cachedValue(
    simulatedDataKey(organisationId),
    async () => {
      const db = getDb();
      const [row] = await db
        .select({ id: canonicalEvents.id })
        .from(canonicalEvents)
        .where(
          and(
            eq(canonicalEvents.organisationId, organisationId),
            eq(canonicalEvents.verificationStatus, "simulated"),
          ),
        )
        .limit(1);
      return Boolean(row);
    },
    SIMULATED_DATA_CACHE_TTL_MS,
  );
}
