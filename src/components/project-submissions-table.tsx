"use client";

import Link from "next/link";
import { StatusBadge } from "@/components/ui";
import VirtualList from "@/components/virtual-list";
import { formatDateTime } from "@/lib/format";

export type ProjectSubmissionRow = {
  id: string;
  participantName: string | null;
  description: string | null;
  repositoryUrl: string | null;
  demoUrl: string | null;
  campaignName: string | null;
  status: string;
  submittedAt: string;
  latestReviewDecision: string | null;
};

const GRID = "grid-cols-[1.2fr_2fr_1fr_0.8fr_1.2fr_1fr]";

/**
 * Virtualized project submissions table. Only rows near the viewport are in
 * the DOM, so long submission lists stay fast on mobile.
 */
export default function ProjectSubmissionsTable({
  rows,
}: {
  rows: ProjectSubmissionRow[];
}) {
  const height = Math.min(Math.max(rows.length * 56, 56), 480);
  return (
    <div className="mt-4 overflow-x-auto">
      <div className="min-w-[720px]">
        <div
          className={`grid ${GRID} gap-4 border-b border-border py-2 text-xs uppercase tracking-wide text-ink-muted`}
        >
          <span className="font-medium">Developer</span>
          <span className="font-medium">Project</span>
          <span className="font-medium">Campaign</span>
          <span className="font-medium">Status</span>
          <span className="font-medium">Submitted</span>
          <span className="font-medium">Review</span>
        </div>
        <VirtualList
          items={rows}
          itemHeight={56}
          height={height}
          getKey={(row) => row.id}
          ariaLabel="Project submissions"
          renderItem={(row) => (
            <div
              className={`grid h-14 ${GRID} items-center gap-4 border-b border-neutral-100 text-sm`}
            >
              <span className="truncate font-medium text-ink">
                {row.participantName ?? "Unnamed developer"}
              </span>
              <Link
                href={`/app/projects/${row.id}`}
                className="truncate text-ink-muted underline decoration-neutral-300 underline-offset-2 hover:decoration-neutral-900"
              >
                {row.description?.slice(0, 80) ??
                  row.repositoryUrl ??
                  row.demoUrl ??
                  `Project ${row.id.slice(0, 8)}`}
              </Link>
              <span className="truncate text-ink-muted">
                {row.campaignName ?? "None"}
              </span>
              <span>
                <StatusBadge status={row.status} />
              </span>
              <span className="truncate text-ink-muted">
                {formatDateTime(row.submittedAt)}
              </span>
              <span className="truncate text-ink-muted">
                {row.latestReviewDecision
                  ? row.latestReviewDecision.replaceAll("_", " ")
                  : "Not reviewed"}
              </span>
            </div>
          )}
        />
      </div>
    </div>
  );
}
