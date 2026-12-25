import { and, eq, inArray } from "drizzle-orm";
import { getDb } from "@/db";
import {
  attributionRecords,
  campaignSources,
  campaigns,
  canonicalEvents,
  githubRepositories,
  participants,
  projectSubmissions,
  registrations,
} from "@/db/schema";
import {
  buildEvidenceGraph,
  type EvidenceGraph,
} from "@/lib/evidence-graph";

export class EvidenceGraphNotFoundError extends Error {}

/**
 * Loads the stored relationships for one developer or one campaign and
 * builds the evidence graph. Every edge traces to a stored record.
 */
export async function getEvidenceGraph(input: {
  organisationId: string;
  participantId?: string | null;
  campaignId?: string | null;
}): Promise<EvidenceGraph> {
  const db = getDb();
  const participantId = input.participantId ?? null;
  const campaignId = input.campaignId ?? null;
  if ((participantId && campaignId) || (!participantId && !campaignId)) {
    throw new EvidenceGraphNotFoundError(
      "Choose exactly one developer or campaign.",
    );
  }

  if (participantId) {
    const [participant] = await db
      .select({
        id: participants.id,
        displayName: participants.displayName,
      })
      .from(participants)
      .where(
        and(
          eq(participants.id, participantId),
          eq(participants.organisationId, input.organisationId),
        ),
      )
      .limit(1);
    if (!participant) {
      throw new EvidenceGraphNotFoundError(
        "Developer not found in this organisation.",
      );
    }

    const [
      eventRows,
      registrationRows,
      submissionRows,
      repoRows,
      attributionRows,
    ] = await Promise.all([
      db
        .select({
          id: canonicalEvents.id,
          eventName: canonicalEvents.eventName,
          occurredAt: canonicalEvents.occurredAt,
          sourceType: canonicalEvents.sourceType,
          verificationStatus: canonicalEvents.verificationStatus,
          campaignId: canonicalEvents.campaignId,
          campaignSourceId: canonicalEvents.campaignSourceId,
          participantId: canonicalEvents.participantId,
          metadata: canonicalEvents.metadata,
        })
        .from(canonicalEvents)
        .where(
          and(
            eq(canonicalEvents.organisationId, input.organisationId),
            eq(canonicalEvents.participantId, participantId),
          ),
        ),
      db
        .select({
          id: registrations.id,
          registeredAt: registrations.registeredAt,
          campaignId: registrations.campaignId,
          campaignSourceId: registrations.campaignSourceId,
          participantId: registrations.participantId,
        })
        .from(registrations)
        .where(
          and(
            eq(registrations.organisationId, input.organisationId),
            eq(registrations.participantId, participantId),
          ),
        ),
      db
        .select({
          id: projectSubmissions.id,
          participantId: projectSubmissions.participantId,
          campaignId: projectSubmissions.campaignId,
          status: projectSubmissions.status,
          submittedAt: projectSubmissions.submittedAt,
          repositoryUrl: projectSubmissions.repositoryUrl,
          demoUrl: projectSubmissions.demoUrl,
        })
        .from(projectSubmissions)
        .where(
          and(
            eq(projectSubmissions.organisationId, input.organisationId),
            eq(projectSubmissions.participantId, participantId),
          ),
        ),
      db
        .select({
          id: githubRepositories.id,
          fullName: githubRepositories.fullName,
          htmlUrl: githubRepositories.htmlUrl,
          participantId: githubRepositories.participantId,
          linkedAt: githubRepositories.linkedAt,
          isDemo: githubRepositories.isDemo,
        })
        .from(githubRepositories)
        .where(
          and(
            eq(githubRepositories.organisationId, input.organisationId),
            eq(githubRepositories.participantId, participantId),
          ),
        ),
      db
        .select({
          id: attributionRecords.id,
          model: attributionRecords.model,
          participantId: attributionRecords.participantId,
          campaignId: attributionRecords.campaignId,
          campaignSourceId: attributionRecords.campaignSourceId,
          conversionEventId: attributionRecords.conversionEventId,
          calculatedAt: attributionRecords.calculatedAt,
        })
        .from(attributionRecords)
        .where(
          and(
            eq(attributionRecords.organisationId, input.organisationId),
            eq(attributionRecords.participantId, participantId),
          ),
        ),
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
    for (const row of submissionRows) {
      if (row.campaignId) campaignIds.add(row.campaignId);
    }
    for (const row of attributionRows) {
      if (row.campaignId) campaignIds.add(row.campaignId);
      if (row.campaignSourceId) sourceIds.add(row.campaignSourceId);
    }

    const [campaignRows, sourceRows] = await Promise.all([
      campaignIds.size > 0
        ? db
            .select({
              id: campaigns.id,
              name: campaigns.name,
              status: campaigns.status,
            })
            .from(campaigns)
            .where(
              and(
                eq(campaigns.organisationId, input.organisationId),
                inArray(campaigns.id, [...campaignIds]),
              ),
            )
        : Promise.resolve([]),
      sourceIds.size > 0
        ? db
            .select({
              id: campaignSources.id,
              campaignId: campaignSources.campaignId,
              label: campaignSources.label,
              channel: campaignSources.channel,
            })
            .from(campaignSources)
            .where(
              and(
                eq(campaignSources.organisationId, input.organisationId),
                inArray(campaignSources.id, [...sourceIds]),
              ),
            )
        : Promise.resolve([]),
    ]);

    return buildEvidenceGraph({
      focus: {
        type: "developer",
        id: participant.id,
        label: participant.displayName ?? "Unnamed developer",
      },
      campaigns: campaignRows,
      sources: sourceRows,
      participants: [participant],
      canonicalEvents: eventRows,
      registrations: registrationRows,
      repositories: repoRows,
      projectSubmissions: submissionRows,
      attribution: attributionRows,
    });
  }

  const [campaign] = await db
    .select({
      id: campaigns.id,
      name: campaigns.name,
      status: campaigns.status,
    })
    .from(campaigns)
    .where(
      and(
        eq(campaigns.id, campaignId as string),
        eq(campaigns.organisationId, input.organisationId),
      ),
    )
    .limit(1);
  if (!campaign) {
    throw new EvidenceGraphNotFoundError(
      "Campaign not found in this organisation.",
    );
  }

  const [
    eventRows,
    registrationRows,
    submissionRows,
    attributionRows,
    sourceRows,
  ] = await Promise.all([
    db
      .select({
        id: canonicalEvents.id,
        eventName: canonicalEvents.eventName,
        occurredAt: canonicalEvents.occurredAt,
        sourceType: canonicalEvents.sourceType,
        verificationStatus: canonicalEvents.verificationStatus,
        campaignId: canonicalEvents.campaignId,
        campaignSourceId: canonicalEvents.campaignSourceId,
        participantId: canonicalEvents.participantId,
        metadata: canonicalEvents.metadata,
      })
      .from(canonicalEvents)
      .where(
        and(
          eq(canonicalEvents.organisationId, input.organisationId),
          eq(canonicalEvents.campaignId, campaign.id),
        ),
      ),
    db
      .select({
        id: registrations.id,
        registeredAt: registrations.registeredAt,
        campaignId: registrations.campaignId,
        campaignSourceId: registrations.campaignSourceId,
        participantId: registrations.participantId,
      })
      .from(registrations)
      .where(
        and(
          eq(registrations.organisationId, input.organisationId),
          eq(registrations.campaignId, campaign.id),
        ),
      ),
    db
      .select({
        id: projectSubmissions.id,
        participantId: projectSubmissions.participantId,
        campaignId: projectSubmissions.campaignId,
        status: projectSubmissions.status,
        submittedAt: projectSubmissions.submittedAt,
        repositoryUrl: projectSubmissions.repositoryUrl,
        demoUrl: projectSubmissions.demoUrl,
      })
      .from(projectSubmissions)
      .where(
        and(
          eq(projectSubmissions.organisationId, input.organisationId),
          eq(projectSubmissions.campaignId, campaign.id),
        ),
      ),
    db
      .select({
        id: attributionRecords.id,
        model: attributionRecords.model,
        participantId: attributionRecords.participantId,
        campaignId: attributionRecords.campaignId,
        campaignSourceId: attributionRecords.campaignSourceId,
        conversionEventId: attributionRecords.conversionEventId,
        calculatedAt: attributionRecords.calculatedAt,
      })
      .from(attributionRecords)
      .where(
        and(
          eq(attributionRecords.organisationId, input.organisationId),
          eq(attributionRecords.campaignId, campaign.id),
        ),
      ),
    db
      .select({
        id: campaignSources.id,
        campaignId: campaignSources.campaignId,
        label: campaignSources.label,
        channel: campaignSources.channel,
      })
      .from(campaignSources)
      .where(
        and(
          eq(campaignSources.organisationId, input.organisationId),
          eq(campaignSources.campaignId, campaign.id),
        ),
      ),
  ]);

  const participantIds = new Set<string>();
  for (const row of eventRows) {
    if (row.participantId) participantIds.add(row.participantId);
  }
  for (const row of registrationRows) participantIds.add(row.participantId);
  for (const row of submissionRows) participantIds.add(row.participantId);
  for (const row of attributionRows) participantIds.add(row.participantId);

  const [participantRows, repoRows] = await Promise.all([
    participantIds.size > 0
      ? db
          .select({
            id: participants.id,
            displayName: participants.displayName,
          })
          .from(participants)
          .where(
            and(
              eq(participants.organisationId, input.organisationId),
              inArray(participants.id, [...participantIds]),
            ),
          )
      : Promise.resolve([]),
    participantIds.size > 0
      ? db
          .select({
            id: githubRepositories.id,
            fullName: githubRepositories.fullName,
            htmlUrl: githubRepositories.htmlUrl,
            participantId: githubRepositories.participantId,
            linkedAt: githubRepositories.linkedAt,
            isDemo: githubRepositories.isDemo,
          })
          .from(githubRepositories)
          .where(
            and(
              eq(githubRepositories.organisationId, input.organisationId),
              inArray(githubRepositories.participantId, [...participantIds]),
            ),
          )
      : Promise.resolve([]),
  ]);

  return buildEvidenceGraph({
    focus: {
      type: "campaign",
      id: campaign.id,
      label: campaign.name,
    },
    campaigns: [campaign],
    sources: sourceRows,
    participants: participantRows,
    canonicalEvents: eventRows,
    registrations: registrationRows,
    repositories: repoRows,
    projectSubmissions: submissionRows,
    attribution: attributionRows,
  });
}
