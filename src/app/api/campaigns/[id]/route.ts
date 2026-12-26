import { NextResponse } from "next/server";
import { z } from "zod";
import {
  CampaignNotFoundError,
  CampaignValidationError,
  getCampaignDetail,
  updateCampaign,
} from "@/db/services/campaigns";
import { CAMPAIGN_STATUSES } from "@/lib/campaigns";
import { canManageProgramme, canViewAnalytics } from "@/lib/rbac";
import {
  getCurrentUser,
  getOrganisationAccess,
} from "@/lib/server/session";
import { isUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  organisationId: z.string().uuid(),
  name: z.string().trim().min(2).max(150).optional(),
  campaignType: z.string().trim().min(1).max(60).optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  objective: z.string().trim().max(2000).nullable().optional(),
  status: z.enum(CAMPAIGN_STATUSES).optional(),
  startsAt: z.string().datetime().nullable().optional(),
  endsAt: z.string().datetime().nullable().optional(),
  targetGeography: z.string().trim().max(200).nullable().optional(),
  budgetAmount: z
    .string()
    .trim()
    .regex(/^\d+(\.\d{1,2})?$/)
    .nullable()
    .optional(),
  budgetCurrency: z.string().trim().length(3).optional(),
  conversionWindowDays: z.number().int().min(1).max(365).optional(),
  activationDefinitionId: z.string().uuid().nullable().optional(),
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
  try {
    const campaign = await getCampaignDetail({
      organisationId,
      campaignId: id,
    });
    return NextResponse.json({ campaign });
  } catch (error) {
    if (error instanceof CampaignNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    throw error;
  }
}

export async function PATCH(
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
  const parsed = patchSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid campaign update." },
      { status: 400 },
    );
  }
  const access = await getOrganisationAccess(
    user.id,
    parsed.data.organisationId,
  );
  if (!access || access.role === "ambassador" || !canManageProgramme(access.role)) {
    return NextResponse.json(
      { error: "Your role cannot edit campaigns." },
      { status: 403 },
    );
  }
  try {
    await updateCampaign({
      organisationId: parsed.data.organisationId,
      campaignId: id,
      actorUserId: user.id,
      name: parsed.data.name,
      campaignType: parsed.data.campaignType,
      description: parsed.data.description,
      objective: parsed.data.objective,
      status: parsed.data.status,
      startsAt:
        parsed.data.startsAt === undefined
          ? undefined
          : parsed.data.startsAt
            ? new Date(parsed.data.startsAt)
            : null,
      endsAt:
        parsed.data.endsAt === undefined
          ? undefined
          : parsed.data.endsAt
            ? new Date(parsed.data.endsAt)
            : null,
      targetGeography: parsed.data.targetGeography,
      budgetAmount: parsed.data.budgetAmount,
      budgetCurrency: parsed.data.budgetCurrency,
      conversionWindowDays: parsed.data.conversionWindowDays,
      activationDefinitionId: parsed.data.activationDefinitionId,
    });
    return NextResponse.json({ ok: true });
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
