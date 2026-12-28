import Link from "next/link";
import GitHubConnectPanel from "@/components/github-connect-panel";
import GitHubRepositoryPicker from "@/components/github-repository-picker";
import {
  Alert,
  EmptyState,
  NoOrganisationState,
  PageHeader,
  ProvenanceBadge,
  SectionCard,
  StatCard,
  StatusBadge,
} from "@/components/ui";
import { listParticipants } from "@/db/services/events";
import {
  getGitHubConnection,
  listLinkedRepositories,
} from "@/db/services/github";
import { listRecentEvents } from "@/db/services/telemetry";
import { getServerEnv } from "@/lib/env";
import { formatDateTime, formatEventName } from "@/lib/format";
import {
  getGitHubRedirectUri,
  GITHUB_EVENT_NAMES,
  isGitHubConfigured,
} from "@/lib/github";
import { canManageIntegrations } from "@/lib/rbac";
import { getActiveMembership, getWorkspaceContextCached } from "@/lib/server/session";

export const dynamic = "force-dynamic";

const ERROR_MESSAGES: Record<string, string> = {
  not_configured:
    "GitHub OAuth is not configured. Add GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET to .env.local and restart the dev server.",
  invalid_state:
    "The GitHub sign-in request expired or could not be verified. Try connecting again.",
  forbidden: "Your role cannot manage the GitHub integration.",
  oauth_failed:
    "GitHub sign-in did not complete. Check the OAuth App credentials and callback URL, then try again.",
  invalid_organisation: "The organisation could not be identified.",
};

export default async function GitHubIntegrationPage({
  searchParams,
}: {
  searchParams: Promise<{ connected?: string; error?: string }>;
}) {
  const context = await getWorkspaceContextCached();
  if (!context) return null;
  const membership = await getActiveMembership(context);
  if (!membership) {
    return (
      <NoOrganisationState title="GitHub" />
    );
  }

  const params = await searchParams;
  const errorMessage =
    typeof params.error === "string" ? ERROR_MESSAGES[params.error] : null;
  const connected = params.connected === "1";

  const [connection, linkedRepositories, githubEvents, participants] =
    await Promise.all([
      getGitHubConnection(membership.organisationId),
      listLinkedRepositories(membership.organisationId),
      listRecentEvents({
        organisationId: membership.organisationId,
        eventNames: [...GITHUB_EVENT_NAMES],
        limit: 30,
      }),
      listParticipants(membership.organisationId),
    ]);
  const configured = isGitHubConfigured();
  const canManage = canManageIntegrations(membership.role);
  const callbackUrl = getGitHubRedirectUri(getServerEnv().APP_URL);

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
        title="GitHub integration"
        description="Connect GitHub with minimum scopes to link repositories and observe commit, pull request and release activity. Repository activity is evidence of activity, not automatic proof of project quality; a human reviewer decides project verification."
      />

      {connected ? (
        <Alert tone="success">
          GitHub connected. Load repositories below and link the ones that
          belong to your programme.
        </Alert>
      ) : null}
      {errorMessage ? <Alert tone="danger">{errorMessage}</Alert> : null}

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard
          label="Connection"
          value={
            connection
              ? connection.demo
                ? "Demo mode"
                : "Connected"
              : "Not connected"
          }
        />
        <StatCard
          label="Account"
          value={connection?.githubLogin ?? "-"}
        />
        <StatCard
          label="Linked repositories"
          value={linkedRepositories.length}
        />
        <StatCard
          label="Last GitHub event"
          value={formatDateTime(connection?.lastEventAt ?? null)}
        />
      </section>

      <SectionCard
        title="Connection"
        description={
          configured
            ? "OAuth credentials are configured. Connect with minimum scopes read:user and public_repo."
            : "OAuth credentials are not configured. Demo mode works without credentials and is clearly labelled."
        }
      >
        {canManage ? (
          <GitHubConnectPanel
            organisationId={membership.organisationId}
            configured={configured}
            connection={
              connection
                ? {
                    demo: connection.demo,
                    githubLogin: connection.githubLogin,
                    scopes: connection.scopes,
                  }
                : null
            }
            callbackUrl={callbackUrl}
          />
        ) : (
          <p className="text-sm text-ink-muted">
            Only organisation owners and admins can connect or disconnect
            GitHub.
          </p>
        )}
      </SectionCard>

      {connection ? (
        <SectionCard
          title="Select repositories"
          description="Choose which repositories belong to your developer programme. Linking ingests repository metadata and recent activity through the canonical event pipeline."
        >
          {canManage ? (
            <GitHubRepositoryPicker
              organisationId={membership.organisationId}
              linkedRepositories={linkedRepositories.map((repo) => ({
                id: repo.id,
                githubRepoId: repo.githubRepoId,
                fullName: repo.fullName,
                htmlUrl: repo.htmlUrl,
                isDemo: repo.isDemo,
                lastSyncedAt: repo.lastSyncedAt,
                participantId: repo.participantId,
              }))}
              participants={participants.map((participant) => ({
                id: participant.id,
                displayName: participant.displayName,
              }))}
            />
          ) : (
            <p className="text-sm text-ink-muted">
              Only organisation owners and admins can link repositories.
            </p>
          )}
        </SectionCard>
      ) : null}

      <SectionCard
        title="Linked repositories"
        description="Linked repositories appear on developer profiles and project evidence."
      >
        {linkedRepositories.length === 0 ? (
          <EmptyState
            title="No repositories linked"
            description="Connect GitHub or enable demo mode, then link a repository."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Linked repositories</caption>
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wide text-muted">
                  <th scope="col" className="py-2 pr-4 font-medium">Repository</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Provenance</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Linked</th>
                  <th scope="col" className="py-2 font-medium">Last synced</th>
                </tr>
              </thead>
              <tbody>
                {linkedRepositories.map((repo) => (
                  <tr
                    key={repo.id}
                    className="border-b border-line align-top"
                  >
                    <td className="py-2 pr-4">
                      {repo.htmlUrl ? (
                        <a
                          href={repo.htmlUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="font-medium text-ink underline decoration-border-strong underline-offset-2 hover:decoration-ink"
                        >
                          {repo.fullName}
                          <span className="sr-only"> (opens in a new tab)</span>
                        </a>
                      ) : (
                        <span className="font-medium text-ink">
                          {repo.fullName}
                        </span>
                      )}
                      {repo.description ? (
                        <p className="mt-0.5 text-xs text-ink-muted">
                          {repo.description}
                        </p>
                      ) : null}
                    </td>
                    <td className="py-2 pr-4">
                      <ProvenanceBadge
                        label={repo.isDemo ? "Demo repository" : "GitHub OAuth"}
                        tone={repo.isDemo ? "amber" : "green"}
                      />
                    </td>
                    <td className="py-2 pr-4 text-ink-muted">
                      {formatDateTime(repo.linkedAt)}
                    </td>
                    <td className="py-2 text-ink-muted">
                      {formatDateTime(repo.lastSyncedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="Recent GitHub activity"
        description="Commit, pull request and release observations preserve their provenance. Demo activity is labelled simulated."
      >
        {githubEvents.length === 0 ? (
          <EmptyState
            title="No GitHub activity yet"
            description="Link a repository to ingest its recent activity."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Recent GitHub activity</caption>
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wide text-muted">
                  <th scope="col" className="py-2 pr-4 font-medium">Event</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Repository</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Provenance</th>
                  <th scope="col" className="py-2 font-medium">Occurred</th>
                </tr>
              </thead>
              <tbody>
                {githubEvents.map((event) => (
                  <tr
                    key={event.id}
                    className="border-b border-line align-top"
                  >
                    <td className="py-2 pr-4 font-medium text-ink">
                      {formatEventName(event.eventName)}
                    </td>
                    <td className="py-2 pr-4 text-ink-muted">
                      {typeof event.metadata.repository === "string"
                        ? event.metadata.repository
                        : "-"}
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

      <div className="flex flex-wrap gap-2">
        <StatusBadge status={connection ? "active" : "inactive"} />
        <ProvenanceBadge
          label="Repository activity is not proof of project quality"
          tone="amber"
        />
      </div>
    </div>
  );
}
