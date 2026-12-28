import Link from "next/link";
import { notFound } from "next/navigation";
import DeclareReferralForm from "@/components/declare-referral-form";
import RemoveParticipantForm from "@/components/remove-participant-form";
import {
  EmptyState,
  NoOrganisationState,
  PageHeader,
  ProvenanceBadge,
  SectionCard,
  StatCard,
  StatusBadge,
  buttonSecondary,
} from "@/components/ui";
import {
  DeveloperNotFoundError,
  getDeveloperProfile,
} from "@/db/services/developers";
import {
  getParticipantReferrals,
  listReferralOptions,
} from "@/db/services/referrals";
import { formatDateTime, formatEventName, formatNumber } from "@/lib/format";
import { projectStatusLabel } from "@/lib/projects";
import { canDeleteData, canManageProgramme } from "@/lib/rbac";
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
  const canRemove = canDeleteData(membership.role);
  const canDeclareReferral = canManageProgramme(membership.role);
  const [referrals, referralOptions] = await Promise.all([
    getParticipantReferrals({
      organisationId: membership.organisationId,
      participantId: participant.id,
    }),
    listReferralOptions({
      organisationId: membership.organisationId,
      excludeParticipantId: participant.id,
    }),
  ]);

  return (
    <div className="max-w-5xl space-y-8">
      <div>
        <Link
          href="/app/journeys"
          className="text-sm text-muted underline decoration-line underline-offset-2 hover:text-ink"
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
              className="inline-flex min-h-11 items-center rounded-lg border border-border-strong px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface-subtle"
            >
              Journey replay
            </Link>
            <Link
              href={`/app/evidence-graph?participantId=${participant.id}`}
              className="inline-flex min-h-11 items-center rounded-lg border border-border-strong px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface-subtle"
            >
              Evidence graph
            </Link>
            <Link
              href={`/app/projects?participantId=${participant.id}`}
              className="inline-flex min-h-11 items-center rounded-lg border border-border-strong px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface-subtle"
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
            <dt className="text-xs font-medium uppercase tracking-wide text-muted">
              Developer
            </dt>
            <dd className="mt-1 text-ink">
              {participant.displayName ?? "Unnamed developer"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted">
              First seen
            </dt>
            <dd className="mt-1 text-ink">
              {formatDateTime(participant.createdAt)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted">
              External subject id
            </dt>
            <dd className="mt-1 break-all text-ink">
              {participant.externalSubjectId ?? "Not linked"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted">
              Acquisition campaign
            </dt>
            <dd className="mt-1 text-ink">
              {acquisition.campaignName ?? "Not attributed"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted">
              Acquisition source
            </dt>
            <dd className="mt-1 text-ink">
              {acquisition.sourceLabel ?? "Not attributed"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted">
              First attributed touch
            </dt>
            <dd className="mt-1 text-ink">
              {acquisition.firstSeenAt
                ? formatDateTime(acquisition.firstSeenAt)
                : "Not recorded"}
            </dd>
          </div>
        </dl>
      </SectionCard>

      <SectionCard
        title="Referrals"
        description="Referral relationships come only from a referral link, a tracked link or a declared referral. They are never inferred."
        actions={
          <Link
            href="/app/referrals"
            className="inline-flex min-h-11 items-center rounded-lg border border-border-strong px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface-subtle"
          >
            Referral graph
          </Link>
        }
      >
        <div className="space-y-4">
          {referrals.referredBy.length > 0 ? (
            <div>
              <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                Referred by
              </p>
              <ul className="mt-2 space-y-1 text-sm text-ink">
                {referrals.referredBy.map((referral) => (
                  <li key={referral.id}>
                    {referral.referrerLabel} ({referral.referrerType}, method:{" "}
                    {referral.method.replaceAll("_", " ")}, {
                      formatDateTime(referral.createdAt)
                    })
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="text-sm text-ink-muted">
              No referrer is recorded for this developer yet.
            </p>
          )}

          {referrals.referred.length > 0 ? (
            <div>
              <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                Referred developers
              </p>
              <ul className="mt-2 space-y-1 text-sm text-ink">
                {referrals.referred.map((referral) => (
                  <li key={referral.id}>
                    {referral.referrerLabel} (method:{" "}
                    {referral.method.replaceAll("_", " ")}, {
                      formatDateTime(referral.createdAt)
                    })
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {referrals.referredBy.length === 0 ? (
            <DeclareReferralForm
              participantId={participant.id}
              organisationId={membership.organisationId}
              ambassadors={referralOptions.ambassadors}
              developers={referralOptions.developers}
              canManage={canDeclareReferral}
            />
          ) : null}
        </div>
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
              <caption className="sr-only">Registrations</caption>
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
                  <th scope="col" className="py-2 pr-4 font-medium">Event</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Campaign</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Source</th>
                  <th scope="col" className="py-2 font-medium">Registered</th>
                </tr>
              </thead>
              <tbody>
                {profile.registrations.map((row) => (
                  <tr key={row.id} className="border-b border-line">
                    <td className="py-2 pr-4 text-ink">
                      {row.eventName
                        ? formatEventName(row.eventName)
                        : "Event removed"}
                    </td>
                    <td className="py-2 pr-4 text-ink">
                      {row.campaignName ?? "None"}
                    </td>
                    <td className="py-2 pr-4 text-ink">
                      {row.sourceLabel ?? "Unknown"}
                    </td>
                    <td className="py-2 text-muted">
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
            action={
              <Link href="/app/simulator" className={buttonSecondary}>
                Open simulator
              </Link>
            }
          />
        ) : (
          <ol className="divide-y divide-line">
            {profile.events.map((event) => (
              <li
                key={event.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink">
                    {formatEventName(event.eventName)}
                  </p>
                  <p className="text-xs text-muted">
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
            action={
              <Link href="/app/integrations" className={buttonSecondary}>
                Connect an integration
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Product events</caption>
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
                  <th scope="col" className="py-2 pr-4 font-medium">Event</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">Count</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Verification</th>
                  <th scope="col" className="py-2 font-medium">Latest</th>
                </tr>
              </thead>
              <tbody>
                {profile.eventSummary.map((row) => (
                  <tr key={row.eventName} className="border-b border-line">
                    <td className="py-2 pr-4 text-ink">
                      {formatEventName(row.eventName)}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-ink">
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
                    <td className="py-2 text-muted">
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
            action={
              <Link href="/app/integrations/github" className={buttonSecondary}>
                Connect GitHub
              </Link>
            }
          />
        ) : (
          <ul className="divide-y divide-line">
            {profile.githubRepositories.map((repo) => (
              <li
                key={repo.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2"
              >
                <div>
                  <p className="text-sm font-medium text-ink">
                    {repo.htmlUrl ? (
                      <a
                        href={repo.htmlUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="underline decoration-line underline-offset-2 hover:decoration-ink"
                      >
                        {repo.fullName}
                        <span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    ) : (
                      repo.fullName
                    )}
                  </p>
                  <p className="text-xs text-muted">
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
        title="Privacy and removal"
        description="Anonymise or delete this developer. Both actions are recorded in the audit log."
      >
        <RemoveParticipantForm
          organisationId={membership.organisationId}
          participantId={participant.id}
          canRemove={canRemove}
        />
      </SectionCard>

      <SectionCard
        title="Project submissions"
        description="Projects submitted by this developer and their review status."
      >
        {profile.projectSubmissions.length === 0 ? (
          <EmptyState
            title="No project submissions"
            description="Submit a project from the Projects page to record evidence."
            action={
              <Link href="/app/projects" className={buttonSecondary}>
                Open projects
              </Link>
            }
          />
        ) : (
          <ul className="divide-y divide-line">
            {profile.projectSubmissions.map((submission) => (
              <li
                key={submission.id}
                className="flex flex-wrap items-start justify-between gap-2 py-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink">
                    <Link
                      href={`/app/projects/${submission.id}`}
                      className="underline decoration-line underline-offset-2 hover:decoration-ink"
                    >
                      {submission.description?.slice(0, 80) ??
                        submission.repositoryUrl ??
                        submission.demoUrl ??
                        `Project ${submission.id.slice(0, 8)}`}
                    </Link>
                  </p>
                  <p className="mt-1 text-xs text-muted">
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
