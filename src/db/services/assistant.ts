import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { organisations } from "@/db/schema";
import { getOrganisationAiSettings } from "@/db/services/ai-settings";
import { getHubOverview } from "@/db/services/hub";

export type OrganisationSnapshot = {
  organisationName: string;
  primaryChatModel: string;
  fallbackChatModel: string;
  snapshotText: string;
};

/**
 * Loads a compact, organisation-scoped snapshot for the assistant and voice
 * agent. Only aggregate counts are included; raw names, emails and
 * participant timelines never leave the database.
 */
export async function loadOrganisationSnapshot(
  organisationId: string,
): Promise<OrganisationSnapshot> {
  const db = getDb();
  const [organisationRow] = await db
    .select({ name: organisations.name })
    .from(organisations)
    .where(eq(organisations.id, organisationId))
    .limit(1);
  const organisationName = organisationRow?.name ?? "this organisation";

  const [overview, aiSettings] = await Promise.all([
    getHubOverview({ organisationId }),
    getOrganisationAiSettings(organisationId),
  ]);
  const totals = overview.metrics.totals;
  const lines = [
    `Organisation: ${organisationName}`,
    `Ambassadors: ${totals.totalAmbassadors} total, ${totals.activeAmbassadors} active, ${totals.pendingAmbassadors} pending`,
    `Events: ${totals.events}`,
    `Registrations: ${totals.uniqueRegistrations} unique (${totals.registrations} total)`,
    `Attendance: ${totals.attendance}`,
    `Verified API activations: ${totals.verifiedApiActivations}`,
    `Project submissions: ${totals.projectSubmissions} (${totals.verifiedProjects} verified)`,
    `Repeat participants: ${totals.repeatParticipants}`,
    `Telemetry connected: ${overview.metrics.telemetryConnected ? "yes" : "no"}`,
  ];

  return {
    organisationName,
    primaryChatModel: aiSettings.primaryChatModel,
    fallbackChatModel: aiSettings.fallbackChatModel,
    snapshotText: lines.join("\n"),
  };
}
