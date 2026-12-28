import Link from "next/link";
import type { Metadata } from "next";
import {
  JsonLd,
  MarketingSection,
  MarketingShell,
} from "@/components/marketing-shell";
import { buttonSecondary } from "@/components/ui";
import { getPublicStatus } from "@/db/services/status";
import { formatDateTime } from "@/lib/format";
import { breadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title: "System Status",
  description:
    "Live status of the BuildTrail database and scheduled jobs, with the latest check time and application version.",
  path: "/status",
});

const STATUS_LABELS: Record<string, string> = {
  operational: "All systems operational",
  degraded: "Degraded performance",
  outage: "Service outage",
};

const STATUS_TONES: Record<string, string> = {
  operational: "bg-(--ds-success-bg) text-(--ds-success)",
  degraded: "bg-(--ds-warning-bg) text-(--ds-warning)",
  outage: "bg-(--ds-error-bg) text-(--ds-error)",
};

export default async function StatusPage() {
  const status = await getPublicStatus();
  return (
    <MarketingShell>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Status", path: "/status" },
        ])}
      />

      <section className="mx-auto w-full max-w-6xl px-5 py-14 sm:px-8">
        <p className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
          Status
        </p>
        <h1 className="mt-2 [font-family:var(--ds-font-heading)] text-[36px] leading-[1.1] font-semibold tracking-tight text-ink sm:text-[44px]">
          System status
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-muted">
          Live health of the database and scheduled jobs. This page shows
          system-level signals only and never exposes organisation data.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <span
            className={`inline-flex rounded-full px-3 py-1 text-sm font-semibold ${STATUS_TONES[status.status]}`}
          >
            {STATUS_LABELS[status.status]}
          </span>
          <span className="text-xs text-ink-muted">
            Checked {formatDateTime(status.timestamp)} · v{status.version}
          </span>
        </div>
      </section>

      <MarketingSection eyebrow="Components" title="Current health">
        <div className="overflow-x-auto rounded-xl border border-border bg-surface">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Current health</caption>
            <thead>
              <tr className="border-b border-border text-xs uppercase tracking-wide text-muted">
                <th scope="col" className="px-4 py-3 font-medium">Component</th>
                <th scope="col" className="px-4 py-3 font-medium">Status</th>
                <th scope="col" className="px-4 py-3 font-medium">Detail</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-line">
                <td className="px-4 py-3 font-medium text-ink">Database</td>
                <td className="px-4 py-3 text-ink">
                  {status.database.ok ? "Operational" : "Unavailable"}
                </td>
                <td className="px-4 py-3 text-xs text-ink-muted">
                  Health check {status.database.latencyMs} ms
                </td>
              </tr>
              {status.jobs.length === 0 ? (
                <tr>
                  <td className="px-4 py-3 font-medium text-ink">
                    Scheduled jobs
                  </td>
                  <td className="px-4 py-3 text-ink">No runs recorded</td>
                  <td className="px-4 py-3 text-xs text-ink-muted">
                    Runs appear after the daily and weekly jobs execute.
                  </td>
                </tr>
              ) : (
                status.jobs.map((job) => (
                  <tr key={job.job} className="border-b border-line">
                    <td className="px-4 py-3 font-medium text-ink">
                      Job: {job.job}
                    </td>
                    <td className="px-4 py-3 text-ink">
                      {job.status === "ok" ? "Operational" : "Failed"}
                    </td>
                    <td className="px-4 py-3 text-xs text-ink-muted">
                      Last run{" "}
                      {job.finishedAt ? formatDateTime(job.finishedAt) : "-"}
                      {job.durationMs !== null
                        ? ` · ${job.durationMs} ms`
                        : ""}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </MarketingSection>

      <section className="mx-auto w-full max-w-6xl px-5 pb-14 sm:px-8">
        <div className="flex flex-wrap gap-3">
          <Link href="/support" className={buttonSecondary}>
            Get support
          </Link>
          <Link href="/docs" className={buttonSecondary}>
            Read the docs
          </Link>
        </div>
      </section>
    </MarketingShell>
  );
}
