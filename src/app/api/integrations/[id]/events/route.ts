import { NextResponse } from "next/server";
import {
  getActiveWebhookIntegration,
  recordIntegrationFailure,
} from "@/db/services/integrations";
import { ingestCanonicalEvents } from "@/db/services/telemetry";
import {
  verifyWebhookSignature,
  webhookEventToCanonical,
  webhookPayloadSchema,
} from "@/lib/telemetry";
import { enforceRateLimit } from "@/lib/rate-limit-http";
import { isUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 256 * 1024;

/**
 * Universal signed webhook endpoint.
 *
 * Headers:
 *   x-devrel-timestamp: unix seconds
 *   x-devrel-signature: sha256=<HMAC-SHA256(secret, `${timestamp}.${rawBody}`)>
 *
 * Accepts one event or { events: [...] }. Duplicate event ids are
 * idempotent; stale timestamps are rejected for replay protection.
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
    `webhook:${id}`,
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

  const parsed = webhookPayloadSchema.safeParse(payload);
  if (!parsed.success) {
    await recordIntegrationFailure({
      integrationId: integration.id,
      organisationId: integration.organisationId,
      error: "Invalid event payload.",
    });
    return NextResponse.json(
      {
        error: "Invalid event payload.",
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400 },
    );
  }

  const incomingEvents =
    "events" in parsed.data ? parsed.data.events : [parsed.data];

  const allowed = new Set(integration.allowedEventNames);
  const enabled = incomingEvents.filter((event) =>
    allowed.has(event.event_name),
  );
  const rejected = incomingEvents
    .filter((event) => !allowed.has(event.event_name))
    .map((event) => ({
      eventId: event.event_id,
      reason: "Event name is not enabled for this integration.",
    }));

  const result = await ingestCanonicalEvents({
    organisationId: integration.organisationId,
    sourceType: "integration",
    verificationStatus: "integration_verified",
    integrationId: integration.id,
    events: enabled.map(webhookEventToCanonical),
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
