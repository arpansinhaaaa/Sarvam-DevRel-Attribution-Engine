import { NextResponse } from "next/server";
import { z } from "zod";
import {
  CampaignValidationError,
  createCampaign,
  listCampaignsPage,
} from "@/db/services/campaigns";
import { CAMPAIGN_STATUSES } from "@/lib/campaigns";
import { parsePagination } from "@/lib/pagination";
import { enforceRateLimit } from "@/lib/rate-limit-http";
import { canManageProgramme, canViewAnalytics } from "@/lib/rbac";
import {
  getCurrentUser,
  getOrganisationAccess,
} from "@/lib/server/session";

export const dynamic = "force-dynamic";

const listQuerySchema = z.object({
  organisationId: z.string().uuid(),
  status: z.enum(CAMPAIGN_STATUSES).optional(),
  campaignType: z.string().trim().max(60).optional(),
  q: z.string().trim().max(100).optional(),
});

const createCampaignSchema = z.object({
  organisationId: z.string().uuid(),
  name: z.string().trim().min(2).max(150),
  campaignType: z.string().trim().min(1).max(60),
  description: z.string().trim().max(2000).optional(),
  objective: z.string().trim().max(2000).optional(),
  startsAt: z.string().datetime().optional(),
  endsAt: z.string().datetime().optional(),
  targetGeography: z.string().trim().max(200).optional(),
  budgetAmount: z
    .string()
    .trim()
    .regex(/^\d+(\.\d{1,2})?$/)
    .optional(),
  budgetCurrency: z.string().trim().length(3).optional(),
  conversionWindowDays: z.number().int().min(1).max(365).optional(),
  activationDefinitionId: z.string().uuid().optional(),
  status: z.enum(CAMPAIGN_STATUSES).optional(),
});

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "You must be signed in." },
      { status: 401 },
    );
  }
  const url = new URL(request.url);
  const parsed = listQuerySchema.safeParse({
    organisationId: url.searchParams.get("organisationId") ?? undefined,
    status: url.searchParams.get("status") ?? undefined,
    campaignType: url.searchParams.get("campaignType") ?? undefined,
    q: url.searchParams.get("q") ?? undefined,
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid filters." }, { status: 400 });
  }
  const access = await getOrganisationAccess(
    user.id,
    parsed.data.organisationId,
  );
  if (!access || access.role === "ambassador" || !canViewAnalytics(access.role)) {
    return NextResponse.json(
      { error: "You do not have access to this organisation." },
      { status: 403 },
    );
  }
  const { page, pageSize } = parsePagination({
    page: url.searchParams.get("page"),
    pageSize: url.searchParams.get("pageSize"),
  });
  const result = await listCampaignsPage({
    organisationId: parsed.data.organisationId,
    status: parsed.data.status ?? null,
    campaignType: parsed.data.campaignType ?? null,
    search: parsed.data.q ?? null,
    page,
    pageSize,
  });
  return NextResponse.json({
    campaigns: result.rows,
    pagination: {
      total: result.total,
      page: result.page,
      pageSize: result.pageSize,
      totalPages: result.totalPages,
    },
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "You must be signed in." },
      { status: 401 },
    );
  }
  const limited = await enforceRateLimit(
    `campaign-create:${user.id}`,
    60,
    60_000,
    "Too many requests. Try again shortly.",
  );
  if (limited) return limited;
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 },
    );
  }
  const parsed = createCampaignSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid campaign details." },
      { status: 400 },
    );
  }
  const access = await getOrganisationAccess(
    user.id,
    parsed.data.organisationId,
  );
  if (!access || access.role === "ambassador" || !canManageProgramme(access.role)) {
    return NextResponse.json(
      { error: "Your role cannot create campaigns." },
      { status: 403 },
    );
  }
  try {
    const result = await createCampaign({
      organisationId: parsed.data.organisationId,
      actorUserId: user.id,
      name: parsed.data.name,
      campaignType: parsed.data.campaignType,
      description: parsed.data.description ?? null,
      objective: parsed.data.objective ?? null,
      startsAt: parsed.data.startsAt ? new Date(parsed.data.startsAt) : null,
      endsAt: parsed.data.endsAt ? new Date(parsed.data.endsAt) : null,
      targetGeography: parsed.data.targetGeography ?? null,
      budgetAmount: parsed.data.budgetAmount ?? null,
      budgetCurrency: parsed.data.budgetCurrency ?? "INR",
      conversionWindowDays: parsed.data.conversionWindowDays,
      activationDefinitionId: parsed.data.activationDefinitionId ?? null,
      status: parsed.data.status,
    });
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof CampaignValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error;
  }
}
