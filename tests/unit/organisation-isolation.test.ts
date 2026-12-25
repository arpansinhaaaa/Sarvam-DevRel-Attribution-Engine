import { describe, expect, it } from "vitest";
import {
  activationDefinitions,
  ambassadorCohorts,
  ambassadorInvites,
  ambassadorScoreConfigs,
  ambassadorScoreSnapshots,
  ambassadorStatusHistory,
  ambassadorTagAssignments,
  ambassadorTags,
  ambassadors,
  attributionRecords,
  auditLogs,
  campaignSources,
  campaigns,
  canonicalEvents,
  consents,
  eventAttendance,
  eventOrganisers,
  eventReports,
  events,
  githubRepositories,
  identityLinks,
  importBatches,
  integrations,
  notifications,
  organisationMembers,
  participants,
  projectReviews,
  projectSubmissions,
  referralRelationships,
  registrations,
  visitors,
} from "../../src/db/schema";
import { resolveOrganisationAccess } from "../../src/lib/rbac";

const TENANT_TABLES = [
  ["ambassadorCohorts", ambassadorCohorts],
  ["ambassadorTags", ambassadorTags],
  ["ambassadors", ambassadors],
  ["ambassadorTagAssignments", ambassadorTagAssignments],
  ["ambassadorStatusHistory", ambassadorStatusHistory],
  ["ambassadorInvites", ambassadorInvites],
  ["activationDefinitions", activationDefinitions],
  ["campaigns", campaigns],
  ["campaignSources", campaignSources],
  ["consents", consents],
  ["identityLinks", identityLinks],
  ["visitors", visitors],
  ["events", events],
  ["eventOrganisers", eventOrganisers],
  ["eventReports", eventReports],
  ["registrations", registrations],
  ["eventAttendance", eventAttendance],
  ["githubRepositories", githubRepositories],
  ["organisationMembers", organisationMembers],
  ["participants", participants],
  ["importBatches", importBatches],
  ["auditLogs", auditLogs],
  ["notifications", notifications],
  ["projectSubmissions", projectSubmissions],
  ["projectReviews", projectReviews],
  ["referralRelationships", referralRelationships],
  ["ambassadorScoreConfigs", ambassadorScoreConfigs],
  ["ambassadorScoreSnapshots", ambassadorScoreSnapshots],
  ["attributionRecords", attributionRecords],
  ["integrations", integrations],
  ["canonicalEvents", canonicalEvents],
] as const;

describe("organisation isolation", () => {
  it("denies access when there is no membership and no ambassador record", () => {
    expect(
      resolveOrganisationAccess({
        membershipRole: null,
        ambassadorId: null,
      }),
    ).toBeNull();
  });

  it("returns the membership role when the user is a member", () => {
    expect(
      resolveOrganisationAccess({
        membershipRole: "analyst",
        ambassadorId: null,
      }),
    ).toEqual({ role: "analyst", ambassadorId: null });
  });

  it("returns the ambassador role only for the linked ambassador record", () => {
    expect(
      resolveOrganisationAccess({
        membershipRole: null,
        ambassadorId: "amb-1",
      }),
    ).toEqual({ role: "ambassador", ambassadorId: "amb-1" });
  });

  it("prefers a membership over an ambassador record", () => {
    expect(
      resolveOrganisationAccess({
        membershipRole: "organisation_owner",
        ambassadorId: "amb-1",
      }),
    ).toEqual({ role: "organisation_owner", ambassadorId: null });
  });

  it("every tenant-scoped table carries an organisationId column", () => {
    for (const [name, table] of TENANT_TABLES) {
      expect(table, `${name} must have organisationId`).toHaveProperty(
        "organisationId",
      );
    }
  });
});
