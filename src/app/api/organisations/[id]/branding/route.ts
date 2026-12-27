import { NextResponse } from "next/server";
import { z } from "zod";
import { updateOrganisationBranding } from "@/db/services/organisations";
import { validateAccentColor, validateLogoDataUrl } from "@/lib/branding";
import { enforceRateLimit } from "@/lib/rate-limit-http";
import { canManageProgramme } from "@/lib/rbac";
import { getCurrentUser, getOrganisationAccess } from "@/lib/server/session";
import { isUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

const brandingSchema = z.object({
  logoDataUrl: z.string().nullable().optional(),
  accentColor: z.string().nullable().optional(),
});

/** Updates the organisation logo and accent colour. */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!isUuid(id)) {
    return NextResponse.json(
      { error: "Invalid organisation id." },
      { status: 400 },
    );
  }
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "You must be signed in." },
      { status: 401 },
    );
  }
  const limited = await enforceRateLimit(
    `organisation-branding:${user.id}`,
    20,
    60_000,
    "Too many branding updates. Try again shortly.",
  );
  if (limited) return limited;

  const access = await getOrganisationAccess(user.id, id);
  if (!access || !canManageProgramme(access.role)) {
    return NextResponse.json(
      { error: "Your role cannot change organisation branding." },
      { status: 403 },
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
  const parsed = brandingSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid branding request." },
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

  await updateOrganisationBranding({
    organisationId: id,
    actorUserId: user.id,
    logoDataUrl,
    accentColor,
  });
  return NextResponse.json({ ok: true, logoDataUrl, accentColor });
}
