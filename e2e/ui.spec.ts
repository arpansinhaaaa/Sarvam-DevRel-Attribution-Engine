import { expect, test } from "@playwright/test";
import {
  cleanupWorkspace,
  closeDb,
  db,
  signUpAndCreateWorkspace,
  uniqueEmail,
  uniqueSuffix,
  type TestWorkspace,
} from "./helpers";

test.describe("critical UI flows and platform endpoints", () => {
  const workspaces: TestWorkspace[] = [];

  test.afterAll(async () => {
    for (const workspace of workspaces) {
      await cleanupWorkspace(workspace);
    }
    await closeDb();
  });

  test("landing page renders the product story and calls to action", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("link", { name: /sign in/i }).first()).toBeVisible();
    await expect(
      page.getByRole("link", { name: /get started|create/i }).first(),
    ).toBeVisible();
  });

  test("health endpoint reports database connectivity", async ({ request }) => {
    // The health check flags stale cron runs. Clear any leftover test rows so
    // this test asserts the healthy state on a fresh database.
    await db()`DELETE FROM cron_runs`;
    const response = await request.get("/api/health");
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.status).toBe("ok");
    expect(body.version).toBeTruthy();
    expect(typeof body.uptimeSeconds).toBe("number");
    expect(body.checks.database.ok).toBe(true);
  });

  test("cron routes reject unauthenticated requests", async ({ request }) => {
    const daily = await request.get("/api/cron/daily");
    expect([401, 503]).toContain(daily.status());
    const weekly = await request.get("/api/cron/weekly-reports");
    expect([401, 503]).toContain(weekly.status());
  });

  test("client error endpoint validates and accepts reports", async ({
    request,
  }) => {
    const invalid = await request.post("/api/errors", {
      data: { message: "" },
    });
    expect(invalid.status()).toBe(400);

    const valid = await request.post("/api/errors", {
      data: {
        message: "E2E client error",
        name: "E2E",
        path: "/app",
        source: "error-boundary",
      },
    });
    expect(valid.status()).toBe(204);
  });

  test("signed-in workspace pages load without errors", async ({ page }) => {
    test.setTimeout(300_000);
    const suffix = uniqueSuffix();
    const workspace = await signUpAndCreateWorkspace(page, {
      name: "UI Owner",
      email: uniqueEmail("ui"),
      organisationName: `E2E UI ${suffix}`,
    });
    workspaces.push(workspace);

    const pages: Array<{ path: string; heading: string }> = [
      { path: "/app", heading: "Overview" },
      { path: "/app/ambassadors", heading: "Ambassadors" },
      { path: "/app/events", heading: "Events" },
      { path: "/app/projects", heading: "Projects" },
      { path: "/app/campaigns", heading: "Campaigns" },
      { path: "/app/analytics", heading: "Analytics" },
      { path: "/app/leaderboards", heading: "Leaderboards" },
      { path: "/app/geography", heading: "India geography" },
      { path: "/app/integrations", heading: "Integrations" },
      { path: "/app/import", heading: "CSV import" },
      { path: "/app/reports", heading: "Weekly report" },
      { path: "/app/settings", heading: "Settings" },
      { path: "/app/settings/audit", heading: "Audit log" },
      { path: "/app/assistant", heading: "DevRel Assistant" },
    ];

    for (const entry of pages) {
      await page.goto(entry.path);
      await expect(
        page.getByRole("heading", { level: 1, name: entry.heading }),
      ).toBeVisible({ timeout: 30_000 });
    }
  });
});
