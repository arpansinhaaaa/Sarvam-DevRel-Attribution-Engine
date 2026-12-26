import { canApproveEvents, type OrganisationRole } from "@/lib/rbac";

export type NotificationAudience = "ambassador" | "reviewer" | "self";

/**
 * Decides which notifications a viewer can see:
 * - ambassadors see notifications addressed to their ambassador record and
 *   any addressed directly to their user account;
 * - reviewers (owner, admin, manager) also see organisation-wide review
 *   notifications that have no user or ambassador target;
 * - everyone else sees only notifications addressed to their user account.
 */
export function notificationAudience(
  role: OrganisationRole,
  ambassadorId: string | null,
): NotificationAudience {
  if (role === "ambassador") {
    return ambassadorId ? "ambassador" : "self";
  }
  return canApproveEvents(role) ? "reviewer" : "self";
}

/**
 * Maps a notification type to the workspace page where the user can act on
 * it. Kept client-safe so the bell and the notification centre share it.
 */
export function notificationLink(type: string, role: string): string {
  switch (type) {
    case "event_submitted":
    case "event_report_submitted":
      return "/app/events";
    case "event_reviewed":
    case "event_report_reviewed":
      return role === "ambassador" ? "/ambassador/events" : "/app/events";
    case "weekly_report":
      return "/app/reports";
    case "team_invite_accepted":
      return "/app/settings/team";
    default:
      return "/app/notifications";
  }
}
