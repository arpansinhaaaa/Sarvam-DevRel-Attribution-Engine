import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createIntegration,
  INTEGRATION_PROVIDERS,
  listIntegrations,
} from "@/db/services/integrations";
import { enforceRateLimit } from "@/lib/rate-limit-http";
import { canManageIntegrations, canViewAnalytics } from "@/lib/rbac";
import {
  getCurrentUser,
  getOrganisationAccess,
} from "@/lib/server/session";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  organisationId: z.string().uuid(),
  provider: z.enum(INTEGRATION_PROVIDERS),
  name: z.string().trim().min(2).max(100),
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
  const integrations = await listIntegrations(organisationId);
  return NextResponse.json({ integrations });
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
    `integration-create:${user.id}`,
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
  const parsed = createSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid integration details." },
      { status: 400 },
    );
  }
  const access = await getOrganisationAccess(
    user.id,
    parsed.data.organisationId,
  );
  if (!access || access.role === "ambassador" || !canManageIntegrations(access.role)) {
    return NextResponse.json(
      { error: "Your role cannot create integrations." },
      { status: 403 },
    );
  }
  const result = await createIntegration({
    organisationId: parsed.data.organisationId,
    actorUserId: user.id,
    provider: parsed.data.provider,
    name: parsed.data.name,
  });
  return NextResponse.json(result, { status: 201 });
}
