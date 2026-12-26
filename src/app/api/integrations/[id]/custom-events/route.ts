import { NextResponse } from "next/server";
import {
  getActiveWebhookIntegration,
  recordIntegrationFailure,
} from "@/db/services/integrations";
import { ingestCanonicalEvents } from "@/db/services/telemetry";
import {
  ConnectorMappingError,
  ConnectorValidationError,
  defaultCustomConnectorConfig,
  getConnectorAdapter,
} from "@/lib/connectors/adapter";
import { hashToken, timingSafeEqualHex } from "@/lib/crypto";
import { enforceRateLimit } from "@/lib/rate-limit-http";
import { verifyWebhookSignature } from "@/lib/telemetry";
import { isUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 256 * 1024;

function bearerTokenFromHeader(value: string | null): string | null {
  if (!value) return null;
  const match = value.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}

/**
 * Custom platform connector endpoint.
 *
 * Authentication follows the saved connector configuration:
 *   - signature: x-devrel-timestamp + x-devrel-signature (HMAC-SHA256)
 *   - bearer: Authorization: Bearer <token>
 *
 * The generic adapter maps external event names to canonical events using
 * the saved event mapping, then every event goes through the canonical
 * pipeline with integration provenance.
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

  const limited = await enforceRateLimit(
    `custom-webhook:${id}`,
    300,
    60_000,
    "Too many requests. Slow down and retry shortly.",
  );
  if (limited) {
    await recordIntegrationFailure({
      integrationId: id,
      error: "Rate limit exceeded.",
    });
    return limited;
  }

  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
    await recordIntegrationFailure({
      integrationId: id,
      error: "Payload is too large.",
    });
    return NextResponse.json(
      { error: "Payload is too large." },
      { status: 413 },
    );
  }

  const rawBody = await request.text();
  if (Buffer.byteLength(rawBody, "utf8") > MAX_BODY_BYTES) {
    await recordIntegrationFailure({
      integrationId: id,
      error: "Payload is too large.",
    });
    return NextResponse.json(
      { error: "Payload is too large." },
      { status: 413 },
    );
  }

  const integration = await getActiveWebhookIntegration(id);
  if (!integration) {
    return NextResponse.json(
      { error: "Integration not found or inactive." },
      { status: 404 },
    );
  }
  if (integration.provider !== "custom") {
    await recordIntegrationFailure({
      integrationId: integration.id,
      organisationId: integration.organisationId,
      error: "This endpoint is only for custom platform connectors.",
    });
    return NextResponse.json(
      { error: "This endpoint is only for custom platform connectors." },
      { status: 400 },
    );
  }

  const configuration =
    integration.configuration ?? defaultCustomConnectorConfig();

  if (configuration.auth.type === "bearer") {
    const presented = bearerTokenFromHeader(
      request.headers.get("authorization"),
    );
    const expected = configuration.auth.token;
    if (
      !presented ||
      !expected ||
      !timingSafeEqualHex(hashToken(presented), hashToken(expected))
    ) {
      await recordIntegrationFailure({
        integrationId: integration.id,
        organisationId: integration.organisationId,
        error: "Invalid bearer token.",
      });
      return NextResponse.json(
        { error: "Invalid bearer token." },
        { status: 401 },
      );
    }
  } else {
    const timestamp = request.headers.get("x-devrel-timestamp") ?? "";
    const signature = request.headers.get("x-devrel-signature") ?? "";
    const verification = verifyWebhookSignature({
      secret: integration.secret,
      timestamp,
      rawBody,
      signature,
    });
    if (!verification.ok) {
      await recordIntegrationFailure({
        integrationId: integration.id,
        organisationId: integration.organisationId,
        error: verification.reason,
      });
      return NextResponse.json(
        { error: verification.reason },
        { status: 401 },
      );
    }
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    await recordIntegrationFailure({
      integrationId: integration.id,
      organisationId: integration.organisationId,
      error: "Request body must be valid JSON.",
    });
    return NextResponse.json(
      { error: "Request body must be valid JSON." },
      { status: 400 },
    );
  }

  let events;
  try {
    events = getConnectorAdapter("generic").normalise({
      payload,
      config: configuration,
      organisationId: integration.organisationId,
    });
  } catch (error) {
    if (
      error instanceof ConnectorMappingError ||
      error instanceof ConnectorValidationError
    ) {
      await recordIntegrationFailure({
        integrationId: integration.id,
        organisationId: integration.organisationId,
        error: error.message,
      });
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error;
  }

  const allowed = new Set(integration.allowedEventNames);
  const enabled = events.filter((event) => allowed.has(event.eventName));
  const rejected = events
    .filter((event) => !allowed.has(event.eventName))
    .map((event) => ({
      eventId: event.eventId,
      reason: "Event name is not enabled for this integration.",
    }));

  const result = await ingestCanonicalEvents({
    organisationId: integration.organisationId,
    sourceType: "integration",
    verificationStatus: "integration_verified",
    integrationId: integration.id,
    events: enabled,
  });

  return NextResponse.json(
    {
      accepted: result.accepted,
      duplicates: result.duplicates,
      rejected: [...rejected, ...result.rejected],
    },
    { status: 202 },
  );
}
