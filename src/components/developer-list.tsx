"use client";

import Link from "next/link";
import VirtualList from "@/components/virtual-list";
import { formatDateTime } from "@/lib/format";

export type DeveloperListRow = {
  id: string;
  displayName: string | null;
  createdAt: string;
};

/**
 * Virtualized developer list for the journey picker. Only visible rows are
 * rendered, keeping the list light when there are many participants.
 */
export default function DeveloperList({
  participants,
}: {
  participants: DeveloperListRow[];
}) {
  const height = Math.min(Math.max(participants.length * 88, 88), 480);
  return (
    <VirtualList
      items={participants}
      itemHeight={88}
      height={height}
      getKey={(participant) => participant.id}
      ariaLabel="Developers"
      renderItem={(participant) => (
        <div className="flex h-[88px] flex-wrap items-center justify-between gap-2 border-b border-line py-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-ink">
              {participant.displayName ?? "Unnamed developer"}
            </p>
            <p className="text-xs text-ink-muted">
              Added {formatDateTime(participant.createdAt)}
            </p>
          </div>
          <span className="flex flex-wrap items-center gap-2">
            <Link
              href={`/app/developers/${participant.id}`}
              className="inline-flex min-h-11 items-center rounded-control border border-border-strong px-2.5 py-1 text-xs font-medium text-ink-muted hover:bg-surface-subtle"
            >
              Profile
            </Link>
            <Link
              href={`/app/journeys?participantId=${participant.id}`}
              className="inline-flex min-h-11 items-center rounded-control border border-border-strong px-2.5 py-1 text-xs font-medium text-ink-muted hover:bg-surface-subtle"
            >
              View journey
            </Link>
          </span>
        </div>
      )}
    />
  );
}
