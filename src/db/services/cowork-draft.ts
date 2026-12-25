import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { auditLogs, organisations } from "@/db/schema";
import { getHubOverview, getRetentionCohorts } from "@/db/services/hub";
import { buildCoworkPrompt, buildWeeklyReport } from "@/lib/cowork";
import { runCoworkDraft } from "@/lib/sarvam/cowork-agent";

async function loadOrganisationName(organisationId: string): Promise<string> {
  const db = getDb();
  const [row] = await db
    .select({ name: organisations.name })
    .from(organisations)
    .where(eq(organisations.id, organisationId))
    .limit(1);
  return row?.name ?? "this organisation";
}

/**
 * Builds the grounded weekly report, sends it to the connected CoWork
 * agent, and returns the draft for human review. Every run is audit-logged
 * without the draft text or personal data.
 */
export async function draftWeeklyReportWithCowork(input: {
  organisationId: string;
  actorUserId: string;
}): Promise<{
  draft: string;
  agentId: string;
  sessionId: string;
  generatedAt: string;
}> {
  const to = new Date();
  const from = new Date(to.getTime() - 7 * 86_400_000);
  const [organisationName, overview, retention] = await Promise.all([
    loadOrganisationName(input.organisationId),
    getHubOverview({
      organisationId: input.organisationId,
      from,
      to,
    }),
    getRetentionCohorts({
      organisationId: input.organisationId,
      from,
      to,
    }),
  ]);

  const report = buildWeeklyReport({
    organisationName,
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
  const prompt = buildCoworkPrompt(report);
  const result = await runCoworkDraft({ prompt });

  const db = getDb();
  await db.insert(auditLogs).values({
    organisationId: input.organisationId,
    actorUserId: input.actorUserId,
    action: "cowork.weekly_report_drafted",
    resourceType: "weekly_report",
    resourceId: result.sessionId,
    metadata: {
      agentId: result.agentId,
      sessionId: result.sessionId,
      reportType: report.reportType,
      periodFrom: report.period.from,
      periodTo: report.period.to,
      draftLength: result.draft.length,
    },
  });

  return {
    draft: result.draft,
    agentId: result.agentId,
    sessionId: result.sessionId,
    generatedAt: report.generatedAt,
  };
}
