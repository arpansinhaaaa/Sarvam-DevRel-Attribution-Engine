import Link from "next/link";
import { notFound } from "next/navigation";
import ProjectReviewForm from "@/components/project-review-form";
import {
  NoOrganisationState,
  PageHeader,
  ProvenanceBadge,
  SectionCard,
  StatusBadge,
} from "@/components/ui";
import {
  getProjectSubmission,
  ProjectNotFoundError,
} from "@/db/services/projects";
import { formatDateTime, formatEventName } from "@/lib/format";
import { projectStatusLabel } from "@/lib/projects";
import { canApproveEvents } from "@/lib/rbac";
import {
  getActiveMembership,
  getWorkspaceContextCached,
} from "@/lib/server/session";

export const dynamic = "force-dynamic";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const context = await getWorkspaceContextCached();
  if (!context) return null;
  const membership = await getActiveMembership(context);
  if (!membership) {
    return <NoOrganisationState title="Project" />;
  }

  let submission;
  try {
    submission = await getProjectSubmission({
      organisationId: membership.organisationId,
      submissionId: id,
    });
  } catch (error) {
    if (error instanceof ProjectNotFoundError) {
      notFound();
    }
    throw error;
  }

  const canReview = canApproveEvents(membership.role);

  return (
    <div className="max-w-4xl space-y-8">
      <div>
        <Link
          href="/app/projects"
          className="text-sm text-muted underline decoration-line underline-offset-2 hover:text-ink"
        >
          Back to projects
        </Link>
      </div>

      <PageHeader
        title="Project submission"
        description={
          <span className="flex flex-wrap items-center gap-2">
            <span>{submission.participantName ?? "Unnamed developer"}</span>
            <span>·</span>
            <StatusBadge status={submission.status} />
          </span>
        }
      />

      <SectionCard title="Submission details">
        <dl className="grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted">
              Developer
            </dt>
            <dd className="mt-1 text-ink">
              <Link
                href={`/app/journeys?participantId=${submission.participantId}`}
                className="underline decoration-line underline-offset-2 hover:decoration-ink"
              >
                {submission.participantName ?? "Unnamed developer"}
              </Link>
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted">
              Submitted
            </dt>
            <dd className="mt-1 text-ink">
              {formatDateTime(submission.submittedAt)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted">
              Campaign
            </dt>
            <dd className="mt-1 text-ink">
              {submission.campaignName ?? "Not linked"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted">
              Event
            </dt>
            <dd className="mt-1 text-ink">
              {submission.eventName
                ? formatEventName(submission.eventName)
                : "Not linked"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted">
              Repository
            </dt>
            <dd className="mt-1 break-all text-ink">
              {submission.repositoryUrl ? (
                <a
                  href={submission.repositoryUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="underline decoration-line underline-offset-2 hover:decoration-ink"
                >
                  {submission.repositoryUrl}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              ) : (
                "Not supplied"
              )}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted">
              Live demo
            </dt>
            <dd className="mt-1 break-all text-ink">
              {submission.demoUrl ? (
                <a
                  href={submission.demoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="underline decoration-line underline-offset-2 hover:decoration-ink"
                >
                  {submission.demoUrl}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              ) : (
                "Not supplied"
              )}
            </dd>
          </div>
        </dl>
        {submission.description ? (
          <p className="mt-4 whitespace-pre-wrap text-sm text-ink">
            {submission.description}
          </p>
        ) : null}
        <div className="mt-4 flex flex-wrap gap-2">
          <ProvenanceBadge
            label="Human review decides verification"
            tone="amber"
          />
          <ProvenanceBadge
            label="GitHub activity is evidence, not proof of quality"
          />
        </div>
      </SectionCard>

      {canReview ? (
        <SectionCard
          title="Review this project"
          description="Record a human decision. Approving emits an admin-verified project_verified event."
        >
          <ProjectReviewForm
            submissionId={submission.id}
            organisationId={membership.organisationId}
          />
        </SectionCard>
      ) : (
        <p className="text-sm text-muted">
          Your role can view this project but cannot review it.
        </p>
      )}

      <SectionCard
        title="Review history"
        description="Every decision is stored with the reviewer and reason."
      >
        {submission.reviews.length === 0 ? (
          <p className="text-sm text-muted">No reviews recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Review history</caption>
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
                  <th scope="col" className="py-2 pr-4 font-medium">Decision</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Reviewer</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Reason</th>
                  <th scope="col" className="py-2 font-medium">When</th>
                </tr>
              </thead>
              <tbody>
                {submission.reviews.map((review) => (
                  <tr key={review.id} className="border-b border-line">
                    <td className="py-2 pr-4 text-ink">
                      {review.decision.replaceAll("_", " ")}
                    </td>
                    <td className="py-2 pr-4 text-ink">
                      {review.reviewerName ?? "Unknown reviewer"}
                    </td>
                    <td className="py-2 pr-4 text-ink">
                      {review.reason ?? "No reason supplied"}
                    </td>
                    <td className="py-2 text-muted">
                      {formatDateTime(review.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-3 text-xs text-muted">
          Current status: {projectStatusLabel(submission.status)}.
        </p>
      </SectionCard>
    </div>
  );
}
