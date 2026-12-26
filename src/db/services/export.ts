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
