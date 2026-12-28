import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { sql as drizzleSql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { seedDemoWorkspace } from "@/db/demo-seed";
import { createOrganisationForUser } from "@/db/services/organisations";
import { getAuth } from "@/lib/auth";
import { validateAccentColor, validateLogoDataUrl } from "@/lib/branding";
import { logger } from "@/lib/logger";
import { checkRateLimit } from "@/lib/rate-limit";
import { getRequestId } from "@/lib/request-id";
import { TOUR_PENDING_COOKIE } from "@/lib/tour";

export const dynamic = "force-dynamic";

const createOrganisationSchema = z.object({
  name: z.string().trim().min(2).max(100),
  website: z.string().trim().url().optional().or(z.literal("")),
  logoDataUrl: z.string().optional(),
  accentColor: z.string().optional(),
  seedDemoData: z.boolean().optional().default(false),
});

export async function POST(request: Request) {
  const session = await getAuth().api.getSession({
    headers: await headers(),
  });
  if (!session?.user) {
    return NextResponse.json(
      { error: "You must be signed in." },
      { status: 401 },
    );
  }

  const limit = await checkRateLimit(`org-create:${session.user.id}`, 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many organisation creation attempts. Wait a minute and try again." },
      { status: 429 },
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 },
    );
  }

  const parsed = createOrganisationSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Organisation name must be 2 to 100 characters." },
      { status: 400 },
    );
  }

  let logoDataUrl: string | null = null;
  if (parsed.data.logoDataUrl) {
    const logo = validateLogoDataUrl(parsed.data.logoDataUrl);
    if (!logo.ok) {
      return NextResponse.json({ error: logo.error }, { status: 400 });
    }
    logoDataUrl = logo.value;
  }
  let accentColor: string | null = null;
  if (parsed.data.accentColor) {
    const accent = validateAccentColor(parsed.data.accentColor);
    if (!accent.ok) {
      return NextResponse.json({ error: accent.error }, { status: 400 });
    }
    accentColor = accent.value;
  }

  const organisation = await createOrganisationForUser({
    userId: session.user.id,
    name: parsed.data.name,
    website: parsed.data.website ? parsed.data.website : null,
    logoDataUrl,
    accentColor,
  });

  let demoDataSeeded = false;
  if (parsed.data.seedDemoData) {
    try {
      const db = getDb();
      const sql = async (
        strings: TemplateStringsArray,
        ...values: unknown[]
      ) => {
        const result = await db.execute<Record<string, unknown>>(
          drizzleSql(strings, ...values),
        );
        return result.rows;
      };
      await seedDemoWorkspace(sql, {
        id: organisation.id,
        slug: organisation.slug,
        name: parsed.data.name,
      });
      demoDataSeeded = true;
    } catch (error) {
      logger.error("Demo data seeding failed for new organisation", {
        organisationId: organisation.id,
        requestId: getRequestId(request.headers),
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  const response = NextResponse.json(
    { id: organisation.id, slug: organisation.slug, demoDataSeeded },
    { status: 201 },
  );
  // New workspaces show the guided tour once. Existing users never get this
  // cookie, so they never see the tour.
  response.cookies.set(TOUR_PENDING_COOKIE, "1", {
    path: "/",
    maxAge: 60 * 60 * 24,
    sameSite: "lax",
    httpOnly: false,
  });
  return response;
}
