import Link from "next/link";
import { notFound } from "next/navigation";
import CustomConnectorForm from "@/components/custom-connector-form";
import IntegrationActions from "@/components/integration-actions";
import { IntegrationSetupGuide } from "@/components/integration-setup-guide";
import {
  Alert,
  EmptyState,
  NoOrganisationState,
  PageHeader,
  ProvenanceBadge,
  SectionCard,
  StatCard,
  StatusBadge,
  buttonPrimary,
} from "@/components/ui";
import {
  getIntegration,
  IntegrationNotFoundError,
} from "@/db/services/integrations";
import {
  countProductEvents,
  listRecentEvents,
} from "@/db/services/telemetry";
import { getServerEnv } from "@/lib/env";
import { formatDateTime, formatEventName } from "@/lib/format";
import {
  deriveIntegrationHealth,
  integrationHealthLabel,
  integrationHealthTone,
} from "@/lib/integration-health";
import { DEFAULT_CUSTOM_EVENT_MAPPINGS } from "@/lib/connectors/adapter";
import { CANONICAL_EVENT_NAMES } from "@/lib/telemetry";
import { canManageIntegrations } from "@/lib/rbac";
import { getActiveMembership, getWorkspaceContextCached } from "@/lib/server/session";

export const dynamic = "force-dynamic";

function exampleEventPayload(input: {
  eventId: string;
  eventName: string;
  metadata?: Record<string, string>;
}) {
  return JSON.stringify(
    {
      event_id: input.eventId,
      event_name: input.eventName,
      occurred_at: new Date().toISOString(),
      environment: "production",
      ...(input.metadata ? { metadata: input.metadata } : {}),
    },
    null,
    2,
  );
}

export default async function IntegrationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const context = await getWorkspaceContextCached();
  if (!context) return null;
  const membership = await getActiveMembership(context);
  if (!membership) {
    return (
      <NoOrganisationState title="Integration" />
    );
  }

  let integration;
  try {
    integration = await getIntegration({
      organisationId: membership.organisationId,
      integrationId: id,
    });
  } catch (error) {
    if (error instanceof IntegrationNotFoundError) {
      notFound();
    }
    throw error;
  }

  const [recentEvents, productEvents] = await Promise.all([
    listRecentEvents({
      organisationId: membership.organisationId,
      integrationId: integration.id,
      limit: 25,
    }),
    countProductEvents({ organisationId: membership.organisationId }),
  ]);
  const canManage = canManageIntegrations(membership.role);
  const baseUrl = getServerEnv().APP_URL.replace(/\/$/, "");
  const endpoint = `${baseUrl}/api/integrations/${integration.id}/events`;
  const isCustom = integration.provider === "custom";
  const customEndpoint = `${baseUrl}/api/integrations/${integration.id}/custom-events`;
  const health = deriveIntegrationHealth({
    status: integration.status,
    lastEventAt: integration.lastEventAt,
    failureCount: integration.failureCount,
    lastErrorAt: integration.lastErrorAt,
  });
  const hasTestEvent = recentEvents.some((event) => event.metadata.test === true);
  const hasRealEvent = recentEvents.some((event) => event.metadata.test !== true);

  const examplePayload = exampleEventPayload({
    eventId: "evt_example_001",
    eventName: "first_api_call_succeeded",
    metadata: {
      product: "speech",
      endpoint_category: "generation",
    },
  });
  const exampleCurl = `TS=$(date +%s)
BODY='${JSON.stringify({
    event_id: "evt_example_001",
    event_name: "first_api_call_succeeded",
    occurred_at: new Date().toISOString(),
  })}'
SIG=$(printf '%s' "$TS.$BODY" | openssl dgst -sha256 -hmac "$INTEGRATION_SECRET" | awk '{print $2}')
curl -X POST "${endpoint}" \\
  -H "Content-Type: application/json" \\
  -H "x-devrel-timestamp: $TS" \\
  -H "x-devrel-signature: sha256=$SIG" \\
  -d "$BODY"`;
  const sdkSnippet = `import { DevRelClient } from "@devrel-attribution/sdk";

const client = new DevRelClient({
  endpoint: "${baseUrl}",
  integrationId: "${integration.id}",
  secret: process.env.DEVREL_SECRET!,
  environment: "production",
});

await client.sendEvent({
  eventName: "api_key_created",
  developerId: "YOUR_DEVELOPER_ID",
});`;
  const pythonSnippet = `from devrel_attribution import DevRelClient, DevRelEvent

client = DevRelClient(
    endpoint="${baseUrl}",
    integration_id="${integration.id}",
    secret=os.environ["DEVREL_SECRET"],
    environment="production",
)

result = client.send_event(
    DevRelEvent(
        event_name="api_key_created",
        developer_id="YOUR_DEVELOPER_ID",
    )
)`;
  const eventExamples = [
    {
      eventName: "api_key_created",
      when: "A developer creates an API key.",
      payload: exampleEventPayload({
        eventId: "evt_api_key_001",
        eventName: "api_key_created",
        metadata: { product: "speech" },
      }),
    },
    {
      eventName: "first_api_call_succeeded",
      when: "A developer makes their first successful API call.",
      payload: exampleEventPayload({
        eventId: "evt_first_call_001",
        eventName: "first_api_call_succeeded",
        metadata: { product: "speech", endpoint_category: "generation" },
      }),
    },
    {
      eventName: "api_call_succeeded",
      when: "A developer makes another successful API call.",
      payload: exampleEventPayload({
        eventId: "evt_call_001",
        eventName: "api_call_succeeded",
        metadata: { product: "speech", endpoint_category: "generation" },
      }),
    },
    {
      eventName: "api_call_failed",
      when: "An API call fails.",
      payload: exampleEventPayload({
        eventId: "evt_call_failed_001",
        eventName: "api_call_failed",
        metadata: { status: "error" },
      }),
    },
    {
      eventName: "repeated_api_usage",
      when: "A developer comes back and uses the API again.",
      payload: exampleEventPayload({
        eventId: "evt_repeat_001",
        eventName: "repeated_api_usage",
        metadata: { product: "speech" },
      }),
    },
    {
      eventName: "project_created",
      when: "A developer creates a project.",
      payload: exampleEventPayload({
        eventId: "evt_project_001",
        eventName: "project_created",
        metadata: { product: "speech" },
      }),
    },
    {
      eventName: "project_submitted",
      when: "A developer submits a project.",
      payload: exampleEventPayload({
        eventId: "evt_submitted_001",
        eventName: "project_submitted",
        metadata: { product: "speech" },
      }),
    },
  ];

  const customEventMappings = integration.configuration?.eventMappings ?? [];
  const customAuthType = integration.configuration?.auth.type ?? "signature";
  const guideEndpoint = isCustom ? customEndpoint : endpoint;
  const guideExamplePayload = isCustom
    ? JSON.stringify(
        {
          event:
            customEventMappings[0]?.externalEventName ?? "api_key_created",
          event_id: "evt_example_001",
          occurred_at: new Date().toISOString(),
          environment: "production",
          metadata: { product: "speech" },
        },
        null,
        2,
      )
    : examplePayload;
  const guideExampleCurl = isCustom
    ? customAuthType === "bearer"
      ? `curl -X POST "${customEndpoint}" \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer $CONNECTOR_TOKEN" \\
  -d '${JSON.stringify({
    event: customEventMappings[0]?.externalEventName ?? "api_key_created",
    event_id: "evt_example_001",
    occurred_at: new Date().toISOString(),
  })}'`
      : `TS=$(date +%s)
BODY='${JSON.stringify({
    event: customEventMappings[0]?.externalEventName ?? "api_key_created",
    event_id: "evt_example_001",
    occurred_at: new Date().toISOString(),
  })}'
SIG=$(printf '%s' "$TS.$BODY" | openssl dgst -sha256 -hmac "$INTEGRATION_SECRET" | awk '{print $2}')
curl -X POST "${customEndpoint}" \\
  -H "Content-Type: application/json" \\
  -H "x-devrel-timestamp: $TS" \\
  -H "x-devrel-signature: sha256=$SIG" \\
  -d "$BODY"`
    : exampleCurl;
  const guideEventExamples = isCustom
    ? customEventMappings.map((mapping) => ({
        eventName: mapping.externalEventName,
        when: `Maps to ${mapping.canonicalEventName}.`,
        payload: JSON.stringify(
          {
            event: mapping.externalEventName,
            event_id: `evt_${mapping.canonicalEventName}_001`,
            occurred_at: new Date().toISOString(),
            environment: "production",
            metadata: {},
          },
          null,
          2,
        ),
      }))
    : eventExamples;

  return (
    <div className="max-w-5xl space-y-8">
      <div>
        <Link
          href="/app/integrations"
          className="text-sm text-ink-muted underline decoration-border-strong underline-offset-2 hover:text-ink"
        >
          Back to integrations
        </Link>
      </div>

      <PageHeader
        title={integration.name}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <span>{integration.provider.replaceAll("_", " ")}</span>
            <span>·</span>
            <StatusBadge status={integration.status} />
          </span>
        }
      />

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Events received" value={integration.eventCount} />
        <StatCard
          label="Last event"
          value={formatDateTime(integration.lastEventAt)}
        />
        <StatCard
          label="Connection status"
          value={integration.status === "active" ? "Active" : integration.status}
        />
        <StatCard
          label="Created"
          value={formatDateTime(integration.createdAt)}
        />
      </section>

      <SectionCard
        title="Delivery health"
        description="Last accepted event, rejected delivery attempts and the most recent error."
        actions={
          <ProvenanceBadge
            label={integrationHealthLabel(health)}
            tone={integrationHealthTone(health)}
          />
        }
      >
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <p className="text-xs font-semibold tracking-wide text-muted uppercase">
              Last event
            </p>
            <p className="mt-1 text-sm text-ink">
              {formatDateTime(integration.lastEventAt)}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold tracking-wide text-muted uppercase">
              Rejected deliveries
            </p>
            <p className="mt-1 text-sm text-ink">
              {integration.failureCount}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold tracking-wide text-muted uppercase">
              Last error
            </p>
            <p className="mt-1 text-sm text-ink">
              {integration.lastErrorAt
                ? formatDateTime(integration.lastErrorAt)
                : "None"}
            </p>
          </div>
        </div>
        {integration.lastError ? (
          <div className="mt-4">
            <Alert tone="warning">
              <span className="font-semibold">Last error:</span>{" "}
              {integration.lastError}
            </Alert>
          </div>
        ) : null}
      </SectionCard>

      {integration.eventCount === 0 ? (
        <Alert tone="warning">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>
              Waiting for first event. Send a test event or point your webhook
              at the endpoint below.
            </span>
            {canManage ? (
              <a href="#test-integration" className={buttonPrimary}>
                Send a test event
              </a>
            ) : (
              <span className="text-sm">
                Ask an owner or admin to send a test event.
              </span>
            )}
          </div>
        </Alert>
      ) : null}

      {isCustom && integration.configuration ? (
        <CustomConnectorForm
          integrationId={integration.id}
          organisationId={membership.organisationId}
          endpoint={customEndpoint}
          health={health}
          initialConfiguration={integration.configuration}
          defaultMappings={DEFAULT_CUSTOM_EVENT_MAPPINGS}
          canonicalEventNames={CANONICAL_EVENT_NAMES}
        />
      ) : null}

      <IntegrationSetupGuide
        endpoint={guideEndpoint}
        integrationId={integration.id}
        integrationName={integration.name}
        provider={integration.provider}
        status={integration.status}
        eventCount={integration.eventCount}
        hasTestEvent={hasTestEvent}
        hasRealEvent={hasRealEvent}
        canManage={canManage}
        productEvents={productEvents}
        examplePayload={guideExamplePayload}
        exampleCurl={guideExampleCurl}
        sdkSnippet={sdkSnippet}
        pythonSnippet={pythonSnippet}
        eventExamples={guideEventExamples}
        authType={isCustom ? customAuthType : "signature"}
        showSdk={!isCustom}
        customConnector={isCustom}
      />

      {canManage ? (
        <div id="test-integration" className="scroll-mt-24">
          <SectionCard
            title="Test, rotate and revoke"
            description="A test event goes through the same canonical pipeline and is marked as a test in metadata."
          >
            <IntegrationActions
              integrationId={integration.id}
              organisationId={membership.organisationId}
              status={integration.status}
              allowedEventNames={integration.allowedEventNames}
            />
          </SectionCard>
        </div>
      ) : (
        <p className="text-sm text-ink-muted">
          Only organisation owners and admins can test, rotate or revoke this
          integration.
        </p>
      )}

      <SectionCard
        title="Recent events from this integration"
        description="Duplicate event ids are idempotent and never counted twice."
      >
        {recentEvents.length === 0 ? (
          <EmptyState
            title="No events received yet"
            description="Send a test event above, or call the signed endpoint from your backend."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Recent events from this integration</caption>
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wide text-muted">
                  <th scope="col" className="py-2 pr-4 font-medium">Event</th>
                  <th scope="col" className="py-2 pr-4 font-medium">External id</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Provenance</th>
                  <th scope="col" className="py-2 font-medium">Occurred</th>
                </tr>
              </thead>
              <tbody>
                {recentEvents.map((event) => (
                  <tr
                    key={event.id}
                    className="border-b border-line align-top"
                  >
                    <td className="py-2 pr-4 font-medium text-ink">
                      {formatEventName(event.eventName)}
                    </td>
                    <td className="py-2 pr-4 break-all text-xs text-ink-muted">
                      {event.externalEventId}
                    </td>
                    <td className="py-2 pr-4">
                      <div className="flex flex-wrap gap-1">
                        <ProvenanceBadge label={event.sourceType} />
                        <ProvenanceBadge
                          label={event.verificationStatus}
                          tone={
                            event.verificationStatus === "integration_verified"
                              ? "green"
                              : "neutral"
                          }
                        />
                      </div>
                    </td>
                    <td className="py-2 text-ink-muted">
                      {formatDateTime(event.occurredAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
