import { describe, expect, it, vi } from "vitest";
import {
  DevRelClient,
  DevRelHttpError,
  DevRelNetworkError,
  DevRelTimeoutError,
  DevRelValidationError,
  signWebhookPayload,
  toWebhookPayload,
  verifyWebhookSignature,
} from "../src/index.js";
import { signWebhookPayload as platformSign } from "../../../src/lib/telemetry";

const SECRET = "test-secret";
const INTEGRATION_ID = "00000000-0000-0000-0000-000000000010";
const NOW = new Date("2026-12-27T10:00:00.000Z");

function jsonResponse(
  body: unknown,
  status = 202,
  headers: Record<string, string> = {},
) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

function clientOptions(overrides: Record<string, unknown> = {}) {
  return {
    endpoint: "https://app.example.com",
    integrationId: INTEGRATION_ID,
    secret: SECRET,
    now: () => NOW,
    sleep: vi.fn(async () => {}),
    ...overrides,
  };
}

describe("SDK signing", () => {
  it("matches the platform webhook signature", () => {
    const rawBody = JSON.stringify({ events: [] });
    const timestamp = "1798267568";
    expect(signWebhookPayload(SECRET, timestamp, rawBody)).toBe(
      platformSign(SECRET, timestamp, rawBody),
    );
  });

  it("verifies a valid signature with or without the sha256 prefix", () => {
    const rawBody = "{}";
    const timestamp = "1798267568";
    const signature = signWebhookPayload(SECRET, timestamp, rawBody);
    expect(
      verifyWebhookSignature({ secret: SECRET, timestamp, rawBody, signature }),
    ).toBe(true);
    expect(
      verifyWebhookSignature({
        secret: SECRET,
        timestamp,
        rawBody,
        signature: signature.replace("sha256=", ""),
      }),
    ).toBe(true);
  });

  it("rejects a bad signature", () => {
    expect(
      verifyWebhookSignature({
        secret: SECRET,
        timestamp: "1798267568",
        rawBody: "{}",
        signature: "sha256=deadbeef",
      }),
    ).toBe(false);
  });
});

describe("toWebhookPayload", () => {
  it("maps camelCase fields to snake_case and applies defaults", () => {
    const payload = toWebhookPayload(
      {
        eventName: "developer_account_created",
        developerId: "dev-1",
        externalSubjectId: "subject-1",
        projectId: "proj-1",
        ambassadorId: "amb-1",
        campaignId: "camp-1",
        campaignSourceId: "source-1",
        eventRecordId: "event-1",
        metadata: { product: "sarvam-105b" },
      },
      { environment: "demo", now: NOW },
    );
    expect(payload).toMatchObject({
      event_name: "developer_account_created",
      developer_id: "dev-1",
      external_subject_id: "subject-1",
      project_id: "proj-1",
      ambassador_id: "amb-1",
      campaign_id: "camp-1",
      campaign_source_id: "source-1",
      event_record_id: "event-1",
      environment: "demo",
      occurred_at: NOW.toISOString(),
      metadata: { product: "sarvam-105b" },
    });
    expect(payload.event_id).toBeTruthy();
  });

  it("uses an explicit eventId and date", () => {
    const payload = toWebhookPayload(
      {
        eventId: "evt-123",
        eventName: "api_key_created",
        occurredAt: "2026-12-01T00:00:00.000Z",
      },
      { environment: "production", now: NOW },
    );
    expect(payload.event_id).toBe("evt-123");
    expect(payload.occurred_at).toBe("2026-12-01T00:00:00.000Z");
  });

  it("rejects an unknown event name", () => {
    expect(() =>
      toWebhookPayload(
        { eventName: "not_a_real_event" as never },
        { environment: "production", now: NOW },
      ),
    ).toThrow(DevRelValidationError);
  });

  it("rejects an invalid date", () => {
    expect(() =>
      toWebhookPayload(
        { eventName: "api_key_created", occurredAt: "not-a-date" },
        { environment: "production", now: NOW },
      ),
    ).toThrow(DevRelValidationError);
  });

  it("rejects too many metadata keys", () => {
    const metadata: Record<string, string> = {};
    for (let i = 0; i < 21; i += 1) metadata[`k${i}`] = "v";
    expect(() =>
      toWebhookPayload(
        { eventName: "api_key_created", metadata },
        { environment: "production", now: NOW },
      ),
    ).toThrow(DevRelValidationError);
  });

  it("rejects non-scalar metadata values", () => {
    expect(() =>
      toWebhookPayload(
        {
          eventName: "api_key_created",
          metadata: { nested: { a: 1 } as never },
        },
        { environment: "production", now: NOW },
      ),
    ).toThrow(DevRelValidationError);
  });
});

describe("DevRelClient", () => {
  it("validates constructor options", () => {
    expect(
      () =>
        new DevRelClient({
          endpoint: "",
          integrationId: INTEGRATION_ID,
          secret: SECRET,
        }),
    ).toThrow(DevRelValidationError);
    expect(
      () =>
        new DevRelClient({
          endpoint: "https://app.example.com",
          integrationId: "",
          secret: SECRET,
        }),
    ).toThrow(DevRelValidationError);
    expect(
      () =>
        new DevRelClient({
          endpoint: "https://app.example.com",
          integrationId: INTEGRATION_ID,
          secret: "",
        }),
    ).toThrow(DevRelValidationError);
  });

  it("refuses to run in a browser", () => {
    const globalWithWindow = globalThis as Record<string, unknown>;
    globalWithWindow.window = {};
    try {
      expect(
        () =>
          new DevRelClient({
            endpoint: "https://app.example.com",
            integrationId: INTEGRATION_ID,
            secret: SECRET,
          }),
      ).toThrow(DevRelValidationError);
    } finally {
      delete globalWithWindow.window;
    }
  });

  it("trims trailing slashes from the endpoint", () => {
    const client = new DevRelClient(
      clientOptions({ endpoint: "https://app.example.com///" }),
    );
    expect(client.webhookUrl).toBe(
      `https://app.example.com/api/integrations/${INTEGRATION_ID}/events`,
    );
  });

  it("signs and sends an event", async () => {
    const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
      const body = String(init.body);
      const headers = init.headers as Record<string, string>;
      expect(headers["x-devrel-signature"]).toBe(
        signWebhookPayload(SECRET, headers["x-devrel-timestamp"], body),
      );
      return jsonResponse({ accepted: 1, duplicates: 0, rejected: [] });
    });
    const client = new DevRelClient(
      clientOptions({ fetch: fetchMock as unknown as typeof fetch }),
    );
    const result = await client.sendEvent({
      eventName: "developer_account_created",
      developerId: "dev-1",
    });
    expect(result).toEqual({ accepted: 1, duplicates: 0, rejected: [] });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("sends a batch as { events: [...] }", async () => {
    const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
      const parsed = JSON.parse(String(init.body));
      expect(parsed.events).toHaveLength(2);
      return jsonResponse({ accepted: 2, duplicates: 0, rejected: [] });
    });
    const client = new DevRelClient(
      clientOptions({ fetch: fetchMock as unknown as typeof fetch }),
    );
    const result = await client.sendEvents([
      { eventName: "api_key_created" },
      { eventName: "first_api_call_succeeded" },
    ]);
    expect(result.accepted).toBe(2);
  });

  it("rejects an empty batch", async () => {
    const client = new DevRelClient(
      clientOptions({ fetch: vi.fn() as unknown as typeof fetch }),
    );
    await expect(client.sendEvents([])).rejects.toBeInstanceOf(
      DevRelValidationError,
    );
  });

  it("retries 5xx responses and reuses the same event id", async () => {
    const bodies: string[] = [];
    const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
      bodies.push(String(init.body));
      if (bodies.length === 1) {
        return jsonResponse({ error: "boom" }, 500);
      }
      return jsonResponse({ accepted: 1, duplicates: 0, rejected: [] });
    });
    const sleep = vi.fn(async () => {});
    const client = new DevRelClient(
      clientOptions({
        fetch: fetchMock as unknown as typeof fetch,
        sleep,
        maxRetries: 2,
      }),
    );
    const result = await client.sendEvent({ eventName: "api_key_created" });
    expect(result.accepted).toBe(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(bodies[0]).toBe(bodies[1]);
    expect(sleep).toHaveBeenCalledWith(250);
  });

  it("respects Retry-After on 429", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({ error: "slow down" }, 429, { "retry-after": "2" }),
      )
      .mockResolvedValueOnce(
        jsonResponse({ accepted: 1, duplicates: 0, rejected: [] }),
      );
    const sleep = vi.fn(async () => {});
    const client = new DevRelClient(
      clientOptions({
        fetch: fetchMock as unknown as typeof fetch,
        sleep,
      }),
    );
    await client.sendEvent({ eventName: "api_key_created" });
    expect(sleep).toHaveBeenCalledWith(2000);
  });

  it("does not retry a 400 response", async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ error: "bad" }, 400));
    const sleep = vi.fn(async () => {});
    const client = new DevRelClient(
      clientOptions({
        fetch: fetchMock as unknown as typeof fetch,
        sleep,
        maxRetries: 2,
      }),
    );
    await expect(
      client.sendEvent({ eventName: "api_key_created" }),
    ).rejects.toBeInstanceOf(DevRelHttpError);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(sleep).not.toHaveBeenCalled();
  });

  it("throws DevRelTimeoutError when the request times out", async () => {
    const fetchMock = vi.fn(
      (_url: string, init: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init.signal?.addEventListener("abort", () =>
            reject(new Error("aborted")),
          );
        }),
    );
    const client = new DevRelClient(
      clientOptions({
        fetch: fetchMock as unknown as typeof fetch,
        timeoutMs: 5,
        maxRetries: 0,
      }),
    );
    await expect(
      client.sendEvent({ eventName: "api_key_created" }),
    ).rejects.toBeInstanceOf(DevRelTimeoutError);
  });

  it("throws DevRelNetworkError on a network failure", async () => {
    const fetchMock = vi.fn(async () => {
      throw new Error("connection refused");
    });
    const client = new DevRelClient(
      clientOptions({
        fetch: fetchMock as unknown as typeof fetch,
        maxRetries: 0,
      }),
    );
    await expect(
      client.sendEvent({ eventName: "api_key_created" }),
    ).rejects.toBeInstanceOf(DevRelNetworkError);
  });
});
