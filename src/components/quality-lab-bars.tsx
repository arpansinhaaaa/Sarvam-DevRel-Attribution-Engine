export type QualityBarRow = {
  label: string;
  value: number | null;
  detail?: string;
};

/**
 * Lightweight horizontal bar chart rendered on the server. Each row shows
 * its label and value as text, so the chart is readable without colour or
 * client JavaScript.
 */
export function QualityBarChart({
  id,
  title,
  description,
  rows,
  formatValue = (value) => String(value),
}: {
  id: string;
  title: string;
  description?: string;
  rows: QualityBarRow[];
  formatValue?: (value: number) => string;
}) {
  const max = Math.max(1, ...rows.map((row) => row.value ?? 0));
  return (
    <section aria-labelledby={id} className="rounded-xl border border-border bg-surface p-4">
      <h3 id={id} className="font-heading text-base font-semibold text-ink">
        {title}
      </h3>
      {description ? (
        <p className="mt-1 text-xs text-ink-muted">{description}</p>
      ) : null}
      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-ink-muted">No data in this range.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {rows.map((row) => {
            const width =
              row.value === null ? 0 : Math.min(100, (row.value / max) * 100);
            return (
              <li key={row.label}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate text-ink">{row.label}</span>
                  <span className="shrink-0 tabular-nums text-ink-muted">
                    {row.value === null ? "Not enough data" : formatValue(row.value)}
                  </span>
                </div>
                <div
                  aria-hidden="true"
                  className="mt-1 h-2 w-full overflow-hidden rounded-full bg-surface-subtle"
                >
                  <div
                    className="h-full rounded-full bg-brand"
                    style={{ width: `${width}%` }}
                  />
                </div>
                {row.detail ? (
                  <p className="mt-1 text-xs text-ink-muted">{row.detail}</p>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
