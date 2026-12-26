import ProjectSubmissionForm from "@/components/project-submission-form";
import ProjectSubmissionsTable from "@/components/project-submissions-table";
import {
  EmptyState,
  NoOrganisationState,
  PageHeader,
  SectionCard,
  StatCard,
} from "@/components/ui";
import { listCampaigns } from "@/db/services/campaigns";
import { listEvents, listParticipants } from "@/db/services/events";
import { listProjectSubmissions } from "@/db/services/projects";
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
          <ProjectSubmissionsTable
            rows={rows.map((row) => ({
              id: row.id,
              participantName: row.participantName,
              description: row.description,
              repositoryUrl: row.repositoryUrl,
              demoUrl: row.demoUrl,
              campaignName: row.campaignName,
              status: row.status,
              submittedAt: row.submittedAt.toISOString(),
              latestReviewDecision: row.latestReviewDecision,
            }))}
          />
        )}
      </SectionCard>
    </div>
  );
}
