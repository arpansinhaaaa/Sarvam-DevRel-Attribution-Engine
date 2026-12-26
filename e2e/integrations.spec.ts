import { expect, test } from "@playwright/test";
import {
  cleanupWorkspace,
  closeDb,
  signUpAndCreateWorkspace,
  signWebhook,
  uniqueEmail,
  uniqueSuffix,
  type TestWorkspace,
} from "./helpers";

test.describe("integrations, webhooks and imports", () => {
  let organisationId: string;
  let suffix: string;
  let workspace: TestWorkspace | null = null;

  test.beforeEach(async ({ page }) => {
    suffix = uniqueSuffix();
    const email = uniqueEmail("integrations");
    workspace = await signUpAndCreateWorkspace(page, {
      name: "Integration Owner",
      email,
      organisationName: `E2E Integrations ${suffix}`,
    });
    organisationId = workspace.organisationId;
  });

  test.afterEach(async () => {
    if (workspace) {
      await cleanupWorkspace(workspace);
      workspace = null;
    }
  });

  test.afterAll(async () => {
    await closeDb();
  });

  test("accepts a signed webhook and rejects bad signatures and stale timestamps", async ({
    page,
  }) => {
    const create = await page.request.post("/api/integrations", {
      data: {
        organisationId,
        provider: "webhook",
        name: `Webhook ${suffix}`,
      },
    });
    expect(create.status()).toBe(201);
    const integration = await create.json();

    const body = JSON.stringify({
      event_id: `webhook-${suffix}`,
      event_name: "api_call_succeeded",
      occurred_at: new Date().toISOString(),
      environment: "demo",
      metadata: { source: "e2e" },
    });
    const timestamp = String(Math.floor(Date.now() / 1000));

    const valid = await page.request.post(
      `/api/integrations/${integration.id}/events`,
      {
        headers: {
          "content-type": "application/json",
          "x-devrel-timestamp": timestamp,
          "x-devrel-signature": signWebhook(
            integration.secret,
            timestamp,
            body,
          ),
        },
        data: body,
      },
    );
    expect(valid.status()).toBe(202);

    const invalid = await page.request.post(
      `/api/integrations/${integration.id}/events`,
      {
        headers: {
          "content-type": "application/json",
          "x-devrel-timestamp": timestamp,
          "x-devrel-signature": "sha256=deadbeef",
        },
        data: body,
      },
    );
    expect(invalid.status()).toBe(401);

    const staleTimestamp = String(Math.floor(Date.now() / 1000) - 3_600);
    const stale = await page.request.post(
      `/api/integrations/${integration.id}/events`,
      {
        headers: {
          "content-type": "application/json",
          "x-devrel-timestamp": staleTimestamp,
          "x-devrel-signature": signWebhook(
            integration.secret,
            staleTimestamp,
            body,
          ),
        },
        data: body,
      },
    );
    expect(stale.status()).toBe(401);
  });

  test("maps a signed custom connector event and rejects an unmapped event", async ({
    page,
  }) => {
    const create = await page.request.post("/api/integrations", {
      data: {
        organisationId,
        provider: "custom",
        name: `Custom ${suffix}`,
      },
    });
    expect(create.status()).toBe(201);
    const integration = await create.json();

    const body = JSON.stringify({
      event_id: `custom-${suffix}`,
      event_name: "api_call_succeeded",
      occurred_at: new Date().toISOString(),
      environment: "demo",
    });
    const timestamp = String(Math.floor(Date.now() / 1000));
    const accepted = await page.request.post(
      `/api/integrations/${integration.id}/custom-events`,
      {
        headers: {
          "content-type": "application/json",
          "x-devrel-timestamp": timestamp,
          "x-devrel-signature": signWebhook(
            integration.secret,
            timestamp,
            body,
          ),
        },
        data: body,
      },
    );
    expect(accepted.status()).toBe(202);
    const acceptedBody = await accepted.json();
    expect(acceptedBody.accepted).toBe(1);

    const unmappedBody = JSON.stringify({
      event_id: `custom-unmapped-${suffix}`,
      event_name: "not_a_mapped_event",
      occurred_at: new Date().toISOString(),
    });
    const unmapped = await page.request.post(
      `/api/integrations/${integration.id}/custom-events`,
      {
        headers: {
          "content-type": "application/json",
          "x-devrel-timestamp": timestamp,
          "x-devrel-signature": signWebhook(
            integration.secret,
            timestamp,
            unmappedBody,
          ),
        },
        data: unmappedBody,
      },
    );
    expect(unmapped.status()).toBe(400);
  });

  test("previews and imports CSV events with duplicate detection", async ({
    page,
  }) => {
    const csvText = [
      "event_id,event_name,occurred_at,external_subject_id,environment",
      `csv-${suffix}-1,api_key_created,${new Date().toISOString()},dev_${suffix},demo`,
      `csv-${suffix}-2,first_api_call_succeeded,${new Date().toISOString()},dev_${suffix},demo`,
    ].join("\n");

    const preview = await page.request.post("/api/imports/preview", {
      data: { organisationId, filename: "e2e.csv", csvText },
    });
    expect(preview.status()).toBe(200);
    const previewBody = await preview.json();
    expect(previewBody.validCount).toBe(2);

    const first = await page.request.post("/api/imports", {
      data: { organisationId, filename: "e2e.csv", csvText },
    });
    expect(first.status()).toBe(201);
    const firstBody = await first.json();
    expect(firstBody.accepted).toBe(2);

    const second = await page.request.post("/api/imports", {
      data: { organisationId, filename: "e2e.csv", csvText },
    });
    expect(second.status()).toBe(201);
    const secondBody = await second.json();
    expect(secondBody.duplicates).toBe(2);
  });

  test("sends a test event through an SDK integration", async ({ page }) => {
    const create = await page.request.post("/api/integrations", {
      data: { organisationId, provider: "sdk", name: `SDK ${suffix}` },
    });
    expect(create.status()).toBe(201);
    const integration = await create.json();
    const testEvent = await page.request.post(
      `/api/integrations/${integration.id}/test`,
      {
        data: { organisationId, eventName: "api_call_succeeded" },
      },
    );
    expect(testEvent.status()).toBe(201);
    const body = await testEvent.json();
    expect(body.created).toBe(true);
  });
});
