import Link from "next/link";
import CreateIntegrationForm from "@/components/create-integration-form";
import Pagination from "@/components/pagination";
import {
  IntegrationHowItWorks,
  IntegrationMethods,
} from "@/components/integration-methods";
import {
  EmptyState,
  NoOrganisationState,
  PageHeader,
  ProvenanceBadge,
  SectionCard,
  StatusBadge,
  buttonPrimary,
  buttonSecondary,
} from "@/components/ui";
import { getGitHubConnection } from "@/db/services/github";
import { listIntegrationsPage } from "@/db/services/integrations";
import { listRecentEvents } from "@/db/services/telemetry";
import { formatDateTime, formatEventName } from "@/lib/format";
import { isGitHubConfigured } from "@/lib/github";
import { buildPageHref, parsePagination } from "@/lib/pagination";
import {
  deriveIntegrationHealth,
  integrationHealthLabel,
  integrationHealthTone,
} from "@/lib/integration-health";
import { canManageIntegrations } from "@/lib/rbac";
import { getActiveMembership, getWorkspaceContextCached } from "@/lib/server/session";

export const dynamic = "force-dynamic";

function IntegrationHealthBadge({
  status,
  lastEventAt,
  failureCount,
  lastErrorAt,
}: {
  status: string;
  lastEventAt: Date | null;
  failureCount: number;
  lastErrorAt: Date | null;
}) {
  const health = deriveIntegrationHealth({
    status,
    lastEventAt,
    failureCount,
    lastErrorAt,
  });
  return (
    <ProvenanceBadge
      label={integrationHealthLabel(health)}
      tone={integrationHealthTone(health)}
    />
  );
}

export default async function IntegrationsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; pageSize?: string }>;
}) {
  const context = await getWorkspaceContextCached();
  if (!context) return null;
  const membership = await getActiveMembership(context);
  if (!membership) {
    return (
      <NoOrganisationState title="Integrations" />
    );
  }

  const params = await searchParams;
  const { page, pageSize } = parsePagination({
    page: params.page,
    pageSize: params.pageSize,
  });
  const [result, recentEvents, githubConnection] = await Promise.all([
    listIntegrationsPage({
      organisationId: membership.organisationId,
      page,
      pageSize,
    }),
    listRecentEvents({
      organisationId: membership.organisationId,
      limit: 15,
    }),
    getGitHubConnection(membership.organisationId),
  ]);
  const integrations = result.rows;
  const githubConfigured = isGitHubConfigured();
  const canManage = canManageIntegrations(membership.role);

  return (
    <div className="max-w-6xl space-y-8">
      <PageHeader
        title="Integrations"
        description="Connect a company backend through the signed webhook, SDK, API usage connector or custom adapter. Every connector feeds the same canonical event pipeline."
      />

      <IntegrationHowItWorks />

      <IntegrationMethods />

      <div id="create-integration" className="scroll-mt-24">
        <SectionCard
          title="Step 2: Create an integration"
          description="Each integration gets its own endpoint and secret. The secret is shown once at creation and stored encrypted server-side."
        >
          <CreateIntegrationForm
            organisationId={membership.organisationId}
            canManage={canManage}
          />
        </SectionCard>
      </div>

      <SectionCard
        title="Step 3: Open setup and send a test event"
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
              <caption className="sr-only">Integrations</caption>
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wide text-muted">
                  <th scope="col" className="py-2 pr-4 font-medium">Name</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Type</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Status</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Health</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Last event</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">Events</th>
                  <th scope="col" className="py-2 font-medium">Setup</th>
                </tr>
              </thead>
              <tbody>
                {integrations.map((integration) => (
                  <tr
                    key={integration.id}
                    className="border-b border-line align-top"
                  >
                    <td className="py-3 pr-4 font-medium text-ink">
                      {integration.name}
                    </td>
                    <td className="py-3 pr-4 text-ink-muted">
                      {integration.provider.replaceAll("_", " ")}
                    </td>
                    <td className="py-3 pr-4">
                      <StatusBadge status={integration.status} />
                    </td>
                    <td className="py-3 pr-4">
                      <IntegrationHealthBadge
                        status={integration.status}
                        lastEventAt={integration.lastEventAt}
                        failureCount={integration.failureCount}
                        lastErrorAt={integration.lastErrorAt}
                      />
                    </td>
                    <td className="py-3 pr-4 text-ink-muted">
                      {formatDateTime(integration.lastEventAt)}
                    </td>
                    <td className="py-3 pr-4 text-right tabular-nums text-ink">
                      {integration.eventCount}
                    </td>
                    <td className="py-3">
                      <Link
                        href={`/app/integrations/${integration.id}`}
                        className={buttonSecondary}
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
        <Pagination
          page={result.page}
          totalPages={result.totalPages}
          total={result.total}
          buildHref={(targetPage) =>
            buildPageHref({
              basePath: "/app/integrations",
              page: targetPage,
              pageSize,
            })
          }
        />
      </SectionCard>

      <SectionCard
        title="Step 4: See the numbers"
        description="Open Overview or Analytics to see API keys created and API calls. Recent activity shows the latest events across every source."
        actions={
          <>
            <Link href="/app" className={buttonSecondary}>
              Open Overview
            </Link>
            <Link href="/app/analytics" className={buttonSecondary}>
              Open Analytics
            </Link>
          </>
        }
      >
        {recentEvents.length === 0 ? (
          <EmptyState
            title="No events yet"
            description="Send a test event from an integration or run the simulator to see activity here."
            action={
              <Link href="/app/simulator" className={buttonSecondary}>
                Open simulator
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Recent events</caption>
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wide text-muted">
                  <th scope="col" className="py-2 pr-4 font-medium">Event</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Developer</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Campaign / source</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Integration</th>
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
                    <td className="py-2 pr-4 text-ink-muted">
                      {event.participantName ?? "-"}
                    </td>
                    <td className="py-2 pr-4 text-ink-muted">
                      {[event.campaignName, event.sourceLabel]
                        .filter(Boolean)
                        .join(" / ") || "-"}
                    </td>
                    <td className="py-2 pr-4 text-ink-muted">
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

      <section className="space-y-3">
        <h2 className="font-heading text-lg font-semibold tracking-[-0.02em] text-ink">
          More ways to connect
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-panel border border-border bg-surface p-5 shadow-card">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-ink">
                Simulated developer platform
              </h3>
              <ProvenanceBadge label="Demo data" tone="amber" />
            </div>
            <p className="mt-2 text-sm text-ink-muted">
              Generate a complete developer journey through the canonical
              pipeline. Every event is labelled simulated and excluded from
              production reports.
            </p>
            <Link href="/app/simulator" className={`${buttonPrimary} mt-3`}>
              Open simulator
            </Link>
          </div>
          <div className="rounded-panel border border-border bg-surface p-5 shadow-card">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-ink">
                GitHub integration
              </h3>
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
            <p className="mt-2 text-sm text-ink-muted">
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
              className={`${buttonPrimary} mt-3`}
            >
              {githubConnection ? "Manage GitHub" : "Set up GitHub"}
            </Link>
          </div>
          <div className="rounded-panel border border-border bg-surface p-5 shadow-card">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-ink">
                Sarvam CoWork
              </h3>
              <ProvenanceBadge label="Agent workspace" tone="blue" />
            </div>
            <p className="mt-2 text-sm text-ink-muted">
              Use CoWork for the weekly report agent. Copy a grounded prompt and
              JSON payload, or let a CoWork or Managed Agent post results back
              through a signed webhook.
            </p>
            <Link
              href="/app/integrations/cowork"
              className={`${buttonPrimary} mt-3`}
            >
              Set up CoWork
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
