import { createHmac } from "node:crypto";
import { expect, type Page } from "@playwright/test";
import postgres from "postgres";

let sqlClient: ReturnType<typeof postgres> | null = null;

export function db(): ReturnType<typeof postgres> {
  if (!sqlClient) {
    const url = process.env.DATABASE_URL;
    if (!url) {
      throw new Error(
        "DATABASE_URL is required for E2E tests. Set E2E_DATABASE_URL or configure .env.local.",
      );
    }
    sqlClient = postgres(url, { max: 1, prepare: false });
  }
  return sqlClient;
}

export async function closeDb(): Promise<void> {
  if (sqlClient) {
    await sqlClient.end({ timeout: 5 });
    sqlClient = null;
  }
}

export const E2E_PASSWORD = "E2ePassword123!";

export function uniqueSuffix(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function uniqueEmail(prefix = "e2e"): string {
  return `${prefix}-${uniqueSuffix()}@e2e.example`;
}

export type TestWorkspace = {
  email: string;
  organisationId: string;
};

export async function cleanupWorkspace(
  workspace: TestWorkspace,
): Promise<void> {
  const sql = db();
  await sql`DELETE FROM attribution_records WHERE organisation_id = ${workspace.organisationId}`;
  await sql`DELETE FROM organisations WHERE id = ${workspace.organisationId}`;
  await sql`DELETE FROM users WHERE email = ${workspace.email}`;
}

export async function signUpAndCreateWorkspace(
  page: Page,
  input: { name: string; email: string; organisationName: string },
): Promise<TestWorkspace> {
  await page.goto("/signup");
  await page.getByLabel("Your name").fill(input.name);
  await page.getByLabel("Email").fill(input.email);
  await page.getByLabel("Password").fill(E2E_PASSWORD);
  await page.getByLabel("Organisation name").fill(input.organisationName);
  await page.getByRole("button", { name: "Create workspace" }).click();
  await page.waitForURL("**/app", { timeout: 60_000 });
  // New workspaces show the guided tour once. Wait for it to render and
  // dismiss it so later steps are not blocked by the dialog. The overview
  // page can take a few seconds to load, so allow a generous timeout.
  const skipTour = page.getByRole("button", { name: "Skip tour" });
  try {
    await skipTour.waitFor({ state: "visible", timeout: 20_000 });
    await skipTour.click();
    await skipTour.waitFor({ state: "hidden", timeout: 5_000 });
  } catch {
    // Tour not shown (for example, an existing user or already dismissed).
  }
  const organisationId = await getOrganisationId(input.email);
  return { email: input.email, organisationId };
}

export async function signIn(
  page: Page,
  input: { email: string; password?: string },
): Promise<void> {
  await page.goto("/login");
  await page.getByLabel("Email").fill(input.email);
  await page.getByLabel("Password").fill(input.password ?? E2E_PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL("**/app", { timeout: 60_000 });
}

export async function getOrganisationId(email: string): Promise<string> {
  const rows = await db()`
    SELECT om.organisation_id AS id
    FROM organisation_members om
    JOIN users u ON u.id = om.user_id
    WHERE u.email = ${email}
    LIMIT 1
  `;
  if (!rows[0]) {
    throw new Error(`No organisation found for ${email}`);
  }
  return rows[0].id as string;
}

export function signWebhook(
  secret: string,
  timestamp: string,
  rawBody: string,
): string {
  const digest = createHmac("sha256", secret)
    .update(`${timestamp}.${rawBody}`)
    .digest("hex");
  return `sha256=${digest}`;
}

export async function expectToastOrText(
  page: Page,
  text: string | RegExp,
): Promise<void> {
  await expect(page.getByText(text).first()).toBeVisible({ timeout: 15_000 });
}
