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

test.describe("26-step developer journey", () => {
  let workspace: TestWorkspace | null = null;

  test.afterAll(async () => {
    if (workspace) {
      await cleanupWorkspace(workspace);
    }
    await closeDb();
  });

  test("runs the full journey from signup to report", async ({
    page,
  }) => {
    test.setTimeout(600_000);
    const suffix = uniqueSuffix();
    const email = uniqueEmail("journey");
    const organisationName = `E2E Journey ${suffix}`;

    // 1-2. Sign up and create the organisation.
    workspace = await signUpAndCreateWorkspace(page, {
      name: "Journey Owner",
      email,
      organisationName,
    });
    const organisationId = workspace.organisationId;

    // 3. Create a campaign.
    await page.goto("/app/campaigns");
    await page
      .locator("summary")
      .filter({ hasText: "Create campaign" })
      .click();
    await page.locator("#campaign-name").fill(`E2E Campaign ${suffix}`);
    await page.getByRole("button", { name: "Create campaign" }).click();
    await page.waitForURL(/\/app\/campaigns\/[0-9a-f-]{36}/);
    const campaignId = page.url().split("/").pop() as string;

    // 4-5. Add a campaign source and generate the tracking link.
    await page.locator("#source-label").fill("E2E LinkedIn");
    await page.locator("#source-channel").fill("linkedin");
    await page.getByRole("button", { name: "Add source" }).click();
    const trackingCode = page.locator("code").filter({ hasText: "/r/" }).first();
    await expect(trackingCode).toBeVisible();
    const trackingUrl = (await trackingCode.textContent())?.trim() ?? "";
    expect(trackingUrl).toContain("/r/");
    const sourceSlug = new URL(trackingUrl).pathname.split("/").pop() as string;

    // 6. Open the tracking link and follow the redirect.
    await page.goto(trackingUrl);
    await page.waitForURL((url) => !url.pathname.startsWith("/r/"));

    // 7-8. Register a developer and record consent.
    await page.goto(`/register?campaign=${campaignId}&source=${sourceSlug}`);
    await page.locator("#register-name").fill("E2E Developer");
    await page.locator("#register-email").fill(uniqueEmail("dev"));
    await page.getByRole("checkbox").check();
    const registerResponse = page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/register") &&
        response.request().method() === "POST",
    );
    await page.getByRole("button", { name: "Register" }).click();
    expect((await registerResponse).status()).toBe(201);
    await expect(page.getByText("You are registered.")).toBeVisible({
      timeout: 30_000,
    });

    // 9-12. Simulate account creation, API key, first call and repeated usage.
    await page.goto("/app/simulator");
    await page.locator("#sim-action").selectOption("full_journey");
    await page.locator("#sim-name").fill(`E2E Sim ${suffix}`);
    await page.locator("#sim-campaign").selectOption(campaignId);
    const simulatorResponse = page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/simulator") &&
        response.request().method() === "POST",
    );
    await page.getByRole("button", { name: "Run simulation" }).click();
    const simulatorBody = await (await simulatorResponse).json();
    expect(simulatorBody.accepted).toBeGreaterThan(0);
    const participantId = simulatorBody.participantId as string;

    // 13-14. Connect GitHub demo mode and link a repository.
    await page.goto("/app/integrations/github");
    await page
      .getByRole("button", { name: /GitHub demo mode/i })
      .click();
    await expect(page.getByText(/GitHub demo mode connected/i)).toBeVisible();
    await page.getByRole("button", { name: "Link repository" }).first().click();
    await expect(
      page.getByRole("button", { name: "Unlink" }).first(),
    ).toBeVisible();

    // 15. Submit a project.
    await page.goto("/app/projects");
    await page.getByText("Submit a project", { exact: true }).click();
    await page.locator("#project-participant").selectOption(participantId);
    await page.locator("#project-campaign").selectOption(campaignId);
    await page
      .locator("#project-repository")
      .fill("https://github.com/e2e/demo");
    await page.locator("#project-description").fill("E2E project submission");
    await page.getByRole("button", { name: "Submit project" }).click();
    await page.waitForURL(/\/app\/projects\/[0-9a-f-]{36}/);

    // 16. Review the evidence.
    await page.locator("#project-review-decision").selectOption("approve");
    await page.locator("#project-review-reason").fill("E2E approval");
    await page.getByRole("button", { name: "Record review" }).click();
    await expect(page.getByText("Review recorded.")).toBeVisible();

    // 17. Open the developer journey.
    await page.goto(`/app/developers/${participantId}`);
    await expect(page.getByText("Event timeline")).toBeVisible();
    await page.goto(`/app/journeys?participantId=${participantId}`);
    await expect(page.getByText(/Journey:/).first()).toBeVisible();

    // 18. Open the attribution evidence graph.
    await page.goto("/app/evidence-graph");
    await expect(page.getByText("Attribution Evidence Graph")).toBeVisible();

    // 19. Compare campaign sources.
    await page.goto(`/app/campaigns/${campaignId}`);
    await expect(
      page.getByText("Campaign sources and tracking links"),
    ).toBeVisible();
    await expect(page.getByText("E2E LinkedIn").first()).toBeVisible();

    // 20. View activation and retention.
    await page.goto("/app/analytics");
    await expect(page.getByText("Retention cohorts")).toBeVisible();

    // 21. Test the webhook integration.
    const webhookCreate = await page.request.post("/api/integrations", {
      data: {
        organisationId,
        provider: "webhook",
        name: `E2E Webhook ${suffix}`,
      },
    });
    expect(webhookCreate.status()).toBe(201);
    const webhook = await webhookCreate.json();
    const webhookBody = JSON.stringify({
      event_id: `e2e-webhook-${suffix}`,
      event_name: "api_call_succeeded",
      occurred_at: new Date().toISOString(),
      environment: "demo",
      metadata: { source: "e2e" },
    });
    const timestamp = String(Math.floor(Date.now() / 1000));
    const validWebhook = await page.request.post(
      `/api/integrations/${webhook.id}/events`,
      {
        headers: {
          "content-type": "application/json",
          "x-devrel-timestamp": timestamp,
          "x-devrel-signature": signWebhook(
            webhook.secret,
            timestamp,
            webhookBody,
          ),
        },
        data: webhookBody,
      },
    );
    expect(validWebhook.status()).toBe(202);
    const invalidWebhook = await page.request.post(
      `/api/integrations/${webhook.id}/events`,
      {
        headers: {
          "content-type": "application/json",
          "x-devrel-timestamp": timestamp,
          "x-devrel-signature": "sha256=deadbeef",
        },
        data: webhookBody,
      },
    );
    expect(invalidWebhook.status()).toBe(401);

    // 22. Test the SDK integration.
    const sdkCreate = await page.request.post("/api/integrations", {
      data: { organisationId, provider: "sdk", name: `E2E SDK ${suffix}` },
    });
    expect(sdkCreate.status()).toBe(201);
    const sdk = await sdkCreate.json();
    const sdkTest = await page.request.post(`/api/integrations/${sdk.id}/test`, {
      data: { organisationId, eventName: "api_call_succeeded" },
    });
    expect(sdkTest.status()).toBe(201);

    // 23. Test the custom connector.
    const customCreate = await page.request.post("/api/integrations", {
      data: {
        organisationId,
        provider: "custom",
        name: `E2E Custom ${suffix}`,
      },
    });
    expect(customCreate.status()).toBe(201);
    const custom = await customCreate.json();
    const customBody = JSON.stringify({
      event_id: `e2e-custom-${suffix}`,
      event_name: "api_call_succeeded",
      occurred_at: new Date().toISOString(),
      environment: "demo",
    });
    const customTimestamp = String(Math.floor(Date.now() / 1000));
    const customResponse = await page.request.post(
      `/api/integrations/${custom.id}/custom-events`,
      {
        headers: {
          "content-type": "application/json",
          "x-devrel-timestamp": customTimestamp,
          "x-devrel-signature": signWebhook(
            custom.secret,
            customTimestamp,
            customBody,
          ),
        },
        data: customBody,
      },
    );
    expect(customResponse.status()).toBe(202);

    // 24. Test CSV import.
    const csvText = [
      "event_id,event_name,occurred_at,external_subject_id,environment",
      `e2e-csv-${suffix}-1,api_key_created,${new Date().toISOString()},dev_${suffix},demo`,
    ].join("\n");
    const preview = await page.request.post("/api/imports/preview", {
      data: { organisationId, filename: "e2e.csv", csvText },
    });
    expect(preview.status()).toBe(200);
    const importResponse = await page.request.post("/api/imports", {
      data: { organisationId, filename: "e2e.csv", csvText },
    });
    expect(importResponse.status()).toBe(201);
    const importBody = await importResponse.json();
    expect(importBody.accepted).toBeGreaterThan(0);

    // 25. Generate the weekly report.
    await page.goto("/app/reports");
    await expect(page.getByText("Weekly report").first()).toBeVisible();
    const reportResponse = await page.request.get(
      `/api/reports/weekly?organisationId=${organisationId}`,
    );
    expect(reportResponse.status()).toBe(200);
    const report = await reportResponse.json();
    expect(report.reportType).toBe("weekly_devrel_report");

    // 26. Test the AI analyst (live model or deterministic fallback).
    await page.goto("/app/assistant");
    await page
      .getByPlaceholder("Ask anything...")
      .fill("What does this product do?");
    await page.getByRole("button", { name: "Send" }).click();
    const conversation = page.getByRole("log", {
      name: "Assistant conversation",
    });
    await expect(conversation).toContainText("What does this product do?");
    await expect(conversation.getByText("Assistant").first()).toBeVisible({
      timeout: 30_000,
    });
  });
});
