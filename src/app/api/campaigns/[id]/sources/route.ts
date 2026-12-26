import { NextResponse } from "next/server";
import { z } from "zod";
import {
  CampaignNotFoundError,
  CampaignValidationError,
  createCampaignSource,
  listCampaignSources,
} from "@/db/services/campaigns";
import { buildTrackingUrl } from "@/lib/campaigns";
import { getServerEnv } from "@/lib/env";
import { canManageProgramme, canViewAnalytics } from "@/lib/rbac";
import {
  getCurrentUser,
  getOrganisationAccess,
} from "@/lib/server/session";
import { isUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

const createSourceSchema = z.object({
  organisationId: z.string().uuid(),
  label: z.string().trim().min(2).max(100),
  channel: z.string().trim().max(60).optional(),
  destinationPath: z.string().trim().max(500).optional(),
});

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "Invalid campaign id." }, { status: 400 });
  }
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "You must be signed in." },
      { status: 401 },
    );
  }
  const url = new URL(request.url);
  const organisationId = url.searchParams.get("organisationId");
  if (!organisationId || !z.string().uuid().safeParse(organisationId).success) {
    return NextResponse.json(
      { error: "A valid organisationId is required." },
      { status: 400 },
    );
  }
  const access = await getOrganisationAccess(user.id, organisationId);
  if (!access || access.role === "ambassador" || !canViewAnalytics(access.role)) {
    return NextResponse.json(
      { error: "You do not have access to this organisation." },
      { status: 403 },
    );
  }
  const sources = await listCampaignSources({
    organisationId,
    campaignId: id,
  });
  return NextResponse.json({ sources });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "Invalid campaign id." }, { status: 400 });
  }
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "You must be signed in." },
      { status: 401 },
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
  const parsed = createSourceSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid campaign source details." },
      { status: 400 },
    );
  }
  const access = await getOrganisationAccess(
    user.id,
    parsed.data.organisationId,
  );
  if (!access || access.role === "ambassador" || !canManageProgramme(access.role)) {
    return NextResponse.json(
      { error: "Your role cannot add campaign sources." },
      { status: 403 },
    );
  }
  try {
    const result = await createCampaignSource({
      organisationId: parsed.data.organisationId,
      campaignId: id,
      actorUserId: user.id,
      label: parsed.data.label,
      channel: parsed.data.channel ?? null,
      destinationPath: parsed.data.destinationPath ?? null,
    });
    return NextResponse.json(
      {
        ...result,
        trackingUrl: buildTrackingUrl(getServerEnv().APP_URL, result.sourceSlug),
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof CampaignNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof CampaignValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error;
  }
}
