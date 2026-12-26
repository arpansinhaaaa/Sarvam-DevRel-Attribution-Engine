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

export type OrganisationAccess = {
  role: OrganisationRole;
  /** Set when the user is an ambassador in this organisation. */
  ambassadorId: string | null;
};

/**
 * Resolves access to one organisation from a membership lookup and an
 * ambassador lookup. A membership always wins. No membership and no
 * ambassador record means no access, which is how cross-organisation
 * access is denied.
 */
export function resolveOrganisationAccess(input: {
  membershipRole: OrganisationRole | null;
  ambassadorId: string | null;
}): OrganisationAccess | null {
  if (input.membershipRole) {
    return { role: input.membershipRole, ambassadorId: null };
  }
  if (input.ambassadorId) {
    return { role: "ambassador", ambassadorId: input.ambassadorId };
  }
  return null;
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

/** Choose the AI models that power the assistant and review agents. */
export function canConfigureAi(role: OrganisationRole): boolean {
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

/** View the team directory and pending invitations. */
export function canViewTeam(role: OrganisationRole): boolean {
  return role === "organisation_owner" || role === "organisation_admin";
}

/** Create and manage scheduled exports. */
export function canManageScheduledExports(role: OrganisationRole): boolean {
  return role === "organisation_owner" || role === "organisation_admin";
}

/** View the observability dashboard and alerts. */
export function canViewObservability(role: OrganisationRole): boolean {
  return role === "organisation_owner" || role === "organisation_admin";
}

/** Invite and manage team members. */
export function canManageTeam(role: OrganisationRole): boolean {
  return role === "organisation_owner";
}

/** Delete the whole organisation. Owner only, with typed confirmation. */
export function canDeleteOrganisation(role: OrganisationRole): boolean {
  return role === "organisation_owner";
}

/** Delete or anonymise participants and run the retention policy. */
export function canDeleteData(role: OrganisationRole): boolean {
  return role === "organisation_owner" || role === "organisation_admin";
}

/** View the organisation audit log. */
export function canViewAuditLogs(role: OrganisationRole): boolean {
  return role === "organisation_owner" || role === "organisation_admin";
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
