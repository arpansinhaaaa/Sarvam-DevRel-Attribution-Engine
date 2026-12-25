/**
 * Pure role-based access control rules.
 *
 * These same rules are enforced server-side on every query and mutation;
 * hiding UI elements is never the only control. Ambassador users can only
 * access their own profile, events and permitted personal performance data.
 */

export type DevRelRole =
  | "organisation_owner"
  | "organisation_admin"
  | "devrel_manager"
  | "analyst"
  | "read_only";

export type OrganisationRole = DevRelRole | "ambassador";

export type AmbassadorStatus =
  | "pending"
  | "active"
  | "inactive"
  | "suspended"
  | "archived";

export function isDevRelRole(role: OrganisationRole): role is DevRelRole {
  return role !== "ambassador";
}

/** Every DevRel role may view dashboards and analytics. */
export function canViewAnalytics(role: OrganisationRole): boolean {
  return isDevRelRole(role);
}

/** Create and edit campaigns, events and ambassador records. */
export function canManageProgramme(role: OrganisationRole): boolean {
  return (
    role === "organisation_owner" ||
    role === "organisation_admin" ||
    role === "devrel_manager"
  );
}

/** Approve or reject ambassador events and their reports. */
export function canApproveEvents(role: OrganisationRole): boolean {
  return canManageProgramme(role);
}

/** Invite, change status, assign cohorts/tags, export and archive ambassadors. */
export function canManageAmbassadors(role: OrganisationRole): boolean {
  return canManageProgramme(role);
}

/** Manage integrations, webhook secrets and API keys. */
export function canManageIntegrations(role: OrganisationRole): boolean {
  return role === "organisation_owner" || role === "organisation_admin";
}

/** Configure potential score weights and activation definitions. */
export function canConfigureScoring(role: OrganisationRole): boolean {
  return role === "organisation_owner" || role === "organisation_admin";
}

/** Export reports and data. */
export function canExportData(role: OrganisationRole): boolean {
  return (
    role === "organisation_owner" ||
    role === "organisation_admin" ||
    role === "devrel_manager" ||
    role === "analyst"
  );
}

/** Invite and manage team members. */
export function canManageTeam(role: OrganisationRole): boolean {
  return role === "organisation_owner";
}

/**
 * Ambassador workspace access. Pending ambassadors keep access so they can
 * complete their onboarding profile; active ambassadors have the full
 * workspace. Inactive, suspended and archived ambassadors lose access, and
 * every status change is recorded in the status history with evidence.
 */
export function ambassadorWorkspaceAccess(status: AmbassadorStatus): boolean {
  return status === "active" || status === "pending";
}
