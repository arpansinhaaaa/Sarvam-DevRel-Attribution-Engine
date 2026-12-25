import { NextResponse } from "next/server";
import { z } from "zod";
import { getHubOverview } from "@/db/services/hub";
import { canViewAnalytics } from "@/lib/rbac";
import {
  getCurrentUser,
  getOrganisationAccess,
} from "@/lib/server/session";
import {
  resolveHubFilters,
  type HubSearchParams,
} from "@/lib/server/hub-filters";

export const dynamic = "force-dynamic";

const querySchema = z.object({
  organisationId: z.string().uuid(),
  preset: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  stateId: z.string().optional(),
  cityId: z.string().optional(),
  collegeId: z.string().optional(),
  eventType: z.string().optional(),
  campaignId: z.string().optional(),
  status: z.string().optional(),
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
  const raw: Record<string, string | undefined> = {};
  for (const key of [
    "organisationId",
    "preset",
    "from",
    "to",
    "stateId",
    "cityId",
    "collegeId",
    "eventType",
    "campaignId",
    "status",
  ]) {
    raw[key] = url.searchParams.get(key) ?? undefined;
  }
  const parsed = querySchema.safeParse(raw);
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
  const { dateRange, filters } = resolveHubFilters({
    organisationId: parsed.data.organisationId,
    params: parsed.data as HubSearchParams,
  });
  const overview = await getHubOverview(filters);
  return NextResponse.json({
    overview,
    dateRange: {
      preset: dateRange.preset,
      label: dateRange.label,
      from: dateRange.from,
      to: dateRange.to,
    },
  });
}
