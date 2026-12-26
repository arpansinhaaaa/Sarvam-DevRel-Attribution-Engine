import Link from "next/link";
import ProjectSubmissionForm from "@/components/project-submission-form";
import {
  EmptyState,
  NoOrganisationState,
  PageHeader,
  SectionCard,
  StatCard,
  StatusBadge,
} from "@/components/ui";
import { listCampaigns } from "@/db/services/campaigns";
import { listEvents, listParticipants } from "@/db/services/events";
import { listProjectSubmissions } from "@/db/services/projects";
import { formatDateTime } from "@/lib/format";
import {
  PROJECT_SUBMISSION_STATUSES,
  projectStatusLabel,
  type ProjectSubmissionStatus,
} from "@/lib/projects";
import { canManageProgramme } from "@/lib/rbac";
import { firstSearchParam, trimmedSearchParam } from "@/lib/search-params";
import {
  getActiveMembership,
  getWorkspaceContextCached,
} from "@/lib/server/session";

export const dynamic = "force-dynamic";

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string | string[];
    campaignId?: string | string[];
    participantId?: string | string[];
    q?: string | string[];
  }>;
}) {
  const context = await getWorkspaceContextCached();
  if (!context) return null;
  const membership = await getActiveMembership(context);
  if (!membership) {
    return <NoOrganisationState title="Projects" />;
  }

  const params = await searchParams;
  const status =
    PROJECT_SUBMISSION_STATUSES.find(
      (value) => value === firstSearchParam(params.status),
    ) ?? null;
  const campaignId = trimmedSearchParam(params.campaignId);
  const participantId = trimmedSearchParam(params.participantId);
  const q = (firstSearchParam(params.q) ?? "").slice(0, 100);

  const [rows, participants, campaigns, events] = await Promise.all([
    listProjectSubmissions({
      organisationId: membership.organisationId,
      status,
      campaignId,
      participantId,
      search: q || null,
    }),
    listParticipants(membership.organisationId),
    listCampaigns({ organisationId: membership.organisationId }),
    listEvents({ organisationId: membership.organisationId, limit: 200 }),
  ]);

  const counts = rows.reduce(
    (acc, row) => {
      acc.total += 1;
      acc[row.status] += 1;
      return acc;
    },
    {
      total: 0,
      submitted: 0,
      under_review: 0,
      approved: 0,
      changes_requested: 0,
      not_eligible: 0,
    } as Record<ProjectSubmissionStatus | "total", number>,
  );
  const canManage = canManageProgramme(membership.role);

  return (
    <div className="max-w-6xl space-y-8">
      <PageHeader
        title="Projects"
        description={`${membership.organisationName}. Developer project submissions and human review. A project is verified only after a reviewer approves it.`}
      />

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard label="Submissions" value={counts.total} />
        <StatCard label="Submitted" value={counts.submitted} />
        <StatCard label="Under review" value={counts.under_review} />
        <StatCard label="Approved" value={counts.approved} />
        <StatCard
          label="Changes requested"
          value={counts.changes_requested}
        />
      </section>

      {canManage ? (
        <ProjectSubmissionForm
          organisationId={membership.organisationId}
          participants={participants.map((participant) => ({
            id: participant.id,
            displayName: participant.displayName,
          }))}
          campaigns={campaigns.map((campaign) => ({
            id: campaign.id,
            name: campaign.name,
          }))}
          events={events.map((event) => ({
            id: event.id,
            name: event.name,
          }))}
        />
      ) : (
        <p className="text-sm text-neutral-600">
          Your role can view projects but cannot submit or review them.
        </p>
      )}

      <SectionCard
        title="Project submissions"
        description="GitHub activity is evidence of activity, never automatic proof of project quality. A human reviewer decides."
      >
        <form
          action="/app/projects"
          method="get"
          className="flex flex-wrap items-end gap-3"
        >
          <div>
            <label
              htmlFor="project-search"
              className="block text-xs font-medium text-neutral-700"
            >
              Search
            </label>
            <input
              id="project-search"
              name="q"
              type="text"
              maxLength={100}
              defaultValue={q}
              className="mt-1 rounded-lg border border-neutral-300 px-3 py-1.5 text-sm outline-none transition-colors focus:border-neutral-900"
            />
          </div>
          <div>
            <label
              htmlFor="project-status-filter"
              className="block text-xs font-medium text-neutral-700"
            >
              Status
            </label>
            <select
              id="project-status-filter"
              name="status"
              defaultValue={status ?? ""}
              className="mt-1 rounded-lg border border-neutral-300 px-3 py-1.5 text-sm outline-none transition-colors focus:border-neutral-900"
            >
              <option value="">All</option>
              {PROJECT_SUBMISSION_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {projectStatusLabel(value)}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="rounded-lg bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white"
          >
            Apply filters
          </button>
          {participantId ? (
            <input type="hidden" name="participantId" value={participantId} />
          ) : null}
          {campaignId ? (
            <input type="hidden" name="campaignId" value={campaignId} />
          ) : null}
        </form>

        {rows.length === 0 ? (
          <div className="mt-6">
            <EmptyState
              title="No project submissions yet"
              description="Submit a project above with a repository or live demo URL, then review it."
            />
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-neutral-500">
                  <th className="py-2 pr-4 font-medium">Developer</th>
                  <th className="py-2 pr-4 font-medium">Project</th>
                  <th className="py-2 pr-4 font-medium">Campaign</th>
                  <th className="py-2 pr-4 font-medium">Status</th>
                  <th className="py-2 pr-4 font-medium">Submitted</th>
                  <th className="py-2 font-medium">Review</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={row.id}
                    className="border-b border-neutral-100 align-top"
                  >
                    <td className="py-3 pr-4 font-medium text-neutral-900">
                      {row.participantName ?? "Unnamed developer"}
                    </td>
                    <td className="py-3 pr-4 text-neutral-700">
                      <Link
                        href={`/app/projects/${row.id}`}
                        className="underline decoration-neutral-300 underline-offset-2 hover:decoration-neutral-900"
                      >
                        {row.description?.slice(0, 80) ??
                          row.repositoryUrl ??
                          row.demoUrl ??
                          `Project ${row.id.slice(0, 8)}`}
                      </Link>
                    </td>
                    <td className="py-3 pr-4 text-neutral-600">
                      {row.campaignName ?? "None"}
                    </td>
                    <td className="py-3 pr-4">
                      <StatusBadge status={row.status} />
                    </td>
                    <td className="py-3 pr-4 text-neutral-600">
                      {formatDateTime(row.submittedAt)}
                    </td>
                    <td className="py-3 text-neutral-600">
                      {row.latestReviewDecision
                        ? row.latestReviewDecision.replaceAll("_", " ")
                        : "Not reviewed"}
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
