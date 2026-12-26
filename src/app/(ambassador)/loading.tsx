export default function AmbassadorLoading() {
  return (
    <div
      className="animate-pulse space-y-8"
      role="status"
      aria-label="Loading ambassador workspace"
    >
      <div className="space-y-3">
        <div className="h-8 w-48 rounded-lg bg-border" />
        <div className="h-4 w-72 rounded bg-border" />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="h-24 rounded-[20px] border border-border bg-surface p-4"
          >
            <div className="h-3 w-20 rounded bg-border" />
            <div className="mt-3 h-7 w-12 rounded bg-border" />
          </div>
        ))}
      </div>
      <div className="h-48 rounded-[20px] border border-border bg-surface" />
    </div>
  );
}
