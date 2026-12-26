import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getIntegration,
  getIntegrationConfiguration,
  IntegrationNotFoundError,
  IntegrationValidationError,
  revokeIntegration,
  rotateIntegrationSecret,
  setIntegrationStatus,
  updateIntegrationConfiguration,
} from "@/db/services/integrations";
import { CANONICAL_EVENT_NAMES } from "@/lib/telemetry";
import { canManageIntegrations, canViewAnalytics } from "@/lib/rbac";
import {
  getCurrentUser,
  getOrganisationAccess,
} from "@/lib/server/session";
import { isUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

const configurationSchema = z.object({
  auth: z.object({
    type: z.enum(["signature", "bearer"]),
    token: z.string().trim().min(1).max(500).optional(),
  }),
  eventMappings: z
    .array(
      z.object({
        externalEventName: z.string().trim().min(1).max(100),
        canonicalEventName: z.enum(CANONICAL_EVENT_NAMES),
      }),
    )
    .max(50),
});

const patchSchema = z.object({
  organisationId: z.string().uuid(),
  action: z.enum([
    "rotate_secret",
    "revoke",
    "activate",
    "deactivate",
    "update_configuration",
  ]),
  configuration: configurationSchema.optional(),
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
    if (parsed.data.action === "activate" || parsed.data.action === "deactivate") {
      await setIntegrationStatus({
        organisationId: parsed.data.organisationId,
        integrationId: id,
        actorUserId: user.id,
        status: parsed.data.action === "activate" ? "active" : "inactive",
      });
      return NextResponse.json({ ok: true });
    }
    if (parsed.data.action === "update_configuration") {
      const configuration = parsed.data.configuration;
      if (!configuration) {
        return NextResponse.json(
          { error: "Configuration is required." },
          { status: 400 },
        );
      }
      if (configuration.eventMappings.length === 0) {
        return NextResponse.json(
          { error: "Add at least one event mapping." },
          { status: 400 },
        );
      }
      const externalNames = configuration.eventMappings.map(
        (mapping) => mapping.externalEventName,
      );
      if (new Set(externalNames).size !== externalNames.length) {
        return NextResponse.json(
          { error: "Each external event name can only be mapped once." },
          { status: 400 },
        );
      }
      const existing = await getIntegrationConfiguration({
        organisationId: parsed.data.organisationId,
        integrationId: id,
      });
      let auth: { type: "signature" } | { type: "bearer"; token: string };
      if (configuration.auth.type === "bearer") {
        const token = configuration.auth.token ?? existing?.auth.token;
        if (!token) {
          return NextResponse.json(
            { error: "A bearer token is required for bearer authentication." },
            { status: 400 },
          );
        }
        auth = { type: "bearer", token };
      } else {
        auth = { type: "signature" };
      }
      const saved = await updateIntegrationConfiguration({
        organisationId: parsed.data.organisationId,
        integrationId: id,
        actorUserId: user.id,
        configuration: {
          auth,
          eventMappings: configuration.eventMappings,
        },
      });
      return NextResponse.json({ configuration: saved });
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
    if (error instanceof IntegrationValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error;
  }
}
