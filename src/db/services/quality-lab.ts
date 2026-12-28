import { and, eq, inArray, isNotNull, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  campaignSources,
  campaigns,
  canonicalEvents,
  projectSubmissions,
  registrations,
} from "@/db/schema";
import {
  getActiveActivationDefinition,
  listActivationDefinitions,
} from "@/db/services/activation";
import { getRetentionCohorts, type RetentionCohort } from "@/db/services/hub";
import {
  blueprintFromRow,
  isVerifiedEvent,
  type ActivationBlueprint,
  type ActivationEvent,
} from "@/lib/activation-blueprint";
import {
  computeOutcomeMetrics,
  costPerActivatedDeveloper,
  isCampaignComparable,
  type OutcomeMetrics,
} from "@/lib/quality-lab";

export type QualityLabCampaignRow = OutcomeMetrics & {
  id: string;
  name: string;
  campaignType: string;
  status: string;
  budgetAmount: number | null;
  budgetCurrency: string;
  blueprintName: string;
  costPerActivatedDeveloper: number | null;
  comparable: boolean;
  coverage: {
    telemetryConnected: boolean;
    registrations: boolean;
    projects: boolean;
  };
};

export type QualityLabSourceRow = OutcomeMetrics & {
  id: string;
  label: string;
  channel: string | null;
  campaignName: string;
};

export type QualityLabTypeRow = OutcomeMetrics & {
  campaignType: string;
  campaignCount: number;
};

export type CampaignQualityLab = {
  blueprint: ActivationBlueprint;
  campaigns: QualityLabCampaignRow[];
  byType: QualityLabTypeRow[];
  sources: QualityLabSourceRow[];
  retentionConnected: boolean;
  retentionCohorts: RetentionCohort[];
  telemetryConnected: boolean;
  comparable: boolean;
  comparabilityNote: string;
};

function addEvent(
  map: Map<string, ActivationEvent[]>,
  key: string,
  event: ActivationEvent,
) {
  const list = map.get(key) ?? [];
  list.push(event);
  map.set(key, list);
}

function addToSetMap(map: Map<string, Set<string>>, key: string, value: string) {
  const set = map.get(key) ?? new Set<string>();
  set.add(value);
  map.set(key, set);
}

function addStatus(
  map: Map<string, Map<string, string[]>>,
  key: string,
  participantId: string,
  status: string,
) {
  const inner = map.get(key) ?? new Map<string, string[]>();
  const list = inner.get(participantId) ?? [];
  list.push(status);
  inner.set(participantId, list);
  map.set(key, inner);
}

/**
 * Campaign Quality Lab: compares campaigns, campaign types and sources by
 * meaningful developer outcomes instead of registration volume. Every
 * metric uses the organisation's current Activation Blueprint.
 */
export async function getCampaignQualityLab(input: {
  organisationId: string;
  from?: Date | null;
  to?: Date | null;
}): Promise<CampaignQualityLab> {
  const db = getDb();
  const { organisationId } = input;

  const activeBlueprint = await getActiveActivationDefinition(organisationId);
  const [definitions, campaignRows, sourceRows, retention] =
    await Promise.all([
      listActivationDefinitions(organisationId),
      db
        .select({
          id: campaigns.id,
          name: campaigns.name,
          campaignType: campaigns.campaignType,
          status: campaigns.status,
          budgetAmount: campaigns.budgetAmount,
          budgetCurrency: campaigns.budgetCurrency,
          activationDefinitionId: campaigns.activationDefinitionId,
        })
        .from(campaigns)
        .where(eq(campaigns.organisationId, organisationId)),
      db
        .select({
          id: campaignSources.id,
          campaignId: campaignSources.campaignId,
          label: campaignSources.label,
          channel: campaignSources.channel,
        })
        .from(campaignSources)
        .where(eq(campaignSources.organisationId, organisationId)),
      getRetentionCohorts({
        organisationId,
        from: input.from,
        to: input.to,
        activationBlueprint: activeBlueprint,
      }),
    ]);

  const definitionById = new Map(
    definitions.map((row) => [row.id, blueprintFromRow(row)]),
  );
  const blueprintForCampaign = (campaign: {
    activationDefinitionId: string | null;
  }): ActivationBlueprint =>
    (campaign.activationDefinitionId
      ? definitionById.get(campaign.activationDefinitionId)
      : null) ?? activeBlueprint;

  const relevantEvents = Array.from(
    new Set([
      ...activeBlueprint.requiredEvents,
      ...activeBlueprint.retentionCriteria.activityEvents,
      "repeated_api_usage",
      "api_call_succeeded",
    ]),
  );

  const [
    registrationRows,
    publicRegistrationRows,
    eventRows,
    firstTouchRows,
    projectRows,
    sourceRegistrationRows,
    sourceEventRows,
    sourceFirstTouchRows,
  ] = await Promise.all([
    db
      .select({
        campaignId: registrations.campaignId,
        participantId: registrations.participantId,
      })
      .from(registrations)
      .where(
        and(
          eq(registrations.organisationId, organisationId),
          isNotNull(registrations.campaignId),
        ),
      ),
    db
      .select({
        campaignId: canonicalEvents.campaignId,
        participantId: canonicalEvents.participantId,
      })
      .from(canonicalEvents)
      .where(
        and(
          eq(canonicalEvents.organisationId, organisationId),
          eq(canonicalEvents.eventName, "registration_completed"),
          isNotNull(canonicalEvents.campaignId),
          isNotNull(canonicalEvents.participantId),
        ),
      ),
    relevantEvents.length > 0
      ? db
          .select({
            campaignId: canonicalEvents.campaignId,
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
              isNotNull(canonicalEvents.campaignId),
              isNotNull(canonicalEvents.participantId),
              inArray(canonicalEvents.eventName, relevantEvents),
            ),
          )
      : [],
    db
      .select({
        campaignId: canonicalEvents.campaignId,
        participantId: canonicalEvents.participantId,
        firstTouchAt: sql<Date>`min(${canonicalEvents.occurredAt})`.mapWith(
          (value) => new Date(value),
        ),
      })
      .from(canonicalEvents)
      .where(
        and(
          eq(canonicalEvents.organisationId, organisationId),
          isNotNull(canonicalEvents.campaignId),
          isNotNull(canonicalEvents.participantId),
        ),
      )
      .groupBy(canonicalEvents.campaignId, canonicalEvents.participantId),
    db
      .select({
        campaignId: projectSubmissions.campaignId,
        participantId: projectSubmissions.participantId,
        status: projectSubmissions.status,
      })
      .from(projectSubmissions)
      .where(
        and(
          eq(projectSubmissions.organisationId, organisationId),
          isNotNull(projectSubmissions.campaignId),
        ),
      ),
    db
      .select({
        campaignSourceId: registrations.campaignSourceId,
        participantId: registrations.participantId,
      })
      .from(registrations)
      .where(
        and(
          eq(registrations.organisationId, organisationId),
          isNotNull(registrations.campaignSourceId),
        ),
      ),
    relevantEvents.length > 0
      ? db
          .select({
            campaignSourceId: canonicalEvents.campaignSourceId,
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
              isNotNull(canonicalEvents.campaignSourceId),
              isNotNull(canonicalEvents.participantId),
              inArray(canonicalEvents.eventName, relevantEvents),
            ),
          )
      : [],
    db
      .select({
        campaignSourceId: canonicalEvents.campaignSourceId,
        participantId: canonicalEvents.participantId,
        firstTouchAt: sql<Date>`min(${canonicalEvents.occurredAt})`.mapWith(
          (value) => new Date(value),
        ),
      })
      .from(canonicalEvents)
      .where(
        and(
          eq(canonicalEvents.organisationId, organisationId),
          isNotNull(canonicalEvents.campaignSourceId),
          isNotNull(canonicalEvents.participantId),
        ),
      )
      .groupBy(
        canonicalEvents.campaignSourceId,
        canonicalEvents.participantId,
      ),
  ]);

  const telemetryConnected =
    eventRows.some((row) =>
      isVerifiedEvent(
        {
          sourceType: row.sourceType,
          verificationStatus: row.verificationStatus,
        },
        true,
      ),
    ) || retention.connected;

  const acquiredByCampaign = new Map<string, Set<string>>();
  for (const row of registrationRows) {
    if (row.campaignId) addToSetMap(acquiredByCampaign, row.campaignId, row.participantId);
  }
  for (const row of publicRegistrationRows) {
    if (row.campaignId && row.participantId) {
      addToSetMap(acquiredByCampaign, row.campaignId, row.participantId);
    }
  }
  const eventsByCampaign = new Map<string, Map<string, ActivationEvent[]>>();
  for (const row of eventRows) {
    if (!row.campaignId || !row.participantId) continue;
    const inner = eventsByCampaign.get(row.campaignId) ?? new Map();
    addEvent(inner, row.participantId, {
      eventName: row.eventName,
      occurredAt: row.occurredAt,
      sourceType: row.sourceType,
      verificationStatus: row.verificationStatus,
    });
    eventsByCampaign.set(row.campaignId, inner);
  }
  const firstTouchByCampaign = new Map<string, Map<string, Date>>();
  for (const row of firstTouchRows) {
    if (!row.campaignId || !row.participantId) continue;
    const inner = firstTouchByCampaign.get(row.campaignId) ?? new Map();
    inner.set(row.participantId, row.firstTouchAt);
    firstTouchByCampaign.set(row.campaignId, inner);
  }
  const projectsByCampaign = new Map<string, Map<string, string[]>>();
  for (const row of projectRows) {
    if (!row.campaignId) continue;
    addStatus(projectsByCampaign, row.campaignId, row.participantId, row.status);
  }

  const campaignNameById = new Map(
    campaignRows.map((campaign) => [campaign.id, campaign.name]),
  );

  const campaignResults: QualityLabCampaignRow[] = campaignRows
    .map((campaign) => {
      const blueprint = blueprintForCampaign(campaign);
      const metrics = computeOutcomeMetrics({
        blueprint,
        acquired: acquiredByCampaign.get(campaign.id) ?? new Set(),
        eventsByParticipant: eventsByCampaign.get(campaign.id) ?? new Map(),
        firstTouchByParticipant:
          firstTouchByCampaign.get(campaign.id) ?? new Map(),
        projectStatusesByParticipant:
          projectsByCampaign.get(campaign.id) ?? new Map(),
      });
      const budgetAmount =
        campaign.budgetAmount === null ? null : Number(campaign.budgetAmount);
      const coverage = {
        telemetryConnected,
        registrations: metrics.acquiredDevelopers > 0,
        projects: (projectsByCampaign.get(campaign.id)?.size ?? 0) > 0,
      };
      return {
        ...metrics,
        id: campaign.id,
        name: campaign.name,
        campaignType: campaign.campaignType,
        status: campaign.status,
        budgetAmount,
        budgetCurrency: campaign.budgetCurrency,
        blueprintName: blueprint.name,
        costPerActivatedDeveloper: costPerActivatedDeveloper({
          budgetAmount,
          activatedDevelopers: metrics.activatedDevelopers,
        }),
        comparable: isCampaignComparable({
          campaignBlueprintId: campaign.activationDefinitionId,
          activeBlueprintId: activeBlueprint.id,
          telemetryConnected,
        }),
        coverage,
      };
    })
    .sort(
      (a, b) =>
        b.activatedDevelopers - a.activatedDevelopers ||
        b.verifiedBuilders - a.verifiedBuilders ||
        a.name.localeCompare(b.name),
    );

  const typeMap = new Map<
    string,
    {
      campaignType: string;
      campaignCount: number;
      acquired: Set<string>;
      activated: number;
      repeat: number;
      builders: number;
      retained: number;
      incomplete: number;
    }
  >();
  for (const row of campaignResults) {
    const bucket = typeMap.get(row.campaignType) ?? {
      campaignType: row.campaignType,
      campaignCount: 0,
      acquired: new Set<string>(),
      activated: 0,
      repeat: 0,
      builders: 0,
      retained: 0,
      incomplete: 0,
    };
    bucket.campaignCount += 1;
    for (const participantId of acquiredByCampaign.get(row.id) ?? []) {
      bucket.acquired.add(participantId);
    }
    bucket.activated += row.activatedDevelopers;
    bucket.repeat += row.repeatApiUsers;
    bucket.builders += row.verifiedBuilders;
    bucket.retained += row.retainedDevelopers;
    bucket.incomplete += row.incompleteRetention;
    typeMap.set(row.campaignType, bucket);
  }
  const byType: QualityLabTypeRow[] = Array.from(typeMap.values())
    .map((bucket) => {
      const retentionCohort = bucket.activated - bucket.incomplete;
      return {
        campaignType: bucket.campaignType,
        campaignCount: bucket.campaignCount,
        acquiredDevelopers: bucket.acquired.size,
        activatedDevelopers: bucket.activated,
        repeatApiUsers: bucket.repeat,
        verifiedBuilders: bucket.builders,
        retainedDevelopers: bucket.retained,
        incompleteRetention: bucket.incomplete,
        activationRate:
          bucket.acquired.size > 0
            ? bucket.activated / bucket.acquired.size
            : null,
        builderConversion:
          bucket.activated > 0 ? bucket.builders / bucket.activated : null,
        retentionRate:
          retentionCohort > 0 ? bucket.retained / retentionCohort : null,
      };
    })
    .sort(
      (a, b) =>
        b.activatedDevelopers - a.activatedDevelopers ||
        a.campaignType.localeCompare(b.campaignType),
    );

  const acquiredBySource = new Map<string, Set<string>>();
  for (const row of sourceRegistrationRows) {
    if (row.campaignSourceId) {
      addToSetMap(acquiredBySource, row.campaignSourceId, row.participantId);
    }
  }
  const eventsBySource = new Map<string, Map<string, ActivationEvent[]>>();
  for (const row of sourceEventRows) {
    if (!row.campaignSourceId || !row.participantId) continue;
    const inner = eventsBySource.get(row.campaignSourceId) ?? new Map();
    addEvent(inner, row.participantId, {
      eventName: row.eventName,
      occurredAt: row.occurredAt,
      sourceType: row.sourceType,
      verificationStatus: row.verificationStatus,
    });
    eventsBySource.set(row.campaignSourceId, inner);
  }
  const firstTouchBySource = new Map<string, Map<string, Date>>();
  for (const row of sourceFirstTouchRows) {
    if (!row.campaignSourceId || !row.participantId) continue;
    const inner = firstTouchBySource.get(row.campaignSourceId) ?? new Map();
    inner.set(row.participantId, row.firstTouchAt);
    firstTouchBySource.set(row.campaignSourceId, inner);
  }
  const participantSource = new Map<string, string>();
  for (const row of sourceRegistrationRows) {
    if (row.campaignSourceId && !participantSource.has(row.participantId)) {
      participantSource.set(row.participantId, row.campaignSourceId);
    }
  }
  const projectsBySource = new Map<string, Map<string, string[]>>();
  for (const row of projectRows) {
    const sourceId = participantSource.get(row.participantId);
    if (!sourceId) continue;
    addStatus(projectsBySource, sourceId, row.participantId, row.status);
  }

  const sourceResults: QualityLabSourceRow[] = sourceRows
    .map((source) => {
      const metrics = computeOutcomeMetrics({
        blueprint: activeBlueprint,
        acquired: acquiredBySource.get(source.id) ?? new Set(),
        eventsByParticipant: eventsBySource.get(source.id) ?? new Map(),
        firstTouchByParticipant: firstTouchBySource.get(source.id) ?? new Map(),
        projectStatusesByParticipant: projectsBySource.get(source.id) ?? new Map(),
      });
      return {
        ...metrics,
        id: source.id,
        label: source.label,
        channel: source.channel,
        campaignName: campaignNameById.get(source.campaignId) ?? "Campaign",
      };
    })
    .sort(
      (a, b) =>
        b.activatedDevelopers - a.activatedDevelopers ||
        a.label.localeCompare(b.label),
    );

  const comparable =
    campaignResults.length > 0 &&
    campaignResults.every((row) => row.comparable);
  const comparabilityNote = comparable
    ? "All campaigns use the current Activation Blueprint and verified telemetry is connected, so the comparison is like-for-like."
    : "Comparisons depend on data coverage and attribution rules. Campaigns that use a different blueprint or have no verified telemetry are marked as not comparable.";

  return {
    blueprint: activeBlueprint,
    campaigns: campaignResults,
    byType,
    sources: sourceResults,
    retentionConnected: retention.connected,
    retentionCohorts: retention.cohorts,
    telemetryConnected,
    comparable,
    comparabilityNote,
  };
}
