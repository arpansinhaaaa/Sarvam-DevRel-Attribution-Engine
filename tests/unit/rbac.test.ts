import { describe, expect, it } from "vitest";
import {
  ambassadorWorkspaceAccess,
  canApproveEvents,
  canConfigureScoring,
  canExportData,
  canManageAmbassadors,
  canManageIntegrations,
  canManageProgramme,
  canManageTeam,
  canViewAnalytics,
  isDevRelRole,
} from "../../src/lib/rbac";

const devRelRoles = [
  "organisation_owner",
  "organisation_admin",
  "devrel_manager",
  "analyst",
  "read_only",
] as const;

describe("rbac", () => {
  it("treats every non-ambassador role as a DevRel role", () => {
    for (const role of devRelRoles) {
      expect(isDevRelRole(role)).toBe(true);
    }
    expect(isDevRelRole("ambassador")).toBe(false);
  });

  it("lets all DevRel roles view analytics and blocks ambassadors", () => {
    for (const role of devRelRoles) {
      expect(canViewAnalytics(role)).toBe(true);
    }
    expect(canViewAnalytics("ambassador")).toBe(false);
  });

  it("restricts programme and event management to owner, admin and manager", () => {
    for (const role of [
      "organisation_owner",
      "organisation_admin",
      "devrel_manager",
    ] as const) {
      expect(canManageProgramme(role)).toBe(true);
      expect(canApproveEvents(role)).toBe(true);
      expect(canManageAmbassadors(role)).toBe(true);
    }
    expect(canManageProgramme("analyst")).toBe(false);
    expect(canApproveEvents("read_only")).toBe(false);
    expect(canManageAmbassadors("ambassador")).toBe(false);
  });

  it("restricts integrations and scoring configuration to owner and admin", () => {
    expect(canManageIntegrations("organisation_owner")).toBe(true);
    expect(canManageIntegrations("organisation_admin")).toBe(true);
    expect(canManageIntegrations("devrel_manager")).toBe(false);
    expect(canConfigureScoring("analyst")).toBe(false);
  });

  it("allows exports for owner, admin, manager and analyst only", () => {
    expect(canExportData("read_only")).toBe(false);
    expect(canExportData("ambassador")).toBe(false);
    expect(canExportData("analyst")).toBe(true);
    expect(canExportData("devrel_manager")).toBe(true);
  });

  it("reserves team management for the organisation owner", () => {
    expect(canManageTeam("organisation_owner")).toBe(true);
    expect(canManageTeam("organisation_admin")).toBe(false);
  });

  it("allows the ambassador workspace only for pending and active ambassadors", () => {
    expect(ambassadorWorkspaceAccess("active")).toBe(true);
    expect(ambassadorWorkspaceAccess("pending")).toBe(true);
    expect(ambassadorWorkspaceAccess("inactive")).toBe(false);
    expect(ambassadorWorkspaceAccess("suspended")).toBe(false);
    expect(ambassadorWorkspaceAccess("archived")).toBe(false);
  });
});
