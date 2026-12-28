import { and, eq, lt, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  auditLogs,
  canonicalEvents,
  deletionAuditLogs,
  importBatches,
  visitors,
} from "@/db/schema";

import { bumpAnalyticsVersion } from "@/lib/analytics-cache";

export type RetentionPolicy = {
  eventDays: number;
  visitorDays: number;
  auditDays: number;
  importDays: number;
};

export const DEFAULT_RETENTION_POLICY: RetentionPolicy = {
  eventDays: 365,
  visitorDays: 180,
  auditDays: 730,
  importDays: 365,
};

function parsePositiveDays(
  value: string | undefined,
  fallback: number,
): number {
  if (!value) return fallback;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function getRetentionPolicy(
  env: Record<string, string | undefined> = process.env,
): RetentionPolicy {
  return {
    eventDays: parsePositiveDays(
      env.RETENTION_EVENT_DAYS,
      DEFAULT_RETENTION_POLICY.eventDays,
    ),
    visitorDays: parsePositiveDays(
      env.RETENTION_VISITOR_DAYS,
      DEFAULT_RETENTION_POLICY.visitorDays,
    ),
    auditDays: parsePositiveDays(
      env.RETENTION_AUDIT_DAYS,
      DEFAULT_RETENTION_POLICY.auditDays,
    ),
    importDays: parsePositiveDays(
      env.RETENTION_IMPORT_DAYS,
      DEFAULT_RETENTION_POLICY.importDays,
    ),
  };
}

export type RetentionCutoffs = {
  eventsBefore: Date;
  visitorsBefore: Date;
  auditBefore: Date;
  importsBefore: Date;
};

export function computeRetentionCutoffs(
  now: Date,
  policy: RetentionPolicy,
): RetentionCutoffs {
  const daysAgo = (days: number) =>
    new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  return {
    eventsBefore: daysAgo(policy.eventDays),
    visitorsBefore: daysAgo(policy.visitorDays),
    auditBefore: daysAgo(policy.auditDays),
    importsBefore: daysAgo(policy.importDays),
  };
}

export type RetentionResult = {
  policy: RetentionPolicy;
  cutoffs: RetentionCutoffs;
  deleted: {
    canonicalEvents: number;
    visitors: number;
    auditLogs: number;
    importBatches: number;
  };
};

/**
 * Applies the retention policy to one organisation. Deletes raw canonical
 * events, stale visitors, old audit logs and old import batches older than
 * their configured windows, then records the run in both the organisation
 * audit log and the immutable deletion audit log. This is manual and
 * owner/admin-only; nothing runs automatically.
 */
export async function applyRetentionPolicy(input: {
  organisationId: string;
  actorUserId: string | null;
  now?: Date;
  policy?: RetentionPolicy;
  trigger?: "manual" | "cron";
}): Promise<RetentionResult> {
  const db = getDb();
  const now = input.now ?? new Date();
  const policy = input.policy ?? getRetentionPolicy();
  const cutoffs = computeRetentionCutoffs(now, policy);

  const deleted = await db.transaction(async (tx) => {
    // Attribution records reference canonical events without a cascade, so
    // unlink them before deleting the events they point at.
    await tx.execute(sql`
      UPDATE attribution_records
      SET conversion_event_id = NULL
      WHERE organisation_id = ${input.organisationId}::uuid
        AND conversion_event_id IN (
          SELECT id FROM canonical_events
          WHERE organisation_id = ${input.organisationId}::uuid
            AND occurred_at < ${cutoffs.eventsBefore.toISOString()}::timestamptz
        )
    `);

    const deletedEvents = await tx
      .delete(canonicalEvents)
      .where(
        and(
          eq(canonicalEvents.organisationId, input.organisationId),
          lt(canonicalEvents.occurredAt, cutoffs.eventsBefore),
        ),
      )
      .returning({ id: canonicalEvents.id });

    const deletedVisitors = await tx
      .delete(visitors)
      .where(
        and(
          eq(visitors.organisationId, input.organisationId),
          lt(visitors.lastSeenAt, cutoffs.visitorsBefore),
        ),
      )
      .returning({ id: visitors.id });

    const deletedAudit = await tx
      .delete(auditLogs)
      .where(
        and(
          eq(auditLogs.organisationId, input.organisationId),
          lt(auditLogs.createdAt, cutoffs.auditBefore),
        ),
      )
      .returning({ id: auditLogs.id });

    const deletedImports = await tx
      .delete(importBatches)
      .where(
        and(
          eq(importBatches.organisationId, input.organisationId),
          lt(importBatches.createdAt, cutoffs.importsBefore),
        ),
      )
      .returning({ id: importBatches.id });

    const counts = {
      canonicalEvents: deletedEvents.length,
      visitors: deletedVisitors.length,
      auditLogs: deletedAudit.length,
      importBatches: deletedImports.length,
    };

    await tx.insert(auditLogs).values({
      organisationId: input.organisationId,
      actorUserId: input.actorUserId,
      action: "retention.applied",
      resourceType: "organisation",
      resourceId: input.organisationId,
      metadata: { policy, counts, trigger: input.trigger ?? "manual" },
    });
    await tx.insert(deletionAuditLogs).values({
      organisationId: input.organisationId,
      actorUserId: input.actorUserId,
      action: "retention.applied",
      resourceType: "organisation",
      resourceId: input.organisationId,
      metadata: { policy, counts, trigger: input.trigger ?? "manual" },
    });

    return counts;
  });

  await bumpAnalyticsVersion(input.organisationId);
  return { policy, cutoffs, deleted };
}
