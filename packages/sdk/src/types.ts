/**
 * Canonical event vocabulary. This mirrors the platform's allow-list so the
 * SDK rejects unknown event names before a request is sent.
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

export const ENVIRONMENTS = [
  "production",
  "staging",
  "development",
  "demo",
] as const;

export type Environment = (typeof ENVIRONMENTS)[number];

export type EventMetadataValue = string | number | boolean | null;
export type EventMetadata = Record<string, EventMetadataValue>;

/** Developer-friendly event input using camelCase field names. */
export type DevRelEventInput = {
  /** Optional stable id. Generated once per event if omitted. */
  eventId?: string;
  eventName: CanonicalEventName;
  developerId?: string;
  externalSubjectId?: string;
  projectId?: string;
  ambassadorId?: string;
  campaignId?: string;
  campaignSourceId?: string;
  eventRecordId?: string;
  occurredAt?: Date | string;
  environment?: Environment;
  metadata?: EventMetadata;
};

/** Wire format accepted by POST /api/integrations/{id}/events. */
export type WebhookEventPayload = {
  event_id: string;
  event_name: CanonicalEventName;
  developer_id?: string;
  external_subject_id?: string;
  project_id?: string;
  ambassador_id?: string;
  campaign_id?: string;
  campaign_source_id?: string;
  event_record_id?: string;
  occurred_at: string;
  environment: Environment;
  metadata: EventMetadata;
};

export type SendResult = {
  accepted: number;
  duplicates: number;
  rejected: Array<{ eventId: string; reason: string }>;
};

export type DevRelClientOptions = {
  /** Base URL of the DevRel Attribution Engine, for example https://app.example.com */
  endpoint: string;
  /** Integration id shown on the integration setup page. */
  integrationId: string;
  /** Integration secret. Server-side only. Never ship this to a browser. */
  secret: string;
  /** Per-request timeout in milliseconds. Default 5000. */
  timeoutMs?: number;
  /** Number of retries after the first attempt. Default 2. */
  maxRetries?: number;
  /** Base delay for exponential backoff in milliseconds. Default 250. */
  retryBaseDelayMs?: number;
  /** Default environment when an event does not set one. Default production. */
  environment?: Environment;
  /** Custom fetch implementation, useful for tests or proxies. */
  fetch?: typeof fetch;
  /** Custom clock, useful for tests. */
  now?: () => Date;
  /** Custom sleep, useful for tests. */
  sleep?: (ms: number) => Promise<void>;
};
