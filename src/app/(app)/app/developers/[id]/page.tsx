import Link from "next/link";
import { notFound } from "next/navigation";
import {
  EmptyState,
  NoOrganisationState,
  PageHeader,
  ProvenanceBadge,
  SectionCard,
  StatCard,
  StatusBadge,
} from "@/components/ui";
import {
  DeveloperNotFoundError,
  getDeveloperProfile,
} from "@/db/services/developers";
import { formatDateTime, formatNumber } from "@/lib/format";
import { projectStatusLabel } from "@/lib/projects";
import {
  getActiveMembership,
  getWorkspaceContextCached,
} from "@/lib/server/session";

export const dynamic = "force-dynamic";

export default async function DeveloperProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const context = await getWorkspaceContextCached();
  if (!context) return null;
  const membership = await getActiveMembership(context);
  if (!membership) {
    return <NoOrganisationState title="Developer" />;
  }

  let profile;
  try {
    profile = await getDeveloperProfile({
      organisationId: membership.organisationId,
      participantId: id,
    });
  } catch (error) {
    if (error instanceof DeveloperNotFoundError) {
      notFound();
    }
    throw error;
  }

  const { participant, acquisition, counts } = profile;

  return (
    <div className="max-w-5xl space-y-8">
      <div>
        <Link
          href="/app/journeys"
          className="text-sm text-neutral-600 underline decoration-neutral-300 underline-offset-2 hover:text-neutral-900"
        >
          Back to developers
        </Link>
      </div>

      <PageHeader
        title={participant.displayName ?? "Unnamed developer"}
        description="Developer profile built from stored records. Missing relationships are shown as not linked, never invented."
        actions={
          <span className="flex flex-wrap items-center gap-2">
            <Link
              href={`/app/journeys?participantId=${participant.id}`}
              className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm font-medium text-neutral-800 hover:bg-neutral-100"
            >
              Journey replay
            </Link>
            <Link
              href={`/app/evidence-graph?participantId=${participant.id}`}
              className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm font-medium text-neutral-800 hover:bg-neutral-100"
            >
              Evidence graph
            </Link>
            <Link
              href={`/app/projects?participantId=${participant.id}`}
              className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm font-medium text-neutral-800 hover:bg-neutral-100"
            >
              Projects
            </Link>
          </span>
        }
      />

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard
          label="Canonical events"
          value={formatNumber(counts.canonicalEvents)}
        />
        <StatCard
          label="Verified API activations"
          value={formatNumber(counts.verifiedApiActivations)}
          hint="Verified integration events only"
        />
        <StatCard
          label="Project submissions"
          value={formatNumber(counts.projectSubmissions)}
        />
        <StatCard
          label="Verified projects"
          value={formatNumber(counts.verifiedProjects)}
        />
      </section>

      <SectionCard title="Identity and acquisition">
        <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-neutral-500">
              Developer
            </dt>
            <dd className="mt-1 text-neutral-900">
              {participant.displayName ?? "Unnamed developer"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-neutral-500">
              First seen
            </dt>
            <dd className="mt-1 text-neutral-900">
              {formatDateTime(participant.createdAt)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-neutral-500">
              External subject id
            </dt>
            <dd className="mt-1 break-all text-neutral-900">
              {participant.externalSubjectId ?? "Not linked"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-neutral-500">
              Acquisition campaign
            </dt>
            <dd className="mt-1 text-neutral-900">
              {acquisition.campaignName ?? "Not attributed"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-neutral-500">
              Acquisition source
            </dt>
            <dd className="mt-1 text-neutral-900">
              {acquisition.sourceLabel ?? "Not attributed"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-neutral-500">
              First attributed touch
            </dt>
            <dd className="mt-1 text-neutral-900">
              {acquisition.firstSeenAt
                ? formatDateTime(acquisition.firstSeenAt)
                : "Not recorded"}
            </dd>
          </div>
        </dl>
      </SectionCard>

      <SectionCard
        title="Registrations"
        description="Event registrations stored for this developer."
      >
        {profile.registrations.length === 0 ? (
          <EmptyState
            title="No registrations"
            description="This developer has not registered for an event yet."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-neutral-500">
                  <th className="py-2 pr-4 font-medium">Event</th>
                  <th className="py-2 pr-4 font-medium">Campaign</th>
                  <th className="py-2 pr-4 font-medium">Source</th>
                  <th className="py-2 font-medium">Registered</th>
                </tr>
              </thead>
              <tbody>
                {profile.registrations.map((row) => (
                  <tr key={row.id} className="border-b border-neutral-100">
                    <td className="py-2 pr-4 text-neutral-900">
                      {row.eventName ?? "Event removed"}
                    </td>
                    <td className="py-2 pr-4 text-neutral-700">
                      {row.campaignName ?? "None"}
                    </td>
                    <td className="py-2 pr-4 text-neutral-700">
                      {row.sourceLabel ?? "Unknown"}
                    </td>
                    <td className="py-2 text-neutral-600">
                      {formatDateTime(row.registeredAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="Event timeline"
        description="Every stored event for this developer in chronological order."
      >
        {profile.events.length === 0 ? (
          <EmptyState
            title="No events yet"
            description="Connect an integration or run the simulator to record events."
          />
        ) : (
          <ol className="divide-y divide-neutral-100">
            {profile.events.map((event) => (
              <li
                key={event.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-neutral-900">
                    {event.eventName.replaceAll("_", " ")}
                  </p>
                  <p className="text-xs text-neutral-500">
                    {formatDateTime(event.occurredAt)}
                  </p>
                </div>
                <span className="flex flex-wrap gap-1">
                  <ProvenanceBadge label={event.sourceType} />
                  <ProvenanceBadge
                    label={event.verificationStatus.replaceAll("_", " ")}
                    tone={
                      event.verificationStatus === "integration_verified" ||
                      event.verificationStatus === "admin_verified"
                        ? "green"
                        : event.verificationStatus === "simulated"
                          ? "amber"
                          : "neutral"
                    }
                  />
                </span>
              </li>
            ))}
          </ol>
        )}
      </SectionCard>

      <SectionCard
        title="Product events"
        description="Canonical events grouped by name. Verification status is shown per event type."
      >
        {profile.eventSummary.length === 0 ? (
          <EmptyState
            title="No product events"
            description="Connect an integration or run the simulator to record product events."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-neutral-500">
                  <th className="py-2 pr-4 font-medium">Event</th>
                  <th className="py-2 pr-4 text-right font-medium">Count</th>
                  <th className="py-2 pr-4 font-medium">Verification</th>
                  <th className="py-2 font-medium">Latest</th>
                </tr>
              </thead>
              <tbody>
                {profile.eventSummary.map((row) => (
                  <tr key={row.eventName} className="border-b border-neutral-100">
                    <td className="py-2 pr-4 text-neutral-900">
                      {row.eventName.replaceAll("_", " ")}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-neutral-700">
                      {row.count}
                    </td>
                    <td className="py-2 pr-4">
                      <span className="flex flex-wrap gap-1">
                        {row.verificationStatuses.map((status) => (
                          <ProvenanceBadge
                            key={status}
                            label={status.replaceAll("_", " ")}
                            tone={
                              status === "integration_verified" ||
                              status === "admin_verified"
                                ? "green"
                                : status === "simulated"
                                  ? "amber"
                                  : "neutral"
                            }
                          />
                        ))}
                      </span>
                    </td>
                    <td className="py-2 text-neutral-600">
                      {formatDateTime(row.latestAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="GitHub repositories"
        description="Repositories linked to this developer. Demo repositories are labelled."
      >
        {profile.githubRepositories.length === 0 ? (
          <EmptyState
            title="No GitHub repositories"
            description="Connect GitHub or use demo mode to link repository activity."
          />
        ) : (
          <ul className="divide-y divide-neutral-100">
            {profile.githubRepositories.map((repo) => (
              <li
                key={repo.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2"
              >
                <div>
                  <p className="text-sm font-medium text-neutral-900">
                    {repo.htmlUrl ? (
                      <a
                        href={repo.htmlUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="underline decoration-neutral-300 underline-offset-2 hover:decoration-neutral-900"
                      >
                        {repo.fullName}
                      </a>
                    ) : (
                      repo.fullName
                    )}
                  </p>
                  <p className="text-xs text-neutral-500">
                    Linked {formatDateTime(repo.linkedAt)}
                  </p>
                </div>
                {repo.isDemo ? (
                  <ProvenanceBadge label="Demo mode" tone="amber" />
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      <SectionCard
        title="Project submissions"
        description="Projects submitted by this developer and their review status."
      >
        {profile.projectSubmissions.length === 0 ? (
          <EmptyState
            title="No project submissions"
            description="Submit a project from the Projects page to record evidence."
          />
        ) : (
          <ul className="divide-y divide-neutral-100">
            {profile.projectSubmissions.map((submission) => (
              <li
                key={submission.id}
                className="flex flex-wrap items-start justify-between gap-2 py-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-neutral-900">
                    <Link
                      href={`/app/projects/${submission.id}`}
                      className="underline decoration-neutral-300 underline-offset-2 hover:decoration-neutral-900"
                    >
                      {submission.description?.slice(0, 80) ??
                        submission.repositoryUrl ??
                        submission.demoUrl ??
                        `Project ${submission.id.slice(0, 8)}`}
                    </Link>
                  </p>
                  <p className="mt-1 text-xs text-neutral-500">
                    Submitted {formatDateTime(submission.submittedAt)} ·{" "}
                    {projectStatusLabel(submission.status)}
                  </p>
                </div>
                <StatusBadge status={submission.status} />
              </li>
            ))}
          </ul>
        )}
      </SectionCard>
    </div>
  );
}
