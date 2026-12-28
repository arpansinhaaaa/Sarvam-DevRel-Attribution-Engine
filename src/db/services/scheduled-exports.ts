import { and, desc, eq, lte } from "drizzle-orm";
import { getDb } from "@/db";
import { organisations, scheduledExports } from "@/db/schema";
import {
  buildExportFilename,
  exportCsvDatasetLabel,
  exportOrganisationCsv,
  exportOrganisationData,
  isExportCsvDataset,
} from "@/db/services/export";
import { deliverScheduledExportEmail } from "@/lib/email";
import { getServerEnv } from "@/lib/env";
import { logger } from "@/lib/logger";

export const EXPORT_FREQUENCIES = ["daily", "weekly", "monthly"] as const;
export type ExportFrequency = (typeof EXPORT_FREQUENCIES)[number];

export const EXPORT_FORMATS = ["csv", "json"] as const;
export type ExportFormat = (typeof EXPORT_FORMATS)[number];

export class ScheduledExportError extends Error {
  constructor(
    message: string,
    public readonly code: "validation" | "not_found" = "validation",
  ) {
    super(message);
    this.name = "ScheduledExportError";
  }
}

export function isExportFrequency(value: string): value is ExportFrequency {
  return (EXPORT_FREQUENCIES as readonly string[]).includes(value);
}

export function isExportFormat(value: string): value is ExportFormat {
  return (EXPORT_FORMATS as readonly string[]).includes(value);
}

/** Next run time for a frequency, measured from the given moment. */
export function computeNextRunAt(
  frequency: ExportFrequency,
  from: Date = new Date(),
): Date {
  const next = new Date(from.getTime());
  if (frequency === "daily") {
    next.setUTCDate(next.getUTCDate() + 1);
  } else if (frequency === "weekly") {
    next.setUTCDate(next.getUTCDate() + 7);
  } else {
    next.setUTCMonth(next.getUTCMonth() + 1);
  }
  return next;
}

export function normaliseRecipients(input: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of input) {
    const email = raw.trim().toLowerCase();
    if (!email) continue;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new ScheduledExportError(`Enter a valid email address: ${raw}`);
    }
    if (seen.has(email)) continue;
    seen.add(email);
    result.push(email);
  }
  if (result.length === 0) {
    throw new ScheduledExportError("Add at least one recipient email.");
  }
  if (result.length > 20) {
    throw new ScheduledExportError(
      "A scheduled export can have at most 20 recipients.",
    );
  }
  return result;
}

export type ScheduledExportRow = {
  id: string;
  organisationId: string;
  dataset: string;
  format: string;
  frequency: string;
  recipients: string[];
  enabled: boolean;
  lastRunAt: Date | null;
  nextRunAt: Date;
  createdAt: Date;
};

const rowSelection = {
  id: scheduledExports.id,
  organisationId: scheduledExports.organisationId,
  dataset: scheduledExports.dataset,
  format: scheduledExports.format,
  frequency: scheduledExports.frequency,
  recipients: scheduledExports.recipients,
  enabled: scheduledExports.enabled,
  lastRunAt: scheduledExports.lastRunAt,
  nextRunAt: scheduledExports.nextRunAt,
  createdAt: scheduledExports.createdAt,
};

export async function listScheduledExports(
  organisationId: string,
): Promise<ScheduledExportRow[]> {
  const db = getDb();
  return db
    .select(rowSelection)
    .from(scheduledExports)
    .where(eq(scheduledExports.organisationId, organisationId))
    .orderBy(desc(scheduledExports.createdAt))
    .limit(100);
}

export async function createScheduledExport(input: {
  organisationId: string;
  dataset: string;
  format: string;
  frequency: string;
  recipients: string[];
  actorUserId: string;
}): Promise<ScheduledExportRow> {
  if (!isExportFormat(input.format)) {
    throw new ScheduledExportError("Choose a valid export format.");
  }
  if (!isExportFrequency(input.frequency)) {
    throw new ScheduledExportError("Choose a valid frequency.");
  }
  if (input.format === "csv" && !isExportCsvDataset(input.dataset)) {
    throw new ScheduledExportError("Choose a valid CSV dataset.");
  }
  if (input.format === "json" && input.dataset !== "full") {
    throw new ScheduledExportError(
      "JSON exports use the full organisation dataset.",
    );
  }
  const recipients = normaliseRecipients(input.recipients);
  const db = getDb();
  const [row] = await db
    .insert(scheduledExports)
    .values({
      organisationId: input.organisationId,
      dataset: input.dataset,
      format: input.format,
      frequency: input.frequency,
      recipients,
      nextRunAt: computeNextRunAt(input.frequency),
      createdByUserId: input.actorUserId,
    })
    .returning(rowSelection);
  return row;
}

export async function updateScheduledExport(input: {
  organisationId: string;
  id: string;
  enabled?: boolean;
  frequency?: string;
  recipients?: string[];
}): Promise<ScheduledExportRow> {
  const db = getDb();
  const [existing] = await db
    .select(rowSelection)
    .from(scheduledExports)
    .where(
      and(
        eq(scheduledExports.id, input.id),
        eq(scheduledExports.organisationId, input.organisationId),
      ),
    )
    .limit(1);
  if (!existing) {
    throw new ScheduledExportError("Scheduled export not found.", "not_found");
  }
  const updates: Partial<typeof scheduledExports.$inferInsert> = {};
  if (input.enabled !== undefined) updates.enabled = input.enabled;
  if (input.frequency !== undefined) {
    if (!isExportFrequency(input.frequency)) {
      throw new ScheduledExportError("Choose a valid frequency.");
    }
    updates.frequency = input.frequency;
    updates.nextRunAt = computeNextRunAt(input.frequency);
  }
  if (input.recipients !== undefined) {
    updates.recipients = normaliseRecipients(input.recipients);
  }
  if (Object.keys(updates).length === 0) return existing;
  const [row] = await db
    .update(scheduledExports)
    .set(updates)
    .where(eq(scheduledExports.id, existing.id))
    .returning(rowSelection);
  return row;
}

export async function deleteScheduledExport(input: {
  organisationId: string;
  id: string;
}): Promise<void> {
  const db = getDb();
  const [deleted] = await db
    .delete(scheduledExports)
    .where(
      and(
        eq(scheduledExports.id, input.id),
        eq(scheduledExports.organisationId, input.organisationId),
      ),
    )
    .returning({ id: scheduledExports.id });
  if (!deleted) {
    throw new ScheduledExportError("Scheduled export not found.", "not_found");
  }
}

export type ScheduledExportRunResult = {
  id: string;
  organisationId: string;
  ok: boolean;
  emailed?: number;
  error?: string;
};

/**
 * Runs every enabled scheduled export whose nextRunAt is due. Each export is
 * isolated so one failure does not stop the rest. The next run is advanced
 * even when email is disabled, so a paused email setup does not cause a
 * retry loop.
 */
export async function runDueScheduledExports(
  now: Date = new Date(),
): Promise<{ due: number; results: ScheduledExportRunResult[] }> {
  const db = getDb();
  const due = await db
    .select(rowSelection)
    .from(scheduledExports)
    .where(
      and(
        eq(scheduledExports.enabled, true),
        lte(scheduledExports.nextRunAt, now),
      ),
    );
  const appUrl = getServerEnv().APP_URL.replace(/\/+$/, "");
  const results: ScheduledExportRunResult[] = [];
  for (const item of due) {
    try {
      const [organisation] = await db
        .select({ name: organisations.name })
        .from(organisations)
        .where(eq(organisations.id, item.organisationId))
        .limit(1);
      const organisationName = organisation?.name ?? "Organisation";
      let filename: string;
      let content: string;
      let datasetLabel: string;
      if (item.format === "json") {
        const data = await exportOrganisationData(item.organisationId);
        filename = buildExportFilename(data.organisation.slug, now);
        content = JSON.stringify(data, null, 2);
        datasetLabel = "Full organisation export";
      } else {
        if (!isExportCsvDataset(item.dataset)) {
          throw new Error("Invalid CSV dataset.");
        }
        const result = await exportOrganisationCsv(
          item.organisationId,
          item.dataset,
        );
        filename = result.filename;
        content = result.csv;
        datasetLabel = exportCsvDatasetLabel(item.dataset);
      }
      let emailed = 0;
      for (const recipient of item.recipients) {
        const emailResult = await deliverScheduledExportEmail({
          to: recipient,
          name: recipient,
          organisationName,
          datasetLabel,
          filename,
          content,
          url: `${appUrl}/app/settings/exports`,
        });
        if (emailResult.sent) emailed += 1;
      }
      const frequency = isExportFrequency(item.frequency)
        ? item.frequency
        : "weekly";
      await db
        .update(scheduledExports)
        .set({
          lastRunAt: now,
          nextRunAt: computeNextRunAt(frequency, now),
        })
        .where(eq(scheduledExports.id, item.id));
      results.push({
        id: item.id,
        organisationId: item.organisationId,
        ok: true,
        emailed,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      logger.warn("Scheduled export failed.", {
        scheduledExportId: item.id,
        organisationId: item.organisationId,
        error: message,
      });
      results.push({
        id: item.id,
        organisationId: item.organisationId,
        ok: false,
        error: message,
      });
    }
  }
  return { due: due.length, results };
}
