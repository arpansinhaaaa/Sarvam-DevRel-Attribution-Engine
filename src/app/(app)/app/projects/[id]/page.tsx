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
import { formatDateTime } from "@/lib/format";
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
          className="text-sm text-neutral-600 underline decoration-neutral-300 underline-offset-2 hover:text-neutral-900"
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
            <dt className="text-xs font-medium uppercase tracking-wide text-neutral-500">
              Developer
            </dt>
            <dd className="mt-1 text-neutral-900">
              <Link
                href={`/app/journeys?participantId=${submission.participantId}`}
                className="underline decoration-neutral-300 underline-offset-2 hover:decoration-neutral-900"
              >
                {submission.participantName ?? "Unnamed developer"}
              </Link>
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-neutral-500">
              Submitted
            </dt>
            <dd className="mt-1 text-neutral-900">
              {formatDateTime(submission.submittedAt)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-neutral-500">
              Campaign
            </dt>
            <dd className="mt-1 text-neutral-900">
              {submission.campaignName ?? "Not linked"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-neutral-500">
              Event
            </dt>
            <dd className="mt-1 text-neutral-900">
              {submission.eventName ?? "Not linked"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-neutral-500">
              Repository
            </dt>
            <dd className="mt-1 break-all text-neutral-900">
              {submission.repositoryUrl ? (
                <a
                  href={submission.repositoryUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="underline decoration-neutral-300 underline-offset-2 hover:decoration-neutral-900"
                >
                  {submission.repositoryUrl}
                </a>
              ) : (
                "Not supplied"
              )}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-neutral-500">
              Live demo
            </dt>
            <dd className="mt-1 break-all text-neutral-900">
              {submission.demoUrl ? (
                <a
                  href={submission.demoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="underline decoration-neutral-300 underline-offset-2 hover:decoration-neutral-900"
                >
                  {submission.demoUrl}
                </a>
              ) : (
                "Not supplied"
              )}
            </dd>
          </div>
        </dl>
        {submission.description ? (
          <p className="mt-4 whitespace-pre-wrap text-sm text-neutral-700">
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
        <p className="text-sm text-neutral-600">
          Your role can view this project but cannot review it.
        </p>
      )}

      <SectionCard
        title="Review history"
        description="Every decision is stored with the reviewer and reason."
      >
        {submission.reviews.length === 0 ? (
          <p className="text-sm text-neutral-600">No reviews recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-neutral-500">
                  <th className="py-2 pr-4 font-medium">Decision</th>
                  <th className="py-2 pr-4 font-medium">Reviewer</th>
                  <th className="py-2 pr-4 font-medium">Reason</th>
                  <th className="py-2 font-medium">When</th>
                </tr>
              </thead>
              <tbody>
                {submission.reviews.map((review) => (
                  <tr key={review.id} className="border-b border-neutral-100">
                    <td className="py-2 pr-4 text-neutral-900">
                      {review.decision.replaceAll("_", " ")}
                    </td>
                    <td className="py-2 pr-4 text-neutral-700">
                      {review.reviewerName ?? "Unknown reviewer"}
                    </td>
                    <td className="py-2 pr-4 text-neutral-700">
                      {review.reason ?? "No reason supplied"}
                    </td>
                    <td className="py-2 text-neutral-600">
                      {formatDateTime(review.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-3 text-xs text-neutral-500">
          Current status: {projectStatusLabel(submission.status)}.
        </p>
      </SectionCard>
    </div>
  );
}
