import Link from "next/link";
import { notFound } from "next/navigation";
import CopyButton from "@/components/copy-button";
import IntegrationActions from "@/components/integration-actions";
import {
  EmptyState,
  PageHeader,
  ProvenanceBadge,
  SectionCard,
  StatCard,
  StatusBadge,
} from "@/components/ui";
import {
  getIntegration,
  IntegrationNotFoundError,
} from "@/db/services/integrations";
import { listRecentEvents } from "@/db/services/telemetry";
import { getServerEnv } from "@/lib/env";
import { formatDateTime } from "@/lib/format";
import { canManageIntegrations } from "@/lib/rbac";
import { getActiveMembership, getWorkspaceContextCached } from "@/lib/server/session";

export const dynamic = "force-dynamic";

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
      <div className="max-w-xl rounded-lg border border-neutral-200 p-6">
        <h1 className="text-lg font-semibold text-neutral-900">
          Integration
        </h1>
        <p className="mt-2 text-sm text-neutral-600">
          Create your organisation on the overview page first.
        </p>
      </div>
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

  const recentEvents = await listRecentEvents({
    organisationId: membership.organisationId,
    integrationId: integration.id,
    limit: 25,
  });
  const canManage = canManageIntegrations(membership.role);
  const endpoint = `${getServerEnv().APP_URL.replace(/\/$/, "")}/api/integrations/${integration.id}/events`;
  const examplePayload = JSON.stringify(
    {
      event_id: "evt_example_001",
      event_name: "first_api_call_succeeded",
      occurred_at: new Date().toISOString(),
      metadata: {
        product: "speech",
        endpoint_category: "generation",
      },
    },
    null,
    2,
  );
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

  return (
    <div className="max-w-5xl space-y-8">
      <div>
        <Link
          href="/app/integrations"
          className="text-sm text-neutral-600 underline decoration-neutral-300 underline-offset-2 hover:text-neutral-900"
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
        title="Endpoint"
        description="Send signed events to this URL. The signature is HMAC-SHA256 over `${timestamp}.${rawBody}` using the integration key."
      >
        <div className="flex flex-wrap items-center gap-2">
          <code className="break-all rounded bg-neutral-100 px-2 py-1 text-xs text-neutral-800">
            {endpoint}
          </code>
          <CopyButton value={endpoint} label="Copy endpoint" />
        </div>
        <div className="mt-4 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          The integration key is shown once at creation or rotation. It is
          stored encrypted server-side and never displayed again. If you lost
          it, rotate the secret below.
        </div>
        <div className="mt-4 rounded-md border border-neutral-200 bg-neutral-50 p-3 text-sm text-neutral-700">
          Only send the event metadata required for analytics. Never send API
          keys, prompts, raw request bodies or source code. Allowed metadata
          keys are allow-listed server-side.
        </div>
      </SectionCard>

      {canManage ? (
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
      ) : (
        <p className="text-sm text-neutral-600">
          Only organisation owners and admins can test, rotate or revoke this
          integration.
        </p>
      )}

      <SectionCard title="Example payload">
        <div className="flex items-start justify-between gap-3">
          <pre className="flex-1 overflow-x-auto rounded bg-neutral-950 p-3 text-xs text-neutral-100">
            {examplePayload}
          </pre>
          <CopyButton value={examplePayload} label="Copy payload" />
        </div>
      </SectionCard>

      <SectionCard
        title="Example signed request"
        description="Replace INTEGRATION_SECRET with the key you saved when creating or rotating the integration."
      >
        <div className="flex items-start justify-between gap-3">
          <pre className="flex-1 overflow-x-auto rounded bg-neutral-950 p-3 text-xs text-neutral-100">
            {exampleCurl}
          </pre>
          <CopyButton value={exampleCurl} label="Copy cURL" />
        </div>
      </SectionCard>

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
              <thead>
                <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-neutral-500">
                  <th className="py-2 pr-4 font-medium">Event</th>
                  <th className="py-2 pr-4 font-medium">External id</th>
                  <th className="py-2 pr-4 font-medium">Provenance</th>
                  <th className="py-2 font-medium">Occurred</th>
                </tr>
              </thead>
              <tbody>
                {recentEvents.map((event) => (
                  <tr
                    key={event.id}
                    className="border-b border-neutral-100 align-top"
                  >
                    <td className="py-2 pr-4 font-medium text-neutral-900">
                      {event.eventName}
                    </td>
                    <td className="py-2 pr-4 break-all text-xs text-neutral-600">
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
                    <td className="py-2 text-neutral-600">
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
