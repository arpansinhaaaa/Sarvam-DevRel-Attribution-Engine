import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getIntegration,
  IntegrationNotFoundError,
} from "@/db/services/integrations";
import { ingestCanonicalEvent } from "@/db/services/telemetry";
import { enforceRateLimit } from "@/lib/rate-limit-http";
import { canManageIntegrations } from "@/lib/rbac";
import {
  getCurrentUser,
  getOrganisationAccess,
} from "@/lib/server/session";
import {
  CANONICAL_EVENT_NAMES,
  generateEventId,
} from "@/lib/telemetry";
import { isUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

const testSchema = z.object({
  organisationId: z.string().uuid(),
  eventName: z.enum(CANONICAL_EVENT_NAMES).optional(),
});

/** Sends a clearly marked test event through the canonical pipeline. */
export async function POST(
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
    `integration-test:${user.id}`,
    30,
    60_000,
    "Too many test requests. Try again shortly.",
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
  const parsed = testSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid test event request." },
      { status: 400 },
    );
  }
  const access = await getOrganisationAccess(
    user.id,
    parsed.data.organisationId,
  );
  if (!access || access.role === "ambassador" || !canManageIntegrations(access.role)) {
    return NextResponse.json(
      { error: "Your role cannot test integrations." },
      { status: 403 },
    );
  }

  try {
    const integration = await getIntegration({
      organisationId: parsed.data.organisationId,
      integrationId: id,
    });
    if (integration.status !== "active") {
      return NextResponse.json(
        { error: "This integration is not active." },
        { status: 409 },
      );
    }
    const eventName = parsed.data.eventName ?? "api_call_succeeded";
    if (!integration.allowedEventNames.includes(eventName)) {
      return NextResponse.json(
        { error: "That event name is not enabled for this integration." },
        { status: 400 },
      );
    }
    const eventId = generateEventId("test");
    const result = await ingestCanonicalEvent({
      organisationId: parsed.data.organisationId,
      sourceType: "integration",
      verificationStatus: "integration_verified",
      integrationId: integration.id,
      event: {
        eventId,
        eventName,
        occurredAt: new Date().toISOString(),
        environment: "demo",
        metadata: {
          test: true,
          integration_provider: integration.provider,
        },
      },
    });
    return NextResponse.json(
      { eventId, created: result.created },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof IntegrationNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    throw error;
  }
}
