import { and, desc, eq, inArray, isNotNull, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  activationDefinitions,
  auditLogs,
  canonicalEvents,
  eventAttendance,
  projectSubmissions,
  registrations,
} from "@/db/schema";
import { listIntegrations } from "@/db/services/integrations";
import {
  bumpAnalyticsVersion,
  DEFAULT_ANALYTICS_CACHE_TTL_MS,
} from "@/lib/analytics-cache";
import { activationDefinitionsKey } from "@/lib/cache-keys";
import { cachedValue, invalidateCacheKey } from "@/lib/shared-cache";
import {
  DEFAULT_ACTIVATION_BLUEPRINT,
  activationTimeForParticipant,
  blueprintFromRow,
  isBuilder,
  isRetainedParticipant,
  isVerifiedEvent,
  normalizeBuilderCriteria,
  normalizeRetentionCriteria,
  normalizeVerificationRules,
  type ActivationBlueprint,
  type ActivationEvent,
  type ActivationPreviewMetrics,
} from "@/lib/activation-blueprint";
import { CANONICAL_EVENT_NAMES } from "@/lib/telemetry";

export class ActivationDefinitionError extends Error {}
export class ActivationDefinitionNotFoundError extends Error {}

export type ActivationDefinitionRow = {
  id: string;
  organisationId: string;
  name: string;
  requiredEvents: string[];
  supportingEvents: string[];
  timeWindowDays: number;
  builderCriteria: Record<string, unknown> | null;
  retentionCriteria: Record<string, unknown> | null;
  verificationRules: Record<string, unknown> | null;
  createdAt: Date;
};

function validateEventNames(events: string[], label: string): string[] {
  const allowed = new Set<string>(CANONICAL_EVENT_NAMES);
  const cleaned = Array.from(new Set(events.map((event) => event.trim())));
  for (const event of cleaned) {
    if (!allowed.has(event)) {
      throw new ActivationDefinitionError(
        `${label} contains an unknown event name: ${event}.`,
      );
    }
  }
  return cleaned;
}

export async function listActivationDefinitions(
  organisationId: string,
): Promise<ActivationDefinitionRow[]> {
  return cachedValue(
    activationDefinitionsKey(organisationId),
    async () => {
      const db = getDb();
      return db
        .select({
          id: activationDefinitions.id,
          organisationId: activationDefinitions.organisationId,
          name: activationDefinitions.name,
          requiredEvents: activationDefinitions.requiredEvents,
          supportingEvents: activationDefinitions.supportingEvents,
          timeWindowDays: activationDefinitions.timeWindowDays,
          builderCriteria: activationDefinitions.builderCriteria,
          retentionCriteria: activationDefinitions.retentionCriteria,
          verificationRules: activationDefinitions.verificationRules,
          createdAt: activationDefinitions.createdAt,
        })
        .from(activationDefinitions)
        .where(eq(activationDefinitions.organisationId, organisationId))
        .orderBy(desc(activationDefinitions.createdAt));
    },
    DEFAULT_ANALYTICS_CACHE_TTL_MS,
  );
}

export async function createActivationDefinition(input: {
  organisationId: string;
  actorUserId: string;
  name: string;
  requiredEvents: string[];
  supportingEvents?: string[];
  timeWindowDays?: number;
  builderCriteria?: Record<string, unknown> | null;
  retentionCriteria?: Record<string, unknown> | null;
  verificationRules?: Record<string, unknown> | null;
}): Promise<{ id: string }> {
  const db = getDb();
  const requiredEvents = validateEventNames(
    input.requiredEvents,
    "Required events",
  );
  if (requiredEvents.length === 0) {
    throw new ActivationDefinitionError(
      "Select at least one required activation event.",
    );
  }
  const supportingEvents = validateEventNames(
    input.supportingEvents ?? [],
    "Supporting events",
  );
  const timeWindowDays = input.timeWindowDays ?? 30;
  if (timeWindowDays < 1 || timeWindowDays > 365) {
    throw new ActivationDefinitionError(
      "Time window must be between 1 and 365 days.",
    );
  }

  const result = await db.transaction(async (tx) => {
    const [definition] = await tx
      .insert(activationDefinitions)
      .values({
        organisationId: input.organisationId,
        name: input.name.trim(),
        requiredEvents,
        supportingEvents,
        timeWindowDays,
        builderCriteria: input.builderCriteria
          ? normalizeBuilderCriteria(input.builderCriteria)
          : null,
        retentionCriteria: input.retentionCriteria
          ? normalizeRetentionCriteria(input.retentionCriteria)
          : null,
        verificationRules: input.verificationRules
          ? normalizeVerificationRules(input.verificationRules)
          : null,
      })
      .returning({ id: activationDefinitions.id });
    await tx.insert(auditLogs).values({
      organisationId: input.organisationId,
      actorUserId: input.actorUserId,
      action: "activation_definition.created",
      resourceType: "activation_definition",
      resourceId: definition.id,
      metadata: { name: input.name.trim(), requiredEvents, timeWindowDays },
    });
    return { id: definition.id };
  });
  await invalidateCacheKey(activationDefinitionsKey(input.organisationId));
  await bumpAnalyticsVersion(input.organisationId);
  return result;
}

export async function updateActivationDefinition(input: {
  organisationId: string;
  definitionId: string;
  actorUserId: string;
  name?: string;
  requiredEvents?: string[];
  supportingEvents?: string[];
  timeWindowDays?: number;
  builderCriteria?: Record<string, unknown> | null;
  retentionCriteria?: Record<string, unknown> | null;
  verificationRules?: Record<string, unknown> | null;
}): Promise<void> {
  const db = getDb();
  const updates: Record<string, unknown> = {};
  const changed: string[] = [];
  if (input.name !== undefined) {
    updates.name = input.name.trim();
    changed.push("name");
  }
  if (input.requiredEvents !== undefined) {
    const requiredEvents = validateEventNames(
      input.requiredEvents,
      "Required events",
    );
    if (requiredEvents.length === 0) {
      throw new ActivationDefinitionError(
        "Select at least one required activation event.",
      );
    }
    updates.requiredEvents = requiredEvents;
    changed.push("requiredEvents");
  }
  if (input.supportingEvents !== undefined) {
    updates.supportingEvents = validateEventNames(
      input.supportingEvents,
      "Supporting events",
    );
    changed.push("supportingEvents");
  }
  if (input.timeWindowDays !== undefined) {
    if (input.timeWindowDays < 1 || input.timeWindowDays > 365) {
      throw new ActivationDefinitionError(
        "Time window must be between 1 and 365 days.",
      );
    }
    updates.timeWindowDays = input.timeWindowDays;
    changed.push("timeWindowDays");
  }
  if (input.builderCriteria !== undefined) {
    updates.builderCriteria = input.builderCriteria
      ? normalizeBuilderCriteria(input.builderCriteria)
      : null;
    changed.push("builderCriteria");
  }
  if (input.retentionCriteria !== undefined) {
    updates.retentionCriteria = input.retentionCriteria
      ? normalizeRetentionCriteria(input.retentionCriteria)
      : null;
    changed.push("retentionCriteria");
  }
  if (input.verificationRules !== undefined) {
    updates.verificationRules = input.verificationRules
      ? normalizeVerificationRules(input.verificationRules)
      : null;
    changed.push("verificationRules");
  }

  await db.transaction(async (tx) => {
    const [updated] = await tx
      .update(activationDefinitions)
      .set(updates)
      .where(
        and(
          eq(activationDefinitions.id, input.definitionId),
          eq(activationDefinitions.organisationId, input.organisationId),
        ),
      )
      .returning({ id: activationDefinitions.id });
    if (!updated) {
      throw new ActivationDefinitionNotFoundError(
        "Activation definition not found in this organisation.",
      );
    }
    await tx.insert(auditLogs).values({
      organisationId: input.organisationId,
      actorUserId: input.actorUserId,
      action: "activation_definition.updated",
      resourceType: "activation_definition",
      resourceId: input.definitionId,
      metadata: { changed },
    });
  });
  await invalidateCacheKey(activationDefinitionsKey(input.organisationId));
  await bumpAnalyticsVersion(input.organisationId);
}

/**
 * Returns the organisation's current Activation Blueprint: the most recently
 * saved definition, or the built-in default when none has been saved yet.
 */
export async function getActiveActivationDefinition(
  organisationId: string,
): Promise<ActivationBlueprint> {
  const db = getDb();
  const [row] = await db
    .select({
      id: activationDefinitions.id,
      name: activationDefinitions.name,
      requiredEvents: activationDefinitions.requiredEvents,
      supportingEvents: activationDefinitions.supportingEvents,
      timeWindowDays: activationDefinitions.timeWindowDays,
      builderCriteria: activationDefinitions.builderCriteria,
      retentionCriteria: activationDefinitions.retentionCriteria,
      verificationRules: activationDefinitions.verificationRules,
    })
    .from(activationDefinitions)
    .where(eq(activationDefinitions.organisationId, organisationId))
    .orderBy(desc(activationDefinitions.createdAt))
    .limit(1);
  return row ? blueprintFromRow(row) : DEFAULT_ACTIVATION_BLUEPRINT;
}

export async function getActivationDefinitionById(input: {
  organisationId: string;
  definitionId: string;
}): Promise<ActivationBlueprint | null> {
  const db = getDb();
  const [row] = await db
    .select({
      id: activationDefinitions.id,
      name: activationDefinitions.name,
      requiredEvents: activationDefinitions.requiredEvents,
      supportingEvents: activationDefinitions.supportingEvents,
      timeWindowDays: activationDefinitions.timeWindowDays,
      builderCriteria: activationDefinitions.builderCriteria,
      retentionCriteria: activationDefinitions.retentionCriteria,
      verificationRules: activationDefinitions.verificationRules,
    })
    .from(activationDefinitions)
    .where(
      and(
        eq(activationDefinitions.id, input.definitionId),
        eq(activationDefinitions.organisationId, input.organisationId),
      ),
    )
    .limit(1);
  return row ? blueprintFromRow(row) : null;
}

export type ActivationEvidence = {
  eventCounts: Array<{
    eventName: string;
    count: number;
    verifiedCount: number;
  }>;
  integrations: Array<{ provider: string; name: string; status: string }>;
  telemetryConnected: boolean;
  hasRegistrations: boolean;
  hasAttendance: boolean;
  hasProjects: boolean;
  missingIntegrations: string[];
  missingEvidence: string[];
};

const INTEGRATION_LABELS: Record<string, string> = {
  api_usage: "API usage connector",
  webhook: "Webhook integration",
  github: "GitHub integration",
  sdk: "SDK connector",
  custom: "Custom connector",
};

/**
 * Lists the evidence an organisation already has and the integrations or
 * records it is missing, so the Activation Blueprint can show what will be
 * measurable before a definition is saved.
 */
export async function getActivationEvidence(
  organisationId: string,
): Promise<ActivationEvidence> {
  const db = getDb();
  const [eventRows, integrationRows, registrationRow, attendanceRow, projectRow] =
    await Promise.all([
      db
        .select({
          eventName: canonicalEvents.eventName,
          count: sql<number>`count(*)::int`,
          verifiedCount: sql<number>`count(*) filter (where ${canonicalEvents.verificationStatus} in ('integration_verified','admin_verified'))::int`,
        })
        .from(canonicalEvents)
        .where(eq(canonicalEvents.organisationId, organisationId))
        .groupBy(canonicalEvents.eventName),
      listIntegrations(organisationId),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(registrations)
        .where(eq(registrations.organisationId, organisationId)),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(eventAttendance)
        .where(eq(eventAttendance.organisationId, organisationId)),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(projectSubmissions)
        .where(eq(projectSubmissions.organisationId, organisationId)),
    ]);

  const activeProviders = new Set(
    integrationRows
      .filter((row) => row.status === "active")
      .map((row) => row.provider),
  );
  const telemetryConnected =
    eventRows.some((row) => row.verifiedCount > 0) ||
    activeProviders.has("api_usage") ||
    activeProviders.has("webhook") ||
    activeProviders.has("sdk") ||
    activeProviders.has("custom");

  const missingIntegrations = Object.entries(INTEGRATION_LABELS)
    .filter(([provider]) => !activeProviders.has(provider))
    .map(([, label]) => label);

  const hasRegistrations = Number(registrationRow[0]?.count ?? 0) > 0;
  const hasAttendance = Number(attendanceRow[0]?.count ?? 0) > 0;
  const hasProjects = Number(projectRow[0]?.count ?? 0) > 0;
  const missingEvidence: string[] = [];
  if (!telemetryConnected) missingEvidence.push("Verified API telemetry");
  if (!hasRegistrations) missingEvidence.push("Registrations");
  if (!hasAttendance) missingEvidence.push("Attendance records");
  if (!hasProjects) missingEvidence.push("Project submissions");

  return {
    eventCounts: eventRows.map((row) => ({
      eventName: row.eventName,
      count: Number(row.count),
      verifiedCount: Number(row.verifiedCount),
    })),
    integrations: integrationRows.map((row) => ({
      provider: row.provider,
      name: row.name,
      status: row.status,
    })),
    telemetryConnected,
    hasRegistrations,
    hasAttendance,
    hasProjects,
    missingIntegrations,
    missingEvidence,
  };
}

export type { ActivationPreviewMetrics };

/**
 * Computes the metrics a candidate blueprint would produce without saving
 * it. The preview uses the same rules as the dashboard so the numbers match
 * after Save.
 */
export async function previewActivationBlueprint(input: {
  organisationId: string;
  blueprint: ActivationBlueprint;
}): Promise<ActivationPreviewMetrics> {
  const db = getDb();
  const { organisationId, blueprint } = input;
  const relevantEvents = Array.from(
    new Set([
      ...blueprint.requiredEvents,
      ...blueprint.retentionCriteria.activityEvents,
    ]),
  );

  const [
    firstTouchRows,
    eventRows,
    registrationRows,
    publicRegistrationRows,
    projectRows,
    attendanceRow,
    integrationRows,
  ] = await Promise.all([
    db
      .select({
        participantId: canonicalEvents.participantId,
        firstTouchAt: sql<Date>`min(${canonicalEvents.occurredAt})`.mapWith(
          (value) => new Date(value),
        ),
      })
      .from(canonicalEvents)
      .where(
        and(
          eq(canonicalEvents.organisationId, organisationId),
          isNotNull(canonicalEvents.participantId),
        ),
      )
      .groupBy(canonicalEvents.participantId),
    relevantEvents.length > 0
      ? db
          .select({
            participantId: canonicalEvents.participantId,
            eventName: canonicalEvents.eventName,
            occurredAt: canonicalEvents.occurredAt,
            sourceType: canonicalEvents.sourceType,
            verificationStatus: canonicalEvents.verificationStatus,
          })
          .from(canonicalEvents)
          .where(
            and(
              eq(canonicalEvents.organisationId, organisationId),
              isNotNull(canonicalEvents.participantId),
              inArray(canonicalEvents.eventName, relevantEvents),
            ),
          )
      : [],
    db
      .select({ participantId: registrations.participantId })
      .from(registrations)
      .where(eq(registrations.organisationId, organisationId)),
    db
      .select({ participantId: canonicalEvents.participantId })
      .from(canonicalEvents)
      .where(
        and(
          eq(canonicalEvents.organisationId, organisationId),
          eq(canonicalEvents.eventName, "registration_completed"),
          isNotNull(canonicalEvents.participantId),
        ),
      ),
    db
      .select({
        participantId: projectSubmissions.participantId,
        status: projectSubmissions.status,
      })
      .from(projectSubmissions)
      .where(eq(projectSubmissions.organisationId, organisationId)),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(eventAttendance)
      .where(eq(eventAttendance.organisationId, organisationId)),
    listIntegrations(organisationId),
  ]);

  const firstTouchByParticipant = new Map<string, Date>();
  for (const row of firstTouchRows) {
    if (row.participantId) {
      firstTouchByParticipant.set(row.participantId, row.firstTouchAt);
    }
  }
  const eventsByParticipant = new Map<string, ActivationEvent[]>();
  for (const row of eventRows) {
    if (!row.participantId) continue;
    const list = eventsByParticipant.get(row.participantId) ?? [];
    list.push({
      eventName: row.eventName,
      occurredAt: row.occurredAt,
      sourceType: row.sourceType,
      verificationStatus: row.verificationStatus,
    });
    eventsByParticipant.set(row.participantId, list);
  }

  const acquired = new Set<string>();
  for (const row of registrationRows) acquired.add(row.participantId);
  for (const row of publicRegistrationRows) {
    if (row.participantId) acquired.add(row.participantId);
  }

  const projectStatusesByParticipant = new Map<string, string[]>();
  for (const row of projectRows) {
    const list = projectStatusesByParticipant.get(row.participantId) ?? [];
    list.push(row.status);
    projectStatusesByParticipant.set(row.participantId, list);
  }

  const activatedAt = new Map<string, Date>();
  for (const [participantId, events] of eventsByParticipant) {
    const activationAt = activationTimeForParticipant({
      events,
      blueprint,
      firstTouchAt: firstTouchByParticipant.get(participantId) ?? null,
    });
    if (activationAt) activatedAt.set(participantId, activationAt);
  }

  const verifiedBuilders = Array.from(
    projectStatusesByParticipant.entries(),
  ).filter(([, statuses]) => isBuilder({ projectStatuses: statuses, blueprint }))
    .length;

  let retainedDevelopers = 0;
  let incompleteRetention = 0;
  for (const [participantId, activationAt] of activatedAt) {
    const result = isRetainedParticipant({
      activationAt,
      events: eventsByParticipant.get(participantId) ?? [],
      blueprint,
    });
    if (result.incomplete) incompleteRetention += 1;
    else if (result.retained) retainedDevelopers += 1;
  }

  const repeatApiUsers = Array.from(eventsByParticipant.values()).filter(
    (events) => {
      const verified = events.filter((event) =>
        isVerifiedEvent(event, blueprint.verificationRules.requireVerified),
      );
      if (verified.some((event) => event.eventName === "repeated_api_usage")) {
        return true;
      }
      return (
        verified.filter((event) => event.eventName === "api_call_succeeded")
          .length >= 2
      );
    },
  ).length;

  const activeProviders = new Set(
    integrationRows
      .filter((row) => row.status === "active")
      .map((row) => row.provider),
  );
  const telemetryConnected =
    eventRows.some((row) =>
      isVerifiedEvent(
        {
          sourceType: row.sourceType,
          verificationStatus: row.verificationStatus,
        },
        true,
      ),
    ) ||
    activeProviders.has("api_usage") ||
    activeProviders.has("webhook") ||
    activeProviders.has("sdk") ||
    activeProviders.has("custom");

  const activatedDevelopers = activatedAt.size;
  const retentionCohort = activatedDevelopers - incompleteRetention;
  return {
    acquiredDevelopers: acquired.size,
    activatedDevelopers,
    verifiedBuilders,
    retainedDevelopers,
    repeatApiUsers,
    activationRate:
      acquired.size > 0 ? activatedDevelopers / acquired.size : null,
    builderConversion:
      activatedDevelopers > 0 ? verifiedBuilders / activatedDevelopers : null,
    retentionRate:
      retentionCohort > 0 ? retainedDevelopers / retentionCohort : null,
    incompleteRetention,
    coverage: {
      telemetryConnected,
      registrations: acquired.size > 0,
      attendance: Number(attendanceRow[0]?.count ?? 0) > 0,
      projects: projectRows.length > 0,
    },
  };
}
