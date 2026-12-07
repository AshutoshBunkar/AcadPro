export function CardGridSkeleton({ count = 6, height = 140 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="rounded-2xl bg-nav-surface border border-nav-line p-4 space-y-3 animate-pulse"
        >
          <div
            className="w-full rounded-xl bg-nav-subtle"
            style={{ height: `${height}px` }}
          />
          <div className="h-4 w-3/4 bg-nav-subtle rounded-md" />
          <div className="h-3 w-1/2 bg-nav-subtle rounded-md" />
        </div>
      ))}
    </div>
  );
}

export function RowsSkeleton({ count = 5, height = 64 }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="rounded-2xl bg-nav-surface border border-nav-line p-4 flex items-center justify-between animate-pulse"
          style={{ minHeight: `${height}px` }}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-nav-subtle" />
            <div className="space-y-1.5">
              <div className="h-4 w-24 sm:w-40 bg-nav-subtle rounded" />
              <div className="h-3 w-28 bg-nav-subtle rounded" />
            </div>
          </div>
          <div className="h-6 w-10 sm:w-20 bg-nav-subtle rounded-full" />
        </div>
      ))}
    </div>
  );
}
