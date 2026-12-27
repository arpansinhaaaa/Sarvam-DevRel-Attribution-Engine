/**
 * Shared loading skeletons for workspace routes. Each route's loading.tsx
 * renders one of these so navigation shows a layout close to the page that
 * is about to appear instead of a blank screen.
 */

const MAX_WIDTH = {
  "5xl": "max-w-5xl",
  "6xl": "max-w-6xl",
} as const;

type MaxWidth = keyof typeof MAX_WIDTH;

function SkeletonCard() {
  return (
    <div className="h-24 rounded-xl border border-line bg-surface p-4">
      <div className="h-3 w-20 rounded bg-surface-subtle" />
      <div className="mt-3 h-7 w-16 rounded bg-surface-subtle" />
    </div>
  );
}

function SkeletonTable({ rows = 6 }: { rows?: number }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-4">
      <div className="h-4 w-40 rounded bg-surface-subtle" />
      <div className="mt-4 space-y-3">
        {Array.from({ length: rows }).map((_, index) => (
          <div key={index} className="h-8 rounded bg-surface-subtle" />
        ))}
      </div>
    </div>
  );
}

export function PageSkeleton({
  label,
  maxWidth = "6xl",
  cards = 4,
  cardColumns = "sm:grid-cols-3 lg:grid-cols-5",
  chart = false,
  table = false,
  tableRows = 6,
  sections = 0,
}: {
  label: string;
  maxWidth?: MaxWidth;
  cards?: number;
  cardColumns?: string;
  chart?: boolean;
  table?: boolean;
  tableRows?: number;
  sections?: number;
}) {
  return (
    <div
      role="status"
      aria-label={label}
      className={`${MAX_WIDTH[maxWidth]} animate-pulse space-y-8`}
    >
      <div className="space-y-3">
        <div className="h-8 w-56 rounded-lg bg-surface-subtle" />
        <div className="h-4 w-full max-w-2xl rounded bg-surface-subtle" />
      </div>
      {cards > 0 ? (
        <div className={`grid grid-cols-2 gap-3 ${cardColumns}`}>
          {Array.from({ length: cards }).map((_, index) => (
            <SkeletonCard key={index} />
          ))}
        </div>
      ) : null}
      {chart ? (
        <div className="h-64 rounded-xl border border-line bg-surface" />
      ) : null}
      {table ? <SkeletonTable rows={tableRows} /> : null}
      {sections > 0 ? (
        <div className="grid gap-6 lg:grid-cols-2">
          {Array.from({ length: sections }).map((_, index) => (
            <div
              key={index}
              className="h-56 rounded-xl border border-line bg-surface"
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

/**
 * Fallback for the overview metrics streamed inside a Suspense boundary.
 * Mirrors the developer outcomes, ambassador programme and chart sections.
 */
export function OverviewMetricsSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading overview metrics"
      className="animate-pulse space-y-8"
    >
      <section>
        <div className="h-4 w-40 rounded bg-surface-subtle" />
        <div className="mt-3 grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, index) => (
            <SkeletonCard key={index} />
          ))}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <SkeletonCard key={index} />
          ))}
        </div>
      </section>
      <section>
        <div className="h-4 w-44 rounded bg-surface-subtle" />
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, index) => (
            <SkeletonCard key={index} />
          ))}
        </div>
      </section>
      <div className="h-64 rounded-xl border border-line bg-surface" />
    </div>
  );
}
