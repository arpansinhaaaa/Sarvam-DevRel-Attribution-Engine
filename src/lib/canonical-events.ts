/**
 * Canonical event vocabulary. Kept in a pure module so client components
 * can validate event names without pulling in server-only crypto code.
 * Extend this list deliberately when a new event type is approved.
 */
export const CANONICAL_EVENT_NAMES = [
  "developer_account_created",
  "api_key_created",
  "first_api_call_succeeded",
  "api_call_succeeded",
  "api_call_failed",
  "repeated_api_usage",
  "developer_onboarding_started",
  "developer_onboarding_completed",
  "project_created",
  "github_repository_linked",
  "github_commit_observed",
  "github_pull_request_observed",
  "github_release_observed",
  "project_submitted",
  "project_verified",
  "contribution_made",
  "developer_returned",
  "landing_page_visit",
  "registration_completed",
] as const;

export type CanonicalEventName = (typeof CANONICAL_EVENT_NAMES)[number];
