import { expect, test, type Page } from "@playwright/test";
import {
  cleanupWorkspace,
  closeDb,
  signUpAndCreateWorkspace,
  uniqueEmail,
  uniqueSuffix,
  type TestWorkspace,
} from "./helpers";

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement;
    return doc.scrollWidth - doc.clientWidth;
  });
  expect(overflow).toBeLessThanOrEqual(1);
}

test.describe("mobile viewport", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  const workspaces: TestWorkspace[] = [];

  test.afterAll(async () => {
    for (const workspace of workspaces) {
      await cleanupWorkspace(workspace);
    }
    await closeDb();
  });

  test("landing page fits a phone viewport", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });

  test("sign-in and sign-up forms fit a phone viewport", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
    await expect(page.getByLabel("Email")).toBeVisible();
    await expectNoHorizontalOverflow(page);

    await page.goto("/signup");
    await expect(
      page.getByRole("heading", { name: "Create your workspace" }),
    ).toBeVisible();
    await expect(page.getByLabel("Your name")).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });

  test("workspace pages and mobile navigation fit a phone viewport", async ({
    page,
  }) => {
    test.setTimeout(300_000);
    const suffix = uniqueSuffix();
    const workspace = await signUpAndCreateWorkspace(page, {
      name: "Mobile Owner",
      email: uniqueEmail("mobile"),
      organisationName: `E2E Mobile ${suffix}`,
    });
    workspaces.push(workspace);

    const pages: Array<{ path: string; heading: string }> = [
      { path: "/app", heading: "Overview" },
      { path: "/app/ambassadors", heading: "Ambassadors" },
      { path: "/app/events", heading: "Events" },
      { path: "/app/analytics", heading: "Analytics" },
      { path: "/app/leaderboards", heading: "Leaderboards" },
      { path: "/app/integrations", heading: "Integrations" },
      { path: "/app/settings", heading: "Settings" },
    ];

    for (const entry of pages) {
      await page.goto(entry.path);
      await expect(
        page.getByRole("heading", { level: 1, name: entry.heading }),
      ).toBeVisible({ timeout: 30_000 });
      await expectNoHorizontalOverflow(page);
    }

    await page.goto("/app");
    const openNavigation = page.getByRole("button", { name: "Open navigation" });
    await expect(openNavigation).toBeVisible();
    await openNavigation.click();
    const drawer = page.getByRole("dialog", { name: "Workspace" });
    await expect(drawer).toBeVisible();
    await expect(
      drawer.getByRole("link", { name: "Analytics" }),
    ).toBeVisible();
    await drawer.getByRole("button", { name: "Close navigation" }).first().click();
    await expect(drawer).toBeHidden();
  });
});
