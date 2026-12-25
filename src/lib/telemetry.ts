import { z } from "zod";
import { hmacSha256Hex, timingSafeEqualHex } from "@/lib/crypto";

/**
 * Canonical event vocabulary. Every integration feeds the same pipeline.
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

export const SOURCE_TYPES = [
  "native",
  "integration",
  "participant_report",
  "import",
  "admin",
  "simulated",
] as const;

export const VERIFICATION_STATUSES = [
  "observed",
  "integration_verified",
  "participant_reported",
  "imported",
  "admin_verified",
  "simulated",
] as const;

export const ENVIRONMENTS = [
  "production",
  "staging",
  "development",
  "demo",
] as const;

/**
 * Allow-listed metadata keys. Never accept API keys, tokens, prompts,
 * raw request bodies, source code or arbitrary personal data.
 */
export const ALLOWED_METADATA_KEYS = [
  "product",
  "endpoint_category",
  "event_category",
  "source_slug",
  "channel",
  "medium",
  "content",
  "referral_code",
  "sdk_version",
  "integration_provider",
  "reason",
  "plan",
  "region",
  "event_type",
  "format",
  "status",
  "method",
  "test",
  "campaign",
  "source",
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "environment",
  "provider",
  "repository",
  "project",
] as const;

const metadataValueSchema = z.union([
  z.string().max(200),
  z.number().finite(),
  z.boolean(),
  z.null(),
]);

export const eventMetadataSchema = z
  .record(z.string(), metadataValueSchema)
  .refine((value) => Object.keys(value).length <= 20, {
    message: "Metadata may contain at most 20 keys.",
  })
  .refine(
    (value) =>
      Object.keys(value).every((key) =>
        (ALLOWED_METADATA_KEYS as readonly string[]).includes(key),
      ),
    {
      message: "Metadata contains a key that is not allow-listed.",
    },
  );

const eventNameSchema = z.enum(CANONICAL_EVENT_NAMES);
const environmentSchema = z.enum(ENVIRONMENTS).default("production");

/** Internal canonical event input. Provenance is set by the trusted caller. */
export const canonicalEventInputSchema = z.object({
  eventId: z.string().trim().min(1).max(128),
  eventName: eventNameSchema,
  participantId: z.string().uuid().optional(),
  externalSubjectId: z.string().trim().max(128).optional(),
  projectId: z.string().trim().max(128).optional(),
  ambassadorId: z.string().uuid().optional(),
  campaignId: z.string().uuid().optional(),
  campaignSourceId: z.string().uuid().optional(),
  eventRecordId: z.string().uuid().optional(),
  occurredAt: z.string().datetime(),
  environment: environmentSchema,
  metadata: eventMetadataSchema.default({}),
});

export type CanonicalEventInput = z.infer<typeof canonicalEventInputSchema>;

/** Incoming webhook payload in the documented snake_case format. */
export const webhookEventSchema = z.object({
  event_id: z.string().trim().min(1).max(128),
  event_name: eventNameSchema,
  developer_id: z.string().uuid().optional(),
  external_subject_id: z.string().trim().max(128).optional(),
  project_id: z.string().trim().max(128).optional(),
  ambassador_id: z.string().uuid().optional(),
  campaign_id: z.string().uuid().optional(),
  campaign_source_id: z.string().uuid().optional(),
  event_record_id: z.string().uuid().optional(),
  occurred_at: z.string().datetime(),
  environment: environmentSchema,
  metadata: eventMetadataSchema.default({}),
});

export type WebhookEvent = z.infer<typeof webhookEventSchema>;

export const webhookPayloadSchema = z.union([
  webhookEventSchema,
  z.object({ events: z.array(webhookEventSchema).min(1).max(100) }),
]);

export const WEBHOOK_TIMESTAMP_TOLERANCE_SECONDS = 300;
export const WEBHOOK_FUTURE_TOLERANCE_SECONDS = 60;

/** Converts a validated webhook event into the internal canonical shape. */
export function webhookEventToCanonical(
  event: WebhookEvent,
): CanonicalEventInput {
  return {
    eventId: event.event_id,
    eventName: event.event_name,
    participantId: event.developer_id,
    externalSubjectId: event.external_subject_id,
    projectId: event.project_id,
    ambassadorId: event.ambassador_id,
    campaignId: event.campaign_id,
    campaignSourceId: event.campaign_source_id,
    eventRecordId: event.event_record_id,
    occurredAt: event.occurred_at,
    environment: event.environment,
    metadata: event.metadata,
  };
}

/**
 * Webhook signature: HMAC-SHA256 over `${timestamp}.${rawBody}` using the
 * integration secret. Header value is `sha256=<hex>`.
 */
export function signWebhookPayload(
  secret: string,
  timestamp: string,
  rawBody: string,
): string {
  return `sha256=${hmacSha256Hex(secret, `${timestamp}.${rawBody}`)}`;
}

export function isWebhookTimestampValid(
  timestamp: string,
  nowMs: number = Date.now(),
): boolean {
  if (!/^\d{1,12}$/.test(timestamp)) return false;
  const seconds = Number.parseInt(timestamp, 10);
  const nowSeconds = Math.floor(nowMs / 1000);
  if (seconds > nowSeconds + WEBHOOK_FUTURE_TOLERANCE_SECONDS) return false;
  if (seconds < nowSeconds - WEBHOOK_TIMESTAMP_TOLERANCE_SECONDS) return false;
  return true;
}

export type WebhookVerificationResult =
  | { ok: true }
  | { ok: false; reason: string };

export function verifyWebhookSignature(input: {
  secret: string;
  timestamp: string;
  rawBody: string;
  signature: string;
  nowMs?: number;
}): WebhookVerificationResult {
  if (!isWebhookTimestampValid(input.timestamp, input.nowMs)) {
    return {
      ok: false,
      reason: "Webhook timestamp is missing, malformed or outside the allowed window.",
    };
  }
  const provided = input.signature.startsWith("sha256=")
    ? input.signature.slice("sha256=".length)
    : input.signature;
  const expected = hmacSha256Hex(
    input.secret,
    `${input.timestamp}.${input.rawBody}`,
  );
  if (!timingSafeEqualHex(provided, expected)) {
    return { ok: false, reason: "Webhook signature is invalid." };
  }
  return { ok: true };
}

/** Generates a unique external event id for native or simulated events. */
export function generateEventId(prefix = "evt"): string {
  return `${prefix}_${crypto.randomUUID()}`;
}
