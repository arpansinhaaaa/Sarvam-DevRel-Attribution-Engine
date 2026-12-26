import { NextResponse } from "next/server";
import { z } from "zod";
import { getObservabilitySnapshot } from "@/db/services/observability";
import { enforceRateLimit } from "@/lib/rate-limit-http";
import { canViewObservability } from "@/lib/rbac";
import { getCurrentUser, getOrganisationAccess } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "You must be signed in." },
      { status: 401 },
    );
  }
  const limited = await enforceRateLimit(
    `observability:${user.id}`,
    60,
    60_000,
    "Too many requests. Try again shortly.",
  );
  if (limited) return limited;

  const url = new URL(request.url);
  const organisationId = url.searchParams.get("organisationId");
  if (!organisationId || !z.string().uuid().safeParse(organisationId).success) {
    return NextResponse.json(
      { error: "A valid organisationId is required." },
      { status: 400 },
    );
  }
  const access = await getOrganisationAccess(user.id, organisationId);
  if (!access || !canViewObservability(access.role)) {
    return NextResponse.json(
      { error: "Only organisation owners and admins can view observability." },
      { status: 403 },
    );
  }

  const snapshot = await getObservabilitySnapshot(organisationId);
  return NextResponse.json(snapshot);
}
