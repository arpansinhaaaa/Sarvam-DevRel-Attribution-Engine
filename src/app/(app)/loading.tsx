export default function AppLoading() {
  return (
    <div className="max-w-6xl animate-pulse space-y-8">
      <div className="space-y-3">
        <div className="h-8 w-56 rounded-lg bg-neutral-200" />
        <div className="h-4 w-full max-w-2xl rounded bg-neutral-200" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, index) => (
          <div
            key={index}
            className="h-24 rounded-xl border border-neutral-200 bg-white p-4"
          >
            <div className="h-3 w-20 rounded bg-neutral-200" />
            <div className="mt-3 h-7 w-16 rounded bg-neutral-200" />
          </div>
        ))}
      </div>
      <div className="h-64 rounded-xl border border-neutral-200 bg-white" />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="h-56 rounded-xl border border-neutral-200 bg-white" />
        <div className="h-56 rounded-xl border border-neutral-200 bg-white" />
      </div>
    </div>
  );
}
