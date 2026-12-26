import { NextResponse } from "next/server";
import {
  getIntegrationHealth,
  IntegrationNotFoundError,
} from "@/db/services/integrations";
import { enforceRateLimit } from "@/lib/rate-limit-http";
import { canViewAnalytics } from "@/lib/rbac";
import { getCurrentUser, getOrganisationAccess } from "@/lib/server/session";
import { isUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!isUuid(id)) {
    return NextResponse.json(
      { error: "Invalid integration id." },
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
    `integration-health:${user.id}`,
    60,
    60_000,
    "Too many requests. Try again shortly.",
  );
  if (limited) return limited;

  const url = new URL(request.url);
  const organisationId = url.searchParams.get("organisationId");
  if (!organisationId || !isUuid(organisationId)) {
    return NextResponse.json(
      { error: "A valid organisationId is required." },
      { status: 400 },
    );
  }
  const access = await getOrganisationAccess(user.id, organisationId);
  if (!access || !canViewAnalytics(access.role)) {
    return NextResponse.json(
      { error: "You do not have access to this organisation." },
      { status: 403 },
    );
  }

  try {
    const health = await getIntegrationHealth({
      organisationId,
      integrationId: id,
    });
    return NextResponse.json(health);
  } catch (error) {
    if (error instanceof IntegrationNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    throw error;
  }
}
