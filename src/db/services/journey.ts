import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { getDb } from "@/db";
import {
  attributionRecords,
  campaignSources,
  campaigns,
  canonicalEvents,
  eventAttendance,
  events,
  githubRepositories,
  integrations,
  participants,
  projectSubmissions,
  registrations,
} from "@/db/schema";
import {
  buildJourneySteps,
  summarizeJourney,
  type JourneyAttribution,
  type JourneyStep,
} from "@/lib/journey";

export class JourneyNotFoundError extends Error {}

export type DeveloperJourney = {
  participant: {
    id: string;
    displayName: string;
    createdAt: string;
    externalSubjectId: string | null;
  };
  steps: JourneyStep[];
  summary: ReturnType<typeof summarizeJourney>;
  attribution: JourneyAttribution[];
};

/**
 * Loads one developer's journey inside one organisation. Every step comes
 * from stored records; missing relationships are not invented.
 */
export async function getDeveloperJourney(input: {
  organisationId: string;
  participantId: string;
}): Promise<DeveloperJourney> {
  const db = getDb();
  const [participant] = await db
    .select({
      id: participants.id,
      displayName: participants.displayName,
      createdAt: participants.createdAt,
      externalSubjectId: participants.externalSubjectId,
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
    throw new JourneyNotFoundError("Developer not found in this organisation.");
  }

  const [
    canonicalRows,
    registrationRows,
    attendanceRows,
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
        eventRecordId: canonicalEvents.eventRecordId,
        integrationId: canonicalEvents.integrationId,
        metadata: canonicalEvents.metadata,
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
        id: eventAttendance.id,
        checkedInAt: eventAttendance.checkedInAt,
        eventId: eventAttendance.eventId,
        eventName: events.name,
        method: eventAttendance.method,
      })
      .from(eventAttendance)
      .leftJoin(events, eq(eventAttendance.eventId, events.id))
      .where(
        and(
          eq(eventAttendance.organisationId, input.organisationId),
          eq(eventAttendance.participantId, input.participantId),
        ),
      )
      .orderBy(asc(eventAttendance.checkedInAt)),
    db
      .select({
        id: projectSubmissions.id,
        submittedAt: projectSubmissions.submittedAt,
        status: projectSubmissions.status,
        repositoryUrl: projectSubmissions.repositoryUrl,
        demoUrl: projectSubmissions.demoUrl,
        description: projectSubmissions.description,
        eventId: projectSubmissions.eventId,
        campaignId: projectSubmissions.campaignId,
      })
      .from(projectSubmissions)
      .where(
        and(
          eq(projectSubmissions.organisationId, input.organisationId),
          eq(projectSubmissions.participantId, input.participantId),
        ),
      )
      .orderBy(asc(projectSubmissions.submittedAt)),
    db
      .select({
        id: githubRepositories.id,
        linkedAt: githubRepositories.linkedAt,
        fullName: githubRepositories.fullName,
        htmlUrl: githubRepositories.htmlUrl,
        isDemo: githubRepositories.isDemo,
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
        id: attributionRecords.id,
        model: attributionRecords.model,
        campaignId: attributionRecords.campaignId,
        campaignName: campaigns.name,
        campaignSourceId: attributionRecords.campaignSourceId,
        sourceLabel: campaignSources.label,
        conversionEventId: attributionRecords.conversionEventId,
        calculatedAt: attributionRecords.calculatedAt,
      })
      .from(attributionRecords)
      .leftJoin(campaigns, eq(attributionRecords.campaignId, campaigns.id))
      .leftJoin(
        campaignSources,
        eq(attributionRecords.campaignSourceId, campaignSources.id),
      )
      .where(
        and(
          eq(attributionRecords.organisationId, input.organisationId),
          eq(attributionRecords.participantId, input.participantId),
        ),
      )
      .orderBy(desc(attributionRecords.calculatedAt)),
  ]);

  const campaignIds = new Set<string>();
  const sourceIds = new Set<string>();
  const integrationIds = new Set<string>();
  for (const row of canonicalRows) {
    if (row.campaignId) campaignIds.add(row.campaignId);
    if (row.campaignSourceId) sourceIds.add(row.campaignSourceId);
    if (row.integrationId) integrationIds.add(row.integrationId);
  }
  for (const row of registrationRows) {
    if (row.campaignId) campaignIds.add(row.campaignId);
    if (row.campaignSourceId) sourceIds.add(row.campaignSourceId);
  }
  for (const row of attributionRows) {
    if (row.campaignId) campaignIds.add(row.campaignId);
    if (row.campaignSourceId) sourceIds.add(row.campaignSourceId);
  }
  for (const row of submissionRows) {
    if (row.campaignId) campaignIds.add(row.campaignId);
  }

  const [campaignRows, sourceRows, integrationRows] = await Promise.all([
    campaignIds.size > 0
      ? db
          .select({ id: campaigns.id, name: campaigns.name })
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
          .select({ id: campaignSources.id, label: campaignSources.label })
          .from(campaignSources)
          .where(
            and(
              eq(campaignSources.organisationId, input.organisationId),
              inArray(campaignSources.id, [...sourceIds]),
            ),
          )
      : Promise.resolve([]),
    integrationIds.size > 0
      ? db
          .select({ id: integrations.id, name: integrations.name })
          .from(integrations)
          .where(
            and(
              eq(integrations.organisationId, input.organisationId),
              inArray(integrations.id, [...integrationIds]),
            ),
          )
      : Promise.resolve([]),
  ]);

  const campaignNames: Record<string, string> = {};
  for (const row of campaignRows) campaignNames[row.id] = row.name;
  const sourceLabels: Record<string, string> = {};
  for (const row of sourceRows) sourceLabels[row.id] = row.label;
  const integrationNames: Record<string, string> = {};
  for (const row of integrationRows) integrationNames[row.id] = row.name;

  const canonicalEventNames = new Map(
    canonicalRows.map((row) => [row.id, row.eventName]),
  );

  const steps = buildJourneySteps({
    canonicalEvents: canonicalRows,
    registrations: registrationRows,
    attendance: attendanceRows,
    projectSubmissions: submissionRows,
    githubRepositories: repoRows,
    campaignNames,
    sourceLabels,
    integrationNames,
  });
  const summary = summarizeJourney({
    steps,
    canonicalEvents: canonicalRows,
    projectSubmissions: submissionRows,
  });

  const attribution: JourneyAttribution[] = attributionRows.map((row) => ({
    id: row.id,
    model: row.model,
    campaignName: row.campaignName,
    sourceLabel: row.sourceLabel,
    conversionEventName: row.conversionEventId
      ? canonicalEventNames.get(row.conversionEventId) ?? null
      : null,
    calculatedAt: row.calculatedAt.toISOString(),
  }));

  return {
    participant: {
      id: participant.id,
      displayName: participant.displayName ?? "Unnamed developer",
      createdAt: participant.createdAt.toISOString(),
      externalSubjectId: participant.externalSubjectId,
    },
    steps,
    summary,
    attribution,
  };
}
