import { panel } from "./landing-ui";

const METRICS = [
  {
    label: "Developers acquired",
    value: "128",
    detail: "Unique registered participants",
  },
  {
    label: "First successful API calls",
    value: "46",
    detail: "Verified integration events only",
  },
  {
    label: "Repeated API users",
    value: "21",
    detail: "2+ successful calls or repeated usage",
  },
  {
    label: "Verified builders",
    value: "9",
    detail: "Human-reviewed projects",
  },
  {
    label: "Retained developers",
    value: "14",
    detail: "Day 30 cohort with verified activity",
  },
] as const;

const FUNNEL = [
  { label: "Unique registrations", value: 128, width: 100 },
  { label: "Attendance", value: 84, width: 66 },
  { label: "Verified API activations", value: 46, width: 36 },
  { label: "Project submissions", value: 18, width: 14 },
  { label: "Verified projects", value: 9, width: 7 },
] as const;

const RETENTION = [
  { label: "Day 7", value: "72%", width: 72 },
  { label: "Day 30", value: "48%", width: 48 },
  { label: "Day 60", value: "31%", width: 31 },
  { label: "Day 90", value: "22%", width: 22 },
] as const;

/**
 * A rendered preview of the real Overview dashboard layout with clearly
 * labelled example data. It uses the same design tokens and metric names
 * as the workspace, so visitors see the product rather than a mockup.
 */
export function DashboardPreview() {
  return (
    <div className={`${panel} overflow-hidden`}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4 sm:px-6">
        <div>
          <p className="text-sm font-semibold text-ink">
            Overview · Example workspace
          </p>
          <p className="text-xs text-ink-muted">
            Last 90 days · Every metric comes from stored records
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[color-mix(in_srgb,var(--accent-1)_10%,white)] px-2.5 py-1 text-xs font-semibold text-(--accent-1)">
          Example data
        </span>
      </div>

      <div className="grid gap-3 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-5">
        {METRICS.map((metric) => (
          <div
            key={metric.label}
            className="rounded-xl border border-border bg-surface p-4"
          >
            <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
              {metric.label}
            </p>
            <p className="mt-2 text-2xl font-semibold tabular-nums text-ink">
              {metric.value}
            </p>
            <p className="mt-1 text-xs text-ink-muted">{metric.detail}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 border-t border-border p-5 sm:p-6 lg:grid-cols-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Developer outcome funnel
          </p>
          <ul className="mt-3 space-y-2">
            {FUNNEL.map((step) => (
              <li key={step.label}>
                <div className="flex items-center justify-between text-xs text-ink">
                  <span>{step.label}</span>
                  <span className="font-semibold tabular-nums">
                    {step.value}
                  </span>
                </div>
                <div
                  className="mt-1 h-2 rounded-full bg-surface-muted"
                  aria-hidden="true"
                >
                  <div
                    className="h-2 rounded-full bg-(--accent-1)"
                    style={{ width: `${step.width}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Retention cohorts
          </p>
          <ul className="mt-3 space-y-2">
            {RETENTION.map((row) => (
              <li key={row.label}>
                <div className="flex items-center justify-between text-xs text-ink">
                  <span>{row.label}</span>
                  <span className="font-semibold tabular-nums">
                    {row.value}
                  </span>
                </div>
                <div
                  className="mt-1 h-2 rounded-full bg-surface-muted"
                  aria-hidden="true"
                >
                  <div
                    className="h-2 rounded-full bg-(--accent-2)"
                    style={{ width: `${row.width}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-ink-muted">
            Incomplete cohorts are labelled separately and never treated as
            inactive.
          </p>
        </div>
      </div>

      <p className="border-t border-border px-5 py-3 text-xs text-ink-muted sm:px-6">
        This is a rendered preview of the Overview dashboard with example data.
        Your workspace uses your own stored records, and missing telemetry shows
        as not connected, never zero.
      </p>
    </div>
  );
}
