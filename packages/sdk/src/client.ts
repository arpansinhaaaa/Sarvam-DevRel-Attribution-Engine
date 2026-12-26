import { randomUUID } from "node:crypto";
import {
  DevRelHttpError,
  DevRelNetworkError,
  DevRelTimeoutError,
  DevRelValidationError,
} from "./errors.js";
import { signWebhookPayload } from "./signing.js";
import {
  CANONICAL_EVENT_NAMES,
  ENVIRONMENTS,
  type DevRelClientOptions,
  type DevRelEventInput,
  type Environment,
  type EventMetadata,
  type SendResult,
  type WebhookEventPayload,
} from "./types.js";

const DEFAULT_TIMEOUT_MS = 5000;
const DEFAULT_MAX_RETRIES = 2;
const DEFAULT_RETRY_BASE_DELAY_MS = 250;
const MAX_METADATA_KEYS = 20;

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableStatus(status: number): boolean {
  return status === 429 || status >= 500;
}

function assertServerSide(): void {
  if (typeof globalThis !== "undefined" && "window" in globalThis) {
    throw new DevRelValidationError(
      "The DevRel SDK signs requests with an integration secret and must run on a server, never in browser code.",
    );
  }
}

function normalizeOccurredAt(value: Date | string | undefined, now: Date): string {
  if (value === undefined) return now.toISOString();
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new DevRelValidationError("occurredAt must be a valid date.");
  }
  return date.toISOString();
}

function validateMetadata(metadata: EventMetadata | undefined): EventMetadata {
  if (!metadata) return {};
  const keys = Object.keys(metadata);
  if (keys.length > MAX_METADATA_KEYS) {
    throw new DevRelValidationError(
      `metadata may contain at most ${MAX_METADATA_KEYS} keys.`,
    );
  }
  for (const key of keys) {
    const value = metadata[key];
    const ok =
      value === null ||
      typeof value === "string" ||
      typeof value === "boolean" ||
      (typeof value === "number" && Number.isFinite(value));
    if (!ok) {
      throw new DevRelValidationError(
        `metadata.${key} must be a string, number, boolean or null.`,
      );
    }
  }
  return metadata;
}

/**
 * Converts a developer-friendly event into the snake_case webhook payload.
 * The event id is generated once here so retries reuse the same id and the
 * platform can deduplicate them.
 */
export function toWebhookPayload(
  event: DevRelEventInput,
  defaults: { environment: Environment; now: Date },
): WebhookEventPayload {
  if (!(CANONICAL_EVENT_NAMES as readonly string[]).includes(event.eventName)) {
    throw new DevRelValidationError(
      `Unknown event name: ${String(event.eventName)}.`,
    );
  }
  const environment = event.environment ?? defaults.environment;
  if (!(ENVIRONMENTS as readonly string[]).includes(environment)) {
    throw new DevRelValidationError(
      `Unknown environment: ${String(environment)}.`,
    );
  }
  const payload: WebhookEventPayload = {
    event_id: event.eventId?.trim() || randomUUID(),
    event_name: event.eventName,
    occurred_at: normalizeOccurredAt(event.occurredAt, defaults.now),
    environment,
    metadata: validateMetadata(event.metadata),
  };
  if (event.developerId) payload.developer_id = event.developerId;
  if (event.externalSubjectId) {
    payload.external_subject_id = event.externalSubjectId;
  }
  if (event.projectId) payload.project_id = event.projectId;
  if (event.ambassadorId) payload.ambassador_id = event.ambassadorId;
  if (event.campaignId) payload.campaign_id = event.campaignId;
  if (event.campaignSourceId) {
    payload.campaign_source_id = event.campaignSourceId;
  }
  if (event.eventRecordId) payload.event_record_id = event.eventRecordId;
  return payload;
}

/**
 * Server-side client for the DevRel Attribution Engine universal webhook.
 *
 * It signs every request with the integration secret, retries transient
 * failures with exponential backoff, and keeps the same event id across
 * retries so duplicate deliveries are idempotent.
 */
export class DevRelClient {
  private readonly endpoint: string;
  private readonly integrationId: string;
  private readonly secret: string;
  private readonly timeoutMs: number;
  private readonly maxRetries: number;
  private readonly retryBaseDelayMs: number;
  private readonly environment: Environment;
  private readonly fetchImpl: typeof fetch;
  private readonly now: () => Date;
  private readonly sleep: (ms: number) => Promise<void>;

  constructor(options: DevRelClientOptions) {
    assertServerSide();
    if (!options.endpoint?.trim()) {
      throw new DevRelValidationError("endpoint is required.");
    }
    if (!options.integrationId?.trim()) {
      throw new DevRelValidationError("integrationId is required.");
    }
    if (!options.secret?.trim()) {
      throw new DevRelValidationError("secret is required.");
    }
    this.endpoint = options.endpoint.replace(/\/+$/, "");
    this.integrationId = options.integrationId;
    this.secret = options.secret;
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.maxRetries = options.maxRetries ?? DEFAULT_MAX_RETRIES;
    this.retryBaseDelayMs =
      options.retryBaseDelayMs ?? DEFAULT_RETRY_BASE_DELAY_MS;
    this.environment = options.environment ?? "production";
    this.fetchImpl = options.fetch ?? fetch;
    this.now = options.now ?? (() => new Date());
    this.sleep = options.sleep ?? defaultSleep;
  }

  get webhookUrl(): string {
    return `${this.endpoint}/api/integrations/${this.integrationId}/events`;
  }

  async sendEvent(event: DevRelEventInput): Promise<SendResult> {
    return this.sendEvents([event]);
  }

  async sendEvents(events: DevRelEventInput[]): Promise<SendResult> {
    if (events.length === 0) {
      throw new DevRelValidationError("At least one event is required.");
    }
    const now = this.now();
    const payloads = events.map((event) =>
      toWebhookPayload(event, { environment: this.environment, now }),
    );
    const rawBody = JSON.stringify({ events: payloads });
    return this.post(rawBody);
  }

  private async post(rawBody: string): Promise<SendResult> {
    let lastError: unknown;
    for (let attempt = 0; attempt <= this.maxRetries; attempt += 1) {
      try {
        return await this.postOnce(rawBody);
      } catch (error) {
        lastError = error;
        const retryable =
          error instanceof DevRelTimeoutError ||
          error instanceof DevRelNetworkError ||
          (error instanceof DevRelHttpError &&
            isRetryableStatus(error.status));
        if (!retryable || attempt === this.maxRetries) throw error;
        await this.sleep(this.retryDelayMs(attempt, error));
      }
    }
    throw lastError;
  }

  private retryDelayMs(attempt: number, error: unknown): number {
    if (
      error instanceof DevRelHttpError &&
      error.retryAfterMs !== null &&
      error.retryAfterMs >= 0
    ) {
      return error.retryAfterMs;
    }
    return this.retryBaseDelayMs * 2 ** attempt;
  }

  private async postOnce(rawBody: string): Promise<SendResult> {
    const timestamp = String(Math.floor(this.now().getTime() / 1000));
    const signature = signWebhookPayload(this.secret, timestamp, rawBody);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    let response: Response;
    try {
      response = await this.fetchImpl(this.webhookUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-devrel-timestamp": timestamp,
          "x-devrel-signature": signature,
        },
        body: rawBody,
        signal: controller.signal,
      });
    } catch (error) {
      if (controller.signal.aborted) {
        throw new DevRelTimeoutError(this.timeoutMs);
      }
      throw new DevRelNetworkError(
        error instanceof Error ? error.message : "Network request failed.",
      );
    } finally {
      clearTimeout(timer);
    }

    const text = await response.text().catch(() => "");
    let parsed: unknown = null;
    try {
      parsed = text ? JSON.parse(text) : null;
    } catch {
      parsed = text;
    }

    if (!response.ok) {
      const retryAfterHeader = response.headers.get("retry-after");
      const retryAfterSeconds = retryAfterHeader
        ? Number(retryAfterHeader)
        : Number.NaN;
      const retryAfterMs = Number.isFinite(retryAfterSeconds)
        ? retryAfterSeconds * 1000
        : null;
      throw new DevRelHttpError(response.status, parsed, retryAfterMs);
    }

    const result = parsed as Partial<SendResult> | null;
    return {
      accepted: typeof result?.accepted === "number" ? result.accepted : 0,
      duplicates:
        typeof result?.duplicates === "number" ? result.duplicates : 0,
      rejected: Array.isArray(result?.rejected) ? result.rejected : [],
    };
  }
}
