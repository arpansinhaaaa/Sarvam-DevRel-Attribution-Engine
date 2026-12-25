import { describe, expect, it } from "vitest";
import {
  canonicalEventInputSchema,
  eventMetadataSchema,
  isWebhookTimestampValid,
  signWebhookPayload,
  verifyWebhookSignature,
  webhookEventToCanonical,
  webhookPayloadSchema,
} from "../../src/lib/telemetry";

describe("webhook signatures", () => {
  const secret = "test-integration-secret";
  const rawBody = JSON.stringify({ event_id: "evt_1" });
  const nowMs = 1_800_000_000_000;
  const timestamp = String(Math.floor(nowMs / 1000));

  it("accepts a valid signature within the timestamp window", () => {
    const signature = signWebhookPayload(secret, timestamp, rawBody);
    expect(
      verifyWebhookSignature({
        secret,
        timestamp,
        rawBody,
        signature,
        nowMs,
      }),
    ).toEqual({ ok: true });
  });

  it("rejects a tampered body", () => {
    const signature = signWebhookPayload(secret, timestamp, rawBody);
    const result = verifyWebhookSignature({
      secret,
      timestamp,
      rawBody: `${rawBody} `,
      signature,
      nowMs,
    });
    expect(result.ok).toBe(false);
  });

  it("rejects a wrong secret", () => {
    const signature = signWebhookPayload("other-secret", timestamp, rawBody);
    const result = verifyWebhookSignature({
      secret,
      timestamp,
      rawBody,
      signature,
      nowMs,
    });
    expect(result.ok).toBe(false);
  });

  it("rejects stale and future timestamps", () => {
    expect(isWebhookTimestampValid(timestamp, nowMs)).toBe(true);
    expect(
      isWebhookTimestampValid(String(Math.floor(nowMs / 1000) - 301), nowMs),
    ).toBe(false);
    expect(
      isWebhookTimestampValid(String(Math.floor(nowMs / 1000) + 61), nowMs),
    ).toBe(false);
    expect(isWebhookTimestampValid("not-a-timestamp", nowMs)).toBe(false);
  });
});

describe("metadata allow-list", () => {
  it("accepts allow-listed scalar metadata", () => {
    const parsed = eventMetadataSchema.safeParse({
      product: "speech",
      endpoint_category: "generation",
      test: true,
      status: "ok",
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects unknown keys such as secrets or prompts", () => {
    for (const key of ["api_key", "secret", "prompt", "request_body"]) {
      const parsed = eventMetadataSchema.safeParse({ [key]: "value" });
      expect(parsed.success).toBe(false);
    }
  });

  it("rejects oversized metadata objects", () => {
    const metadata: Record<string, string> = {};
    for (let i = 0; i < 21; i += 1) {
      metadata[`key_${i}`] = "value";
    }
    expect(eventMetadataSchema.safeParse(metadata).success).toBe(false);
  });
});

describe("canonical event validation", () => {
  it("validates a canonical event and defaults environment", () => {
    const parsed = canonicalEventInputSchema.safeParse({
      eventId: "evt_123",
      eventName: "first_api_call_succeeded",
      occurredAt: "2026-12-24T10:30:00.000Z",
      metadata: { product: "speech" },
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.environment).toBe("production");
    }
  });

  it("rejects unknown event names", () => {
    const parsed = canonicalEventInputSchema.safeParse({
      eventId: "evt_123",
      eventName: "made_up_event",
      occurredAt: "2026-12-24T10:30:00.000Z",
    });
    expect(parsed.success).toBe(false);
  });

  it("accepts a single webhook event or a batch", () => {
    const event = {
      event_id: "evt_1",
      event_name: "api_key_created",
      occurred_at: "2026-12-24T10:30:00.000Z",
    };
    expect(webhookPayloadSchema.safeParse(event).success).toBe(true);
    expect(
      webhookPayloadSchema.safeParse({ events: [event] }).success,
    ).toBe(true);
  });

  it("maps webhook fields to the canonical shape", () => {
    const canonical = webhookEventToCanonical({
      event_id: "evt_1",
      event_name: "api_key_created",
      developer_id: "11111111-1111-4111-8111-111111111111",
      occurred_at: "2026-12-24T10:30:00.000Z",
      environment: "production",
      metadata: {},
    });
    expect(canonical.eventId).toBe("evt_1");
    expect(canonical.participantId).toBe(
      "11111111-1111-4111-8111-111111111111",
    );
  });
});
