import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getIntegration,
  getIntegrationConfiguration,
  IntegrationNotFoundError,
} from "@/db/services/integrations";
import { ingestCanonicalEvent } from "@/db/services/telemetry";
import {
  ConnectorMappingError,
  ConnectorValidationError,
  getConnectorAdapter,
} from "@/lib/connectors/adapter";
import { generateEventId } from "@/lib/telemetry";
import { enforceRateLimit } from "@/lib/rate-limit-http";
import { canManageIntegrations } from "@/lib/rbac";
import {
  getCurrentUser,
  getOrganisationAccess,
} from "@/lib/server/session";
import { isUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

const bodySchema = z.object({ organisationId: z.string().uuid() });

/**
 * Tests a custom platform connector by running a sample payload through the
 * saved event mapping and adapter, then ingesting the result as a clearly
 * marked test event.
 */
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
    `integration-test-custom:${user.id}`,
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
  const parsed = bodySchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid test request." },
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
    if (integration.provider !== "custom") {
      return NextResponse.json(
        { error: "This integration is not a custom platform connector." },
        { status: 400 },
      );
    }
    if (integration.status !== "active") {
      return NextResponse.json(
        { error: "This integration is not active." },
        { status: 409 },
      );
    }
    const configuration = await getIntegrationConfiguration({
      organisationId: parsed.data.organisationId,
      integrationId: id,
    });
    if (!configuration || configuration.eventMappings.length === 0) {
      return NextResponse.json(
        { error: "Add at least one event mapping before testing." },
        { status: 400 },
      );
    }
    const mapping = configuration.eventMappings[0];
    const samplePayload = {
      event: mapping.externalEventName,
      event_id: generateEventId("test"),
      occurred_at: new Date().toISOString(),
      environment: "demo",
      metadata: { test: true },
    };
    const events = getConnectorAdapter("generic").normalise({
      payload: samplePayload,
      config: configuration,
      organisationId: parsed.data.organisationId,
    });
    const event = events[0];
    const result = await ingestCanonicalEvent({
      organisationId: parsed.data.organisationId,
      sourceType: "integration",
      verificationStatus: "integration_verified",
      integrationId: integration.id,
      event: {
        ...event,
        metadata: {
          ...event.metadata,
          test: true,
          integration_provider: integration.provider,
        },
      },
    });
    return NextResponse.json(
      { eventId: event.eventId, created: result.created },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof IntegrationNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (
      error instanceof ConnectorMappingError ||
      error instanceof ConnectorValidationError
    ) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error;
  }
}
