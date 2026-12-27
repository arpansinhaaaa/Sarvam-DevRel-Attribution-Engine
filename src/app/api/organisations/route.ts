import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createOrganisationForUser } from "@/db/services/organisations";
import { getAuth } from "@/lib/auth";
import { validateAccentColor, validateLogoDataUrl } from "@/lib/branding";
import { checkRateLimit } from "@/lib/rate-limit";
import { TOUR_PENDING_COOKIE } from "@/lib/tour";

export const dynamic = "force-dynamic";

const createOrganisationSchema = z.object({
  name: z.string().trim().min(2).max(100),
  website: z.string().trim().url().optional().or(z.literal("")),
  logoDataUrl: z.string().optional(),
  accentColor: z.string().optional(),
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

  const response = NextResponse.json(
    { id: organisation.id, slug: organisation.slug },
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
