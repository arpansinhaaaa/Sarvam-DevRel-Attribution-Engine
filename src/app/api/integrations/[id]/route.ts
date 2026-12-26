import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getIntegration,
  IntegrationNotFoundError,
  revokeIntegration,
  rotateIntegrationSecret,
} from "@/db/services/integrations";
import { canManageIntegrations, canViewAnalytics } from "@/lib/rbac";
import {
  getCurrentUser,
  getOrganisationAccess,
} from "@/lib/server/session";
import { isUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  organisationId: z.string().uuid(),
  action: z.enum(["rotate_secret", "revoke"]),
});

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
    const integration = await getIntegration({
      organisationId,
      integrationId: id,
    });
    return NextResponse.json({ integration });
  } catch (error) {
    if (error instanceof IntegrationNotFoundError) {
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
      { error: "Invalid integration action." },
      { status: 400 },
    );
  }
  const access = await getOrganisationAccess(
    user.id,
    parsed.data.organisationId,
  );
  if (!access || access.role === "ambassador" || !canManageIntegrations(access.role)) {
    return NextResponse.json(
      { error: "Your role cannot manage integrations." },
      { status: 403 },
    );
  }
  try {
    if (parsed.data.action === "rotate_secret") {
      const result = await rotateIntegrationSecret({
        organisationId: parsed.data.organisationId,
        integrationId: id,
        actorUserId: user.id,
      });
      return NextResponse.json(result);
    }
    await revokeIntegration({
      organisationId: parsed.data.organisationId,
      integrationId: id,
      actorUserId: user.id,
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof IntegrationNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    throw error;
  }
}
