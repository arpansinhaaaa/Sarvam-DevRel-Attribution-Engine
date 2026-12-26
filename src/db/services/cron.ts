import { getDb } from "@/db";
import { organisations } from "@/db/schema";
import {
  getHubOverview,
  getRetentionCohorts,
  storeScoreSnapshots,
} from "@/db/services/hub";
import {
  createNotification,
  listReportRecipients,
} from "@/db/services/notifications";
import {
  applyRetentionPolicy,
  getRetentionPolicy,
  type RetentionResult,
} from "@/db/services/retention";
import { buildWeeklyReport, type WeeklyReport } from "@/lib/cowork";
import { deliverWeeklyReportEmail } from "@/lib/email";
import { getServerEnv } from "@/lib/env";
import { logger } from "@/lib/logger";

export type CronOrganisationResult = {
  organisationId: string;
  ok: boolean;
  error?: string;
};

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Unknown error";
}

async function listOrganisations(): Promise<
  Array<{ id: string; name: string }>
> {
  const db = getDb();
  return db
    .select({ id: organisations.id, name: organisations.name })
    .from(organisations);
}

/**
 * Stores a score snapshot for every organisation. Runs from the daily cron
 * so rising-potential comparisons keep a history even when nobody presses
 * "Recalculate" in the UI.
 */
export async function runScoreSnapshotCron(): Promise<{
  organisations: number;
  stored: number;
  results: Array<CronOrganisationResult & { stored?: number }>;
}> {
  const orgs = await listOrganisations();
  const results: Array<CronOrganisationResult & { stored?: number }> = [];
  let stored = 0;
  for (const org of orgs) {
    try {
      const result = await storeScoreSnapshots({
        organisationId: org.id,
        actorUserId: null,
        trigger: "cron",
      });
      stored += result.stored;
      results.push({ organisationId: org.id, ok: true, stored: result.stored });
    } catch (error) {
      results.push({
        organisationId: org.id,
        ok: false,
        error: errorMessage(error),
      });
    }
  }
  return { organisations: orgs.length, stored, results };
}

/**
 * Applies the retention policy to every organisation. Each organisation is
 * isolated so one failure does not stop the rest of the run.
 */
export async function runRetentionCleanupCron(): Promise<{
  organisations: number;
  deleted: RetentionResult["deleted"];
  results: Array<
    CronOrganisationResult & { deleted?: RetentionResult["deleted"] }
  >;
}> {
  const orgs = await listOrganisations();
  const policy = getRetentionPolicy();
  const deleted: RetentionResult["deleted"] = {
    canonicalEvents: 0,
    visitors: 0,
    auditLogs: 0,
    importBatches: 0,
  };
  const results: Array<
    CronOrganisationResult & { deleted?: RetentionResult["deleted"] }
  > = [];
  for (const org of orgs) {
    try {
      const result = await applyRetentionPolicy({
        organisationId: org.id,
        actorUserId: null,
        policy,
        trigger: "cron",
      });
      deleted.canonicalEvents += result.deleted.canonicalEvents;
      deleted.visitors += result.deleted.visitors;
      deleted.auditLogs += result.deleted.auditLogs;
      deleted.importBatches += result.deleted.importBatches;
      results.push({
        organisationId: org.id,
        ok: true,
        deleted: result.deleted,
      });
    } catch (error) {
      results.push({
        organisationId: org.id,
        ok: false,
        error: errorMessage(error),
      });
    }
  }
  return { organisations: orgs.length, deleted, results };
}

export type WeeklyReportCronResult = CronOrganisationResult & {
  generatedAt?: string;
  summary?: WeeklyReport["summary"];
  notified?: number;
  emailed?: number;
  deliveryError?: string;
};

/**
 * Builds the grounded weekly report for every organisation, then creates an
 * in-app notification and sends the report email to owners, admins and
 * managers. Delivery failures are recorded per organisation and never stop
 * the rest of the run.
 */
export async function runWeeklyReportsCron(): Promise<{
  organisations: number;
  reports: WeeklyReportCronResult[];
}> {
  const orgs = await listOrganisations();
  const to = new Date();
  const from = new Date(to.getTime() - 7 * 86_400_000);
  const appUrl = getServerEnv().APP_URL.replace(/\/+$/, "");
  const reports: WeeklyReportCronResult[] = [];
  for (const org of orgs) {
    try {
      const [overview, retention] = await Promise.all([
        getHubOverview({ organisationId: org.id, from, to }),
        getRetentionCohorts({ organisationId: org.id, from, to }),
      ]);
      const report = buildWeeklyReport({
        organisationName: org.name,
        period: {
          from: from.toISOString(),
          to: to.toISOString(),
          label: "Last 7 days",
        },
        totals: overview.metrics.totals,
        telemetryConnected: overview.metrics.telemetryConnected,
        topAmbassadors: overview.topAmbassadors.map((ambassador) => ({
          displayName: ambassador.displayName,
          score: ambassador.score,
          evidenceCoverage: ambassador.evidenceCoverage,
          events: ambassador.events,
          registrations: ambassador.registrations,
          attendance: ambassador.attendance,
          verifiedApiActivations: ambassador.verifiedApiActivations,
        })),
        retention,
      });

      let notified = 0;
      let emailed = 0;
      let deliveryError: string | undefined;
      try {
        const recipients = await listReportRecipients(org.id);
        for (const recipient of recipients) {
          await createNotification({
            organisationId: org.id,
            userId: recipient.userId,
            type: "weekly_report",
            title: "Weekly report ready",
            body: `${org.name}: ${report.summary.events} events, ${report.summary.uniqueRegistrations} registrations and ${report.summary.attendance} attendance in the last 7 days.`,
          });
          notified += 1;
          const emailResult = await deliverWeeklyReportEmail({
            to: recipient.email,
            name: recipient.name,
            organisationName: org.name,
            summary: report.summary,
            url: `${appUrl}/app/reports`,
          });
          if (emailResult.sent) emailed += 1;
        }
      } catch (error) {
        deliveryError = errorMessage(error);
        logger.warn("Weekly report delivery failed.", {
          organisationId: org.id,
          error: deliveryError,
        });
      }

      reports.push({
        organisationId: org.id,
        ok: true,
        generatedAt: report.generatedAt,
        summary: report.summary,
        notified,
        emailed,
        ...(deliveryError ? { deliveryError } : {}),
      });
    } catch (error) {
      reports.push({
        organisationId: org.id,
        ok: false,
        error: errorMessage(error),
      });
    }
  }
  return { organisations: orgs.length, reports };
}
