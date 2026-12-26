import { and, asc, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  campaignSources,
  campaigns,
  canonicalEvents,
  events,
  githubRepositories,
  participants,
  projectSubmissions,
  registrations,
} from "@/db/schema";
import { isVerifiedApiActivation } from "@/lib/events";

export class DeveloperNotFoundError extends Error {}

export type DeveloperProfile = {
  participant: {
    id: string;
    displayName: string | null;
    externalSubjectId: string | null;
    createdAt: Date;
  };
  acquisition: {
    campaignId: string | null;
    campaignName: string | null;
    sourceId: string | null;
    sourceLabel: string | null;
    firstSeenAt: Date | null;
  };
  registrations: Array<{
    id: string;
    registeredAt: Date;
    eventId: string | null;
    eventName: string | null;
    campaignName: string | null;
    sourceLabel: string | null;
  }>;
  eventSummary: Array<{
    eventName: string;
    count: number;
    latestAt: Date;
    verificationStatuses: string[];
  }>;
  events: Array<{
    id: string;
    eventName: string;
    occurredAt: Date;
    sourceType: string;
    verificationStatus: string;
  }>;
  githubRepositories: Array<{
    id: string;
    fullName: string;
    htmlUrl: string | null;
    isDemo: boolean;
    linkedAt: Date;
  }>;
  projectSubmissions: Array<{
    id: string;
    status: string;
    submittedAt: Date;
    repositoryUrl: string | null;
    demoUrl: string | null;
    description: string | null;
  }>;
  counts: {
    canonicalEvents: number;
    verifiedApiActivations: number;
    projectSubmissions: number;
    verifiedProjects: number;
  };
};

/**
 * Loads one developer's profile inside one organisation. Every field comes
 * from stored records; missing relationships are shown as not linked.
 */
export async function getDeveloperProfile(input: {
  organisationId: string;
  participantId: string;
}): Promise<DeveloperProfile> {
  const db = getDb();
  const [participant] = await db
    .select({
      id: participants.id,
      displayName: participants.displayName,
      externalSubjectId: participants.externalSubjectId,
      createdAt: participants.createdAt,
    })
    .from(participants)
    .where(
      and(
        eq(participants.id, input.participantId),
        eq(participants.organisationId, input.organisationId),
      ),
    )
    .limit(1);
  if (!participant) {
    throw new DeveloperNotFoundError(
      "Developer not found in this organisation.",
    );
  }

  const [eventRows, registrationRows, repoRows, submissionRows] =
    await Promise.all([
      db
        .select({
          id: canonicalEvents.id,
          eventName: canonicalEvents.eventName,
          occurredAt: canonicalEvents.occurredAt,
          sourceType: canonicalEvents.sourceType,
          verificationStatus: canonicalEvents.verificationStatus,
          campaignId: canonicalEvents.campaignId,
          campaignSourceId: canonicalEvents.campaignSourceId,
        })
        .from(canonicalEvents)
        .where(
          and(
            eq(canonicalEvents.organisationId, input.organisationId),
            eq(canonicalEvents.participantId, input.participantId),
          ),
        )
        .orderBy(asc(canonicalEvents.occurredAt)),
      db
        .select({
          id: registrations.id,
          registeredAt: registrations.registeredAt,
          eventId: registrations.eventId,
          eventName: events.name,
          campaignId: registrations.campaignId,
          campaignName: campaigns.name,
          campaignSourceId: registrations.campaignSourceId,
          sourceLabel: campaignSources.label,
        })
        .from(registrations)
        .leftJoin(events, eq(registrations.eventId, events.id))
        .leftJoin(campaigns, eq(registrations.campaignId, campaigns.id))
        .leftJoin(
          campaignSources,
          eq(registrations.campaignSourceId, campaignSources.id),
        )
        .where(
          and(
            eq(registrations.organisationId, input.organisationId),
            eq(registrations.participantId, input.participantId),
          ),
        )
        .orderBy(asc(registrations.registeredAt)),
      db
        .select({
          id: githubRepositories.id,
          fullName: githubRepositories.fullName,
          htmlUrl: githubRepositories.htmlUrl,
          isDemo: githubRepositories.isDemo,
          linkedAt: githubRepositories.linkedAt,
        })
        .from(githubRepositories)
        .where(
          and(
            eq(githubRepositories.organisationId, input.organisationId),
            eq(githubRepositories.participantId, input.participantId),
          ),
        )
        .orderBy(asc(githubRepositories.linkedAt)),
      db
        .select({
          id: projectSubmissions.id,
          status: projectSubmissions.status,
          submittedAt: projectSubmissions.submittedAt,
          repositoryUrl: projectSubmissions.repositoryUrl,
          demoUrl: projectSubmissions.demoUrl,
          description: projectSubmissions.description,
        })
        .from(projectSubmissions)
        .where(
          and(
            eq(projectSubmissions.organisationId, input.organisationId),
            eq(projectSubmissions.participantId, input.participantId),
          ),
        )
        .orderBy(desc(projectSubmissions.submittedAt)),
    ]);

  const campaignIds = new Set<string>();
  const sourceIds = new Set<string>();
  for (const row of eventRows) {
    if (row.campaignId) campaignIds.add(row.campaignId);
    if (row.campaignSourceId) sourceIds.add(row.campaignSourceId);
  }
  for (const row of registrationRows) {
    if (row.campaignId) campaignIds.add(row.campaignId);
    if (row.campaignSourceId) sourceIds.add(row.campaignSourceId);
  }

  const campaignNames = new Map<string, string>();
  if (campaignIds.size > 0) {
    const rows = await db
      .select({ id: campaigns.id, name: campaigns.name })
      .from(campaigns)
      .where(eq(campaigns.organisationId, input.organisationId));
    for (const row of rows) campaignNames.set(row.id, row.name);
  }
  const sourceLabels = new Map<string, string>();
  if (sourceIds.size > 0) {
    const rows = await db
      .select({ id: campaignSources.id, label: campaignSources.label })
      .from(campaignSources)
      .where(eq(campaignSources.organisationId, input.organisationId));
    for (const row of rows) sourceLabels.set(row.id, row.label);
  }

  // Acquisition: the earliest stored touchpoint that carries a campaign.
  const firstEventWithCampaign = eventRows.find((row) => row.campaignId);
  const firstRegistrationWithCampaign = registrationRows.find(
    (row) => row.campaignId,
  );
  const acquisitionCandidate =
    firstEventWithCampaign && firstRegistrationWithCampaign
      ? firstEventWithCampaign.occurredAt <=
        firstRegistrationWithCampaign.registeredAt
        ? {
            campaignId: firstEventWithCampaign.campaignId,
            sourceId: firstEventWithCampaign.campaignSourceId,
            firstSeenAt: firstEventWithCampaign.occurredAt,
          }
        : {
            campaignId: firstRegistrationWithCampaign.campaignId,
            sourceId: firstRegistrationWithCampaign.campaignSourceId,
            firstSeenAt: firstRegistrationWithCampaign.registeredAt,
          }
      : firstEventWithCampaign
        ? {
            campaignId: firstEventWithCampaign.campaignId,
            sourceId: firstEventWithCampaign.campaignSourceId,
            firstSeenAt: firstEventWithCampaign.occurredAt,
          }
        : firstRegistrationWithCampaign
          ? {
              campaignId: firstRegistrationWithCampaign.campaignId,
              sourceId: firstRegistrationWithCampaign.campaignSourceId,
              firstSeenAt: firstRegistrationWithCampaign.registeredAt,
            }
          : null;

  const eventSummaryMap = new Map<
    string,
    { count: number; latestAt: Date; verificationStatuses: Set<string> }
  >();
  for (const row of eventRows) {
    const existing = eventSummaryMap.get(row.eventName);
    if (existing) {
      existing.count += 1;
      if (row.occurredAt > existing.latestAt) existing.latestAt = row.occurredAt;
      existing.verificationStatuses.add(row.verificationStatus);
    } else {
      eventSummaryMap.set(row.eventName, {
        count: 1,
        latestAt: row.occurredAt,
        verificationStatuses: new Set([row.verificationStatus]),
      });
    }
  }

  const verifiedApiActivations = eventRows.filter((row) =>
    isVerifiedApiActivation({
      eventName: row.eventName,
      sourceType: row.sourceType,
      verificationStatus: row.verificationStatus,
    }),
  ).length;

  return {
    participant,
    acquisition: {
      campaignId: acquisitionCandidate?.campaignId ?? null,
      campaignName: acquisitionCandidate?.campaignId
        ? campaignNames.get(acquisitionCandidate.campaignId) ?? null
        : null,
      sourceId: acquisitionCandidate?.sourceId ?? null,
      sourceLabel: acquisitionCandidate?.sourceId
        ? sourceLabels.get(acquisitionCandidate.sourceId) ?? null
        : null,
      firstSeenAt: acquisitionCandidate?.firstSeenAt ?? null,
    },
    registrations: registrationRows.map((row) => ({
      id: row.id,
      registeredAt: row.registeredAt,
      eventId: row.eventId,
      eventName: row.eventName,
      campaignName: row.campaignName,
      sourceLabel: row.sourceLabel,
    })),
    eventSummary: Array.from(eventSummaryMap.entries())
      .map(([eventName, value]) => ({
        eventName,
        count: value.count,
        latestAt: value.latestAt,
        verificationStatuses: Array.from(value.verificationStatuses),
      }))
      .sort((a, b) => b.latestAt.getTime() - a.latestAt.getTime()),
    events: eventRows.map((row) => ({
      id: row.id,
      eventName: row.eventName,
      occurredAt: row.occurredAt,
      sourceType: row.sourceType,
      verificationStatus: row.verificationStatus,
    })),
    githubRepositories: repoRows,
    projectSubmissions: submissionRows,
    counts: {
      canonicalEvents: eventRows.length,
      verifiedApiActivations,
      projectSubmissions: submissionRows.length,
      verifiedProjects: submissionRows.filter((row) => row.status === "approved")
        .length,
    },
  };
}
