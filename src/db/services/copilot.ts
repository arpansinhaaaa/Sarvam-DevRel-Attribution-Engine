import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { auditLogs, organisations } from "@/db/schema";
import { getOrganisationAiSettings } from "@/db/services/ai-settings";
import { getAttributionSummary } from "@/db/services/attribution";
import { listCampaigns, listSourceOptions } from "@/db/services/campaigns";
import { getHubOverview, getRetentionCohorts } from "@/db/services/hub";
import {
  buildCopilotEvidence,
  classifyCopilotQuestion,
  runCopilotAnswer,
  type CopilotContext,
  type CopilotEvidence,
  type CopilotIntent,
} from "@/lib/sarvam/copilot";

export type CopilotAnswer = {
  question: string;
  intent: CopilotIntent;
  answer: string;
  modelId: string;
  liveModelCall: boolean;
  usedFallback: boolean;
  evidence: CopilotEvidence[];
  caveats: string[];
  periodLabel: string;
};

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
 * Answers a plain-language question using allow-listed, organisation-scoped
 * aggregates. The model only explains the aggregates; every number comes
 * from SQL. Every run is audit-logged without the raw question text, so
 * personal data never reaches the audit log.
 */
export async function answerCopilotQuestion(input: {
  organisationId: string;
  question: string;
  actorUserId: string;
}): Promise<CopilotAnswer> {
  const intent = classifyCopilotQuestion(input.question);
  const [organisationName, overview, retention, campaigns, firstTouch, lastTouch, sourceOptions, aiSettings] =
    await Promise.all([
      loadOrganisationName(input.organisationId),
      getHubOverview({ organisationId: input.organisationId }),
      getRetentionCohorts({ organisationId: input.organisationId }),
      listCampaigns({ organisationId: input.organisationId }),
      getAttributionSummary({
        organisationId: input.organisationId,
        model: "first_touch",
      }),
      getAttributionSummary({
        organisationId: input.organisationId,
        model: "last_touch",
      }),
      listSourceOptions(input.organisationId),
      getOrganisationAiSettings(input.organisationId),
    ]);

  const sourceLabelById = new Map(
    sourceOptions.map((source) => [source.id, source.label]),
  );
  const topSources = firstTouch.bySource
    .filter(
      (row): row is { campaignSourceId: string; total: number } =>
        row.campaignSourceId !== null,
    )
    .map((row) => ({
      label: sourceLabelById.get(row.campaignSourceId) ?? "Unknown source",
      total: row.total,
    }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);

  const totals = overview.metrics.totals;
  const context: CopilotContext = {
    organisationName,
    periodLabel: "All time",
    telemetryConnected: overview.metrics.telemetryConnected,
    totals: {
      totalAmbassadors: totals.totalAmbassadors,
      activeAmbassadors: totals.activeAmbassadors,
      events: totals.events,
      uniqueRegistrations: totals.uniqueRegistrations,
      attendance: totals.attendance,
      attendanceConversionPercent:
        totals.attendanceConversion === null
          ? null
          : Math.round(totals.attendanceConversion * 1000) / 10,
      verifiedApiActivations: overview.metrics.telemetryConnected
        ? totals.verifiedApiActivations
        : null,
      projectSubmissions: totals.projectSubmissions,
      verifiedProjects: totals.verifiedProjects,
      repeatParticipants: totals.repeatParticipants,
    },
    topAmbassadors: overview.topAmbassadors.map((ambassador) => ({
      displayName: ambassador.displayName,
      score: ambassador.score,
      evidenceCoverage: ambassador.evidenceCoverage,
      events: ambassador.events,
      registrations: ambassador.registrations,
      attendance: ambassador.attendance,
      verifiedApiActivations: ambassador.verifiedApiActivations,
    })),
    campaigns: campaigns.map((campaign) => ({
      name: campaign.name,
      status: campaign.status,
      registrations: campaign.registrations,
      attendance: campaign.attendance,
      verifiedApiActivations: campaign.verifiedApiActivations,
      projectSubmissions: campaign.projectSubmissions,
      verifiedProjects: campaign.verifiedProjects,
    })),
    attribution: {
      firstTouch: {
        attributed: firstTouch.attributed,
        unattributed: firstTouch.unattributed,
      },
      lastTouch: {
        attributed: lastTouch.attributed,
        unattributed: lastTouch.unattributed,
      },
      topSources,
    },
    retention: {
      connected: retention.connected,
      cohorts: retention.cohorts.map((cohort) => ({
        windowDays: cohort.windowDays,
        cohortSize: cohort.cohortSize,
        retained: cohort.retained,
        retentionRatePercent:
          cohort.retentionRate === null
            ? null
            : Math.round(cohort.retentionRate * 1000) / 10,
        incomplete: cohort.incomplete,
      })),
    },
    geography: {
      topStates: [...overview.metrics.geography.states]
        .sort(
          (a, b) =>
            b.registrations - a.registrations || b.events - a.events,
        )
        .slice(0, 5)
        .map((state) => ({
          stateName: state.stateName,
          events: state.events,
          registrations: state.registrations,
          verifiedActivations: state.verifiedActivations,
        })),
    },
  };

  const evidence = buildCopilotEvidence(intent, context);
  const result = await runCopilotAnswer({
    question: input.question,
    intent,
    context,
    evidence,
    primaryModel: aiSettings.primaryChatModel,
    fallbackModel: aiSettings.fallbackChatModel,
  });

  const db = getDb();
  await db.insert(auditLogs).values({
    organisationId: input.organisationId,
    actorUserId: input.actorUserId,
    action: "copilot.question_answered",
    resourceType: "copilot",
    resourceId: null,
    metadata: {
      intent,
      modelId: result.modelId,
      liveModelCall: result.liveModelCall,
      usedFallback: result.usedFallback,
      evidenceKeys: evidence.map((item) => item.key),
      questionLength: input.question.length,
    },
  });

  return {
    question: input.question,
    intent,
    answer: result.answer,
    modelId: result.modelId,
    liveModelCall: result.liveModelCall,
    usedFallback: result.usedFallback,
    evidence,
    caveats: result.caveats,
    periodLabel: context.periodLabel,
  };
}
