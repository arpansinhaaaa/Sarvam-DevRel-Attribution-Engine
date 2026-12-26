import { expect, test } from "@playwright/test";
import {
  cleanupWorkspace,
  closeDb,
  signIn,
  signUpAndCreateWorkspace,
  uniqueEmail,
  uniqueSuffix,
  type TestWorkspace,
} from "./helpers";

test.describe("authentication", () => {
  const workspaces: TestWorkspace[] = [];

  test.afterAll(async () => {
    for (const workspace of workspaces) {
      await cleanupWorkspace(workspace);
    }
    await closeDb();
  });

  test("signs up, creates a workspace and signs out", async ({ page }) => {
    const suffix = uniqueSuffix();
    const organisationName = `E2E Auth ${suffix}`;
    const workspace = await signUpAndCreateWorkspace(page, {
      name: "E2E Owner",
      email: uniqueEmail("auth"),
      organisationName,
    });
    workspaces.push(workspace);
    await expect(page.getByText(organisationName).first()).toBeVisible();
    await page.getByRole("button", { name: "Sign out" }).click();
    await page.waitForURL("**/login");
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  });

  test("signs in with an existing account", async ({ page }) => {
    const suffix = uniqueSuffix();
    const email = uniqueEmail("signin");
    const organisationName = `E2E Signin ${suffix}`;
    const workspace = await signUpAndCreateWorkspace(page, {
      name: "E2E Signin",
      email,
      organisationName,
    });
    workspaces.push(workspace);
    await page.getByRole("button", { name: "Sign out" }).click();
    await page.waitForURL("**/login");
    await signIn(page, { email });
    await expect(page.getByText(organisationName).first()).toBeVisible();
  });

  test("rejects an invalid password", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(uniqueEmail("bad"));
    await page.getByLabel("Password").fill("wrong-password-123");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test("redirects a signed-out visitor from /app to /login", async ({ page }) => {
    await page.goto("/app");
    await page.waitForURL("**/login");
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  });
});
