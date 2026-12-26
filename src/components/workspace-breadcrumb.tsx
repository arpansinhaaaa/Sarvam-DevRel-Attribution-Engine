"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "./ui-icons";

/**
 * Top bar breadcrumb: Workspace > current page. The label map comes from the
 * translated navigation so the breadcrumb follows the UI language.
 */
export default function WorkspaceBreadcrumb({
  workspaceLabel,
  labels,
}: {
  workspaceLabel: string;
  labels: Record<string, string>;
}) {
  const pathname = usePathname();
  const entries = Object.entries(labels).sort(
    ([a], [b]) => b.length - a.length,
  );
  let current = "Overview";
  let nested = false;
  for (const [href, label] of entries) {
    if (pathname === href) {
      current = label;
      nested = false;
      break;
    }
    if (pathname.startsWith(`${href}/`)) {
      current = label;
      nested = true;
      break;
    }
  }

  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex min-w-0 items-center gap-1.5 text-sm">
        <li className="shrink-0">
          <Link
            href="/app"
            className="text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            {workspaceLabel}
          </Link>
        </li>
        <li aria-hidden="true" className="shrink-0 text-ink-muted">
          <Icon name="chevron" size={14} />
        </li>
        <li className="min-w-0 truncate font-semibold text-ink" aria-current="page">
          {current}
          {nested ? " · Details" : ""}
        </li>
      </ol>
    </nav>
  );
}
