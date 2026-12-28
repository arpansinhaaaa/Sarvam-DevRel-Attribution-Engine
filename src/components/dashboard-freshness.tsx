import Link from "next/link";
import { Icon } from "@/components/ui";
import { formatTime } from "@/lib/format";

/**
 * Shows when the server rendered the dashboard and offers a refresh link that
 * keeps the current filters. Analytics reads are cached for up to 30 seconds,
 * so this makes the freshness of the numbers visible.
 */
export default function DashboardFreshness({
  updatedAt,
  refreshHref,
}: {
  updatedAt: Date;
  refreshHref: string;
}) {
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
      <span>Updated {formatTime(updatedAt)} IST</span>
      <Link
        href={refreshHref}
        className="inline-flex items-center gap-1 font-medium text-ink underline decoration-line underline-offset-2 hover:decoration-ink"
      >
        <Icon name="refresh" size={14} tone="gray" />
        Refresh
      </Link>
    </p>
  );
}
