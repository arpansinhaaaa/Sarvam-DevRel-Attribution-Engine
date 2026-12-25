import Link from "next/link";
import CreateIntegrationForm from "@/components/create-integration-form";
import {
  EmptyState,
  PageHeader,
  ProvenanceBadge,
  SectionCard,
  StatusBadge,
} from "@/components/ui";
import { getGitHubConnection } from "@/db/services/github";
import { listIntegrations } from "@/db/services/integrations";
import { listRecentEvents } from "@/db/services/telemetry";
import { formatDateTime } from "@/lib/format";
import { isGitHubConfigured } from "@/lib/github";
import { canManageIntegrations } from "@/lib/rbac";
import { getActiveMembership, getWorkspaceContextCached } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export default async function IntegrationsPage() {
  const context = await getWorkspaceContextCached();
  if (!context) return null;
  const membership = await getActiveMembership(context);
  if (!membership) {
    return (
      <div className="max-w-xl rounded-lg border border-neutral-200 p-6">
        <h1 className="text-lg font-semibold text-neutral-900">
          Integrations
        </h1>
        <p className="mt-2 text-sm text-neutral-600">
          Create your organisation on the overview page first.
        </p>
      </div>
    );
  }

  const [integrations, recentEvents, githubConnection] = await Promise.all([
    listIntegrations(membership.organisationId),
    listRecentEvents({
      organisationId: membership.organisationId,
      limit: 15,
    }),
    getGitHubConnection(membership.organisationId),
  ]);
  const githubConfigured = isGitHubConfigured();
  const canManage = canManageIntegrations(membership.role);

  return (
    <div className="max-w-6xl space-y-8">
      <PageHeader
        title="Integrations"
        description="Connect a company backend through the signed webhook, SDK, API usage connector or custom adapter. Every connector feeds the same canonical event pipeline."
      />

      <SectionCard
        title="Create an integration"
        description="Each integration gets its own endpoint and secret. The secret is shown once at creation and stored encrypted server-side."
      >
        <CreateIntegrationForm
          organisationId={membership.organisationId}
          canManage={canManage}
        />
      </SectionCard>

      <SectionCard
        title="Your integrations"
        description="Connection status is real: nothing shows Connected until events have actually arrived."
      >
        {integrations.length === 0 ? (
          <EmptyState
            title="No integrations yet"
            description="Create an API usage connector or universal webhook above, then send a test event."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-neutral-500">
                  <th className="py-2 pr-4 font-medium">Name</th>
                  <th className="py-2 pr-4 font-medium">Type</th>
                  <th className="py-2 pr-4 font-medium">Status</th>
                  <th className="py-2 pr-4 font-medium">Last event</th>
                  <th className="py-2 pr-4 text-right font-medium">Events</th>
                  <th className="py-2 font-medium">Setup</th>
                </tr>
              </thead>
              <tbody>
                {integrations.map((integration) => (
                  <tr
                    key={integration.id}
                    className="border-b border-neutral-100 align-top"
                  >
                    <td className="py-3 pr-4 font-medium text-neutral-900">
                      {integration.name}
                    </td>
                    <td className="py-3 pr-4 text-neutral-600">
                      {integration.provider.replaceAll("_", " ")}
                    </td>
                    <td className="py-3 pr-4">
                      <StatusBadge status={integration.status} />
                    </td>
                    <td className="py-3 pr-4 text-neutral-600">
                      {formatDateTime(integration.lastEventAt)}
                    </td>
                    <td className="py-3 pr-4 text-right tabular-nums text-neutral-700">
                      {integration.eventCount}
                    </td>
                    <td className="py-3">
                      <Link
                        href={`/app/integrations/${integration.id}`}
                        className="text-sm font-medium text-neutral-900 underline decoration-neutral-300 underline-offset-2 hover:decoration-neutral-900"
                      >
                        Open setup
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-lg border border-neutral-200 p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-neutral-900">
              Simulated developer platform
            </h2>
            <ProvenanceBadge label="Demo data" tone="amber" />
          </div>
          <p className="mt-2 text-sm text-neutral-600">
            Generate a complete developer journey through the canonical
            pipeline. Every event is labelled simulated and excluded from
            production reports.
          </p>
          <Link
            href="/app/simulator"
            className="mt-3 inline-block rounded-md bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white"
          >
            Open simulator
          </Link>
        </div>
        <div className="rounded-lg border border-neutral-200 p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-neutral-900">
              GitHub integration
            </h2>
            <StatusBadge
              status={
                githubConnection
                  ? githubConnection.demo
                    ? "pending"
                    : "active"
                  : "inactive"
              }
            />
          </div>
          <p className="mt-2 text-sm text-neutral-600">
            {githubConnection
              ? githubConnection.demo
                ? "GitHub demo mode is connected with clearly labelled sample repositories and simulated activity."
                : `Connected as ${githubConnection.githubLogin ?? "GitHub user"}. Link repositories to ingest commit, pull request and release evidence.`
              : githubConfigured
                ? "GitHub OAuth credentials are configured. Connect GitHub to link repositories and observe activity."
                : "GitHub OAuth is not configured. Add GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET to .env.local, or use clearly labelled demo mode."}
          </p>
          <Link
            href="/app/integrations/github"
            className="mt-3 inline-block rounded-md bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white"
          >
            {githubConnection ? "Manage GitHub" : "Set up GitHub"}
          </Link>
        </div>
        <div className="rounded-lg border border-neutral-200 p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-neutral-900">
              Sarvam CoWork
            </h2>
            <ProvenanceBadge label="Agent workspace" tone="blue" />
          </div>
          <p className="mt-2 text-sm text-neutral-600">
            Use CoWork for the weekly report agent. Copy a grounded prompt and
            JSON payload, or let a CoWork or Managed Agent post results back
            through a signed webhook.
          </p>
          <Link
            href="/app/integrations/cowork"
            className="mt-3 inline-block rounded-md bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white"
          >
            Set up CoWork
          </Link>
        </div>
      </section>

      <SectionCard
        title="Recent activity"
        description="The latest canonical events across every source, with provenance preserved."
      >
        {recentEvents.length === 0 ? (
          <EmptyState
            title="No events yet"
            description="Send a test event from an integration or run the simulator to see activity here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-neutral-500">
                  <th className="py-2 pr-4 font-medium">Event</th>
                  <th className="py-2 pr-4 font-medium">Developer</th>
                  <th className="py-2 pr-4 font-medium">Campaign / source</th>
                  <th className="py-2 pr-4 font-medium">Integration</th>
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
                    <td className="py-2 pr-4 text-neutral-600">
                      {event.participantName ?? "-"}
                    </td>
                    <td className="py-2 pr-4 text-neutral-600">
                      {[event.campaignName, event.sourceLabel]
                        .filter(Boolean)
                        .join(" / ") || "-"}
                    </td>
                    <td className="py-2 pr-4 text-neutral-600">
                      {event.integrationName ?? "-"}
                    </td>
                    <td className="py-2 pr-4">
                      <div className="flex flex-wrap gap-1">
                        <ProvenanceBadge label={event.sourceType} />
                        <ProvenanceBadge
                          label={event.verificationStatus}
                          tone={
                            event.verificationStatus === "integration_verified"
                              ? "green"
                              : event.verificationStatus === "simulated"
                                ? "amber"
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
