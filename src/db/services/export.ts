import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  ambassadors,
  auditLogs,
  campaignSources,
  campaigns,
  canonicalEvents,
  consents,
  deletionAuditLogs,
  eventAttendance,
  events,
  importBatches,
  integrations,
  organisationMembers,
  organisations,
  participants,
  projectReviews,
  projectSubmissions,
  registrations,
  users,
  visitors,
} from "@/db/schema";
import {
  getHubOverview,
  getLeaderboards,
  getRetentionCohorts,
  type HubFilters,
} from "@/db/services/hub";
import { buildWeeklyReport } from "@/lib/cowork";
import { toCsv } from "@/lib/csv";

export const EXPORT_FORMAT_VERSION = 1;

export class OrganisationExportNotFoundError extends Error {}

export function buildExportFilename(
  slug: string,
  date: Date = new Date(),
): string {
  const safeSlug =
    slug
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "") || "organisation";
  const day = date.toISOString().slice(0, 10);
  return `buildtrail-export-${safeSlug}-${day}.json`;
}

/**
 * Builds a complete JSON export of one organisation's data. Integration
 * secrets, encrypted configuration, password hashes and encrypted email
 * fields are deliberately excluded. The caller must already have checked
 * the export permission for the organisation.
 */
export async function exportOrganisationData(organisationId: string) {
  const db = getDb();
  const [organisation] = await db
    .select({
      id: organisations.id,
      name: organisations.name,
      slug: organisations.slug,
      website: organisations.website,
      timezone: organisations.timezone,
      currency: organisations.currency,
      createdAt: organisations.createdAt,
    })
    .from(organisations)
    .where(eq(organisations.id, organisationId))
    .limit(1);
  if (!organisation) {
    throw new OrganisationExportNotFoundError("Organisation not found.");
  }

  const [
    members,
    ambassadorRows,
    campaignRows,
    sourceRows,
    eventRows,
    registrationRows,
    attendanceRows,
    canonicalEventRows,
    submissionRows,
    reviewRows,
    auditRows,
    integrationRows,
    participantRows,
    consentRows,
    visitorRows,
    importRows,
    deletionRows,
  ] = await Promise.all([
    db
      .select({
        userId: organisationMembers.userId,
        role: organisationMembers.role,
        createdAt: organisationMembers.createdAt,
        name: users.name,
        email: users.email,
      })
      .from(organisationMembers)
      .innerJoin(users, eq(organisationMembers.userId, users.id))
      .where(eq(organisationMembers.organisationId, organisationId)),
    db
      .select({
        id: ambassadors.id,
        userId: ambassadors.userId,
        displayName: ambassadors.displayName,
        profileImage: ambassadors.profileImage,
        publicProfileUrl: ambassadors.publicProfileUrl,
        stateId: ambassadors.stateId,
        cityId: ambassadors.cityId,
        collegeId: ambassadors.collegeId,
        affiliation: ambassadors.affiliation,
        cohortId: ambassadors.cohortId,
        joinDate: ambassadors.joinDate,
        status: ambassadors.status,
        createdAt: ambassadors.createdAt,
        updatedAt: ambassadors.updatedAt,
      })
      .from(ambassadors)
      .where(eq(ambassadors.organisationId, organisationId)),
    db
      .select()
      .from(campaigns)
      .where(eq(campaigns.organisationId, organisationId)),
    db
      .select()
      .from(campaignSources)
      .where(eq(campaignSources.organisationId, organisationId)),
    db.select().from(events).where(eq(events.organisationId, organisationId)),
    db
      .select()
      .from(registrations)
      .where(eq(registrations.organisationId, organisationId)),
    db
      .select()
      .from(eventAttendance)
      .where(eq(eventAttendance.organisationId, organisationId)),
    db
      .select()
      .from(canonicalEvents)
      .where(eq(canonicalEvents.organisationId, organisationId)),
    db
      .select()
      .from(projectSubmissions)
      .where(eq(projectSubmissions.organisationId, organisationId)),
    db
      .select()
      .from(projectReviews)
      .where(eq(projectReviews.organisationId, organisationId)),
    db
      .select()
      .from(auditLogs)
      .where(eq(auditLogs.organisationId, organisationId)),
    db
      .select({
        id: integrations.id,
        provider: integrations.provider,
        name: integrations.name,
        status: integrations.status,
        allowedEventNames: integrations.allowedEventNames,
        lastEventAt: integrations.lastEventAt,
        revokedAt: integrations.revokedAt,
        createdAt: integrations.createdAt,
      })
      .from(integrations)
      .where(eq(integrations.organisationId, organisationId)),
    db
      .select({
        id: participants.id,
        displayName: participants.displayName,
        externalSubjectId: participants.externalSubjectId,
        createdAt: participants.createdAt,
      })
      .from(participants)
      .where(eq(participants.organisationId, organisationId)),
    db
      .select()
      .from(consents)
      .where(eq(consents.organisationId, organisationId)),
    db
      .select()
      .from(visitors)
      .where(eq(visitors.organisationId, organisationId)),
    db
      .select()
      .from(importBatches)
      .where(eq(importBatches.organisationId, organisationId)),
    db
      .select()
      .from(deletionAuditLogs)
      .where(eq(deletionAuditLogs.organisationId, organisationId))
      .orderBy(desc(deletionAuditLogs.createdAt)),
  ]);

  return {
    formatVersion: EXPORT_FORMAT_VERSION,
    exportedAt: new Date().toISOString(),
    organisation,
    members,
    ambassadors: ambassadorRows,
    campaigns: campaignRows,
    campaignSources: sourceRows,
    events: eventRows,
    registrations: registrationRows,
    eventAttendance: attendanceRows,
    canonicalEvents: canonicalEventRows,
    projectSubmissions: submissionRows,
    projectReviews: reviewRows,
    auditLogs: auditRows,
    integrations: integrationRows,
    participants: participantRows,
    consents: consentRows,
    visitors: visitorRows,
    importBatches: importRows,
    deletionAuditLogs: deletionRows,
  };
}

export const EXPORT_CSV_DATASETS = [
  { key: "ambassadors", label: "Ambassadors" },
  { key: "events", label: "Events" },
  { key: "registrations", label: "Registrations" },
  { key: "attendance", label: "Attendance" },
  { key: "canonical-events", label: "Canonical events" },
  { key: "projects", label: "Project submissions" },
  { key: "leaderboards", label: "Leaderboards" },
  { key: "weekly-report", label: "Weekly report summary" },
] as const;

export type ExportCsvDataset = (typeof EXPORT_CSV_DATASETS)[number]["key"];

export function isExportCsvDataset(value: string): value is ExportCsvDataset {
  return EXPORT_CSV_DATASETS.some((dataset) => dataset.key === value);
}

export function exportCsvDatasetLabel(dataset: ExportCsvDataset): string {
  return (
    EXPORT_CSV_DATASETS.find((item) => item.key === dataset)?.label ?? dataset
  );
}

function safeSlug(slug: string): string {
  return (
    slug
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "") || "organisation"
  );
}

export function buildCsvFilename(
  slug: string,
  dataset: ExportCsvDataset,
  date: Date = new Date(),
): string {
  const day = date.toISOString().slice(0, 10);
  return `buildtrail-${dataset}-${safeSlug(slug)}-${day}.csv`;
}

type CsvDatasetResult = {
  headers: string[];
  rows: Array<Array<unknown>>;
};

async function buildCsvDataset(
  organisationId: string,
  dataset: ExportCsvDataset,
  filters?: HubFilters,
): Promise<CsvDatasetResult> {
  const db = getDb();
  switch (dataset) {
    case "ambassadors": {
      const rows = await db
        .select({
          id: ambassadors.id,
          displayName: ambassadors.displayName,
          status: ambassadors.status,
          affiliation: ambassadors.affiliation,
          joinDate: ambassadors.joinDate,
          createdAt: ambassadors.createdAt,
          updatedAt: ambassadors.updatedAt,
        })
        .from(ambassadors)
        .where(eq(ambassadors.organisationId, organisationId))
        .orderBy(ambassadors.displayName);
      return {
        headers: [
          "id",
          "display_name",
          "status",
          "affiliation",
          "join_date",
          "created_at",
          "updated_at",
        ],
        rows: rows.map((row) => [
          row.id,
          row.displayName,
          row.status,
          row.affiliation,
          row.joinDate,
          row.createdAt,
          row.updatedAt,
        ]),
      };
    }
    case "events": {
      const rows = await db
        .select({
          id: events.id,
          name: events.name,
          eventType: events.eventType,
          format: events.format,
          status: events.status,
          startsAt: events.startsAt,
          endsAt: events.endsAt,
          venue: events.venue,
          capacity: events.capacity,
          createdAt: events.createdAt,
        })
        .from(events)
        .where(eq(events.organisationId, organisationId))
        .orderBy(desc(events.createdAt));
      return {
        headers: [
          "id",
          "name",
          "event_type",
          "format",
          "status",
          "starts_at",
          "ends_at",
          "venue",
          "capacity",
          "created_at",
        ],
        rows: rows.map((row) => [
          row.id,
          row.name,
          row.eventType,
          row.format,
          row.status,
          row.startsAt,
          row.endsAt,
          row.venue,
          row.capacity,
          row.createdAt,
        ]),
      };
    }
    case "registrations": {
      const rows = await db
        .select({
          id: registrations.id,
          eventId: registrations.eventId,
          campaignId: registrations.campaignId,
          campaignSourceId: registrations.campaignSourceId,
          participantId: registrations.participantId,
          registeredAt: registrations.registeredAt,
        })
        .from(registrations)
        .where(eq(registrations.organisationId, organisationId))
        .orderBy(desc(registrations.registeredAt));
      return {
        headers: [
          "id",
          "event_id",
          "campaign_id",
          "campaign_source_id",
          "participant_id",
          "registered_at",
        ],
        rows: rows.map((row) => [
          row.id,
          row.eventId,
          row.campaignId,
          row.campaignSourceId,
          row.participantId,
          row.registeredAt,
        ]),
      };
    }
    case "attendance": {
      const rows = await db
        .select({
          id: eventAttendance.id,
          eventId: eventAttendance.eventId,
          participantId: eventAttendance.participantId,
          checkedInAt: eventAttendance.checkedInAt,
          method: eventAttendance.method,
        })
        .from(eventAttendance)
        .where(eq(eventAttendance.organisationId, organisationId))
        .orderBy(desc(eventAttendance.checkedInAt));
      return {
        headers: [
          "id",
          "event_id",
          "participant_id",
          "checked_in_at",
          "method",
        ],
        rows: rows.map((row) => [
          row.id,
          row.eventId,
          row.participantId,
          row.checkedInAt,
          row.method,
        ]),
      };
    }
    case "canonical-events": {
      const rows = await db
        .select({
          id: canonicalEvents.id,
          externalEventId: canonicalEvents.externalEventId,
          eventName: canonicalEvents.eventName,
          sourceType: canonicalEvents.sourceType,
          verificationStatus: canonicalEvents.verificationStatus,
          occurredAt: canonicalEvents.occurredAt,
          receivedAt: canonicalEvents.receivedAt,
          ambassadorId: canonicalEvents.ambassadorId,
          campaignId: canonicalEvents.campaignId,
          participantId: canonicalEvents.participantId,
          integrationId: canonicalEvents.integrationId,
        })
        .from(canonicalEvents)
        .where(eq(canonicalEvents.organisationId, organisationId))
        .orderBy(desc(canonicalEvents.occurredAt));
      return {
        headers: [
          "id",
          "external_event_id",
          "event_name",
          "source_type",
          "verification_status",
          "occurred_at",
          "received_at",
          "ambassador_id",
          "campaign_id",
          "participant_id",
          "integration_id",
        ],
        rows: rows.map((row) => [
          row.id,
          row.externalEventId,
          row.eventName,
          row.sourceType,
          row.verificationStatus,
          row.occurredAt,
          row.receivedAt,
          row.ambassadorId,
          row.campaignId,
          row.participantId,
          row.integrationId,
        ]),
      };
    }
    case "projects": {
      const rows = await db
        .select({
          id: projectSubmissions.id,
          participantId: projectSubmissions.participantId,
          campaignId: projectSubmissions.campaignId,
          eventId: projectSubmissions.eventId,
          repositoryUrl: projectSubmissions.repositoryUrl,
          demoUrl: projectSubmissions.demoUrl,
          description: projectSubmissions.description,
          status: projectSubmissions.status,
          submittedAt: projectSubmissions.submittedAt,
        })
        .from(projectSubmissions)
        .where(eq(projectSubmissions.organisationId, organisationId))
        .orderBy(desc(projectSubmissions.submittedAt));
      return {
        headers: [
          "id",
          "participant_id",
          "campaign_id",
          "event_id",
          "repository_url",
          "demo_url",
          "description",
          "status",
          "submitted_at",
        ],
        rows: rows.map((row) => [
          row.id,
          row.participantId,
          row.campaignId,
          row.eventId,
          row.repositoryUrl,
          row.demoUrl,
          row.description,
          row.status,
          row.submittedAt,
        ]),
      };
    }
    case "leaderboards": {
      const { leaderboards } = await getLeaderboards(
        filters ?? { organisationId },
      );
      const rows: Array<Array<unknown>> = [];
      for (const board of leaderboards) {
        for (const row of board.rows) {
          rows.push([
            board.key,
            board.title,
            board.unit,
            board.available,
            row.rank,
            row.ambassadorId,
            row.displayName,
            row.cityName,
            row.stateName,
            row.value,
            row.previousValue,
            row.delta,
            row.sampleSize,
            row.provenance,
          ]);
        }
      }
      return {
        headers: [
          "leaderboard_key",
          "leaderboard_title",
          "unit",
          "available",
          "rank",
          "ambassador_id",
          "display_name",
          "city",
          "state",
          "value",
          "previous_value",
          "delta",
          "sample_size",
          "provenance",
        ],
        rows,
      };
    }
    case "weekly-report": {
      const to = filters?.to ?? new Date();
      const from =
        filters?.from ?? new Date(to.getTime() - 7 * 86_400_000);
      const [overview, retention, organisationRow] = await Promise.all([
        getHubOverview(filters ?? { organisationId, from, to }),
        getRetentionCohorts({ organisationId, from, to }),
        db
          .select({ name: organisations.name })
          .from(organisations)
          .where(eq(organisations.id, organisationId))
          .limit(1),
      ]);
      const report = buildWeeklyReport({
        organisationName: organisationRow[0]?.name ?? "Organisation",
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
      return {
        headers: ["metric", "value"],
        rows: [
          ["total_ambassadors", report.summary.totalAmbassadors],
          ["active_ambassadors", report.summary.activeAmbassadors],
          ["events", report.summary.events],
          ["unique_registrations", report.summary.uniqueRegistrations],
          ["attendance", report.summary.attendance],
          [
            "attendance_conversion_percent",
            report.summary.attendanceConversionPercent,
          ],
          [
            "verified_api_activations",
            report.summary.verifiedApiActivations,
          ],
          ["project_submissions", report.summary.projectSubmissions],
          ["verified_projects", report.summary.verifiedProjects],
        ],
      };
    }
  }
}

export async function exportOrganisationCsv(
  organisationId: string,
  dataset: ExportCsvDataset,
  filters?: HubFilters,
): Promise<{ filename: string; csv: string; rowCount: number }> {
  const db = getDb();
  const [organisation] = await db
    .select({ slug: organisations.slug })
    .from(organisations)
    .where(eq(organisations.id, organisationId))
    .limit(1);
  if (!organisation) {
    throw new OrganisationExportNotFoundError("Organisation not found.");
  }
  const { headers, rows } = await buildCsvDataset(
    organisationId,
    dataset,
    filters,
  );
  return {
    filename: buildCsvFilename(organisation.slug, dataset),
    csv: toCsv(headers, rows),
    rowCount: rows.length,
  };
}
