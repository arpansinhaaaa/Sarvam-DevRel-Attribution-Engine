export const TEAM_ROLES = [
  "organisation_admin",
  "devrel_manager",
  "analyst",
  "read_only",
] as const;

export type TeamRole = (typeof TEAM_ROLES)[number];

export const TEAM_ROLE_LABELS: Record<TeamRole, string> = {
  organisation_admin: "Admin",
  devrel_manager: "Manager",
  analyst: "Analyst",
  read_only: "Read-only",
};

export const DEFAULT_TEAM_INVITE_EXPIRY_DAYS = 7;

export function isTeamRole(value: string): value is TeamRole {
  return (TEAM_ROLES as readonly string[]).includes(value);
}

export function teamRoleLabel(role: string): string {
  if (isTeamRole(role)) return TEAM_ROLE_LABELS[role];
  if (role === "organisation_owner") return "Owner";
  if (role === "ambassador") return "Ambassador";
  return role;
}

export function normaliseTeamEmail(email: string): string {
  return email.trim().toLowerCase();
}
