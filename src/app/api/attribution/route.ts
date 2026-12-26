import { NextResponse } from "next/server";
import { z } from "zod";
import {
  calculateAttributions,
  getAttributionSummary,
} from "@/db/services/attribution";
import { ATTRIBUTION_MODELS } from "@/lib/campaigns";
import { canViewAnalytics } from "@/lib/rbac";
import {
  getCurrentUser,
  getOrganisationAccess,
} from "@/lib/server/session";

export const dynamic = "force-dynamic";

const querySchema = z.object({
  organisationId: z.string().uuid(),
  campaignId: z.string().uuid().optional(),
  model: z.enum(ATTRIBUTION_MODELS).default("first_touch"),
});

const calculateSchema = z.object({
  organisationId: z.string().uuid(),
  campaignId: z.string().uuid().optional(),
  model: z.enum(ATTRIBUTION_MODELS),
  conversionWindowDays: z.number().int().min(1).max(365).optional(),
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
  const parsed = querySchema.safeParse({
    organisationId: url.searchParams.get("organisationId") ?? undefined,
    campaignId: url.searchParams.get("campaignId") ?? undefined,
    model: url.searchParams.get("model") ?? undefined,
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid query." }, { status: 400 });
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
  const summary = await getAttributionSummary({
    organisationId: parsed.data.organisationId,
    campaignId: parsed.data.campaignId,
    model: parsed.data.model,
  });
  return NextResponse.json({ summary });
}

export async function POST(request: Request) {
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
  const parsed = calculateSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid attribution request." },
      { status: 400 },
    );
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
  const summary = await calculateAttributions({
    organisationId: parsed.data.organisationId,
    campaignId: parsed.data.campaignId,
    model: parsed.data.model,
    conversionWindowDays: parsed.data.conversionWindowDays,
  });
  return NextResponse.json({ summary });
}
