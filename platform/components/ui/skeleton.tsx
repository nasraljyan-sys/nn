/**
 * Placeholders in the shape of what is coming — never a spinner (design system §4.1).
 * `label` is read once by screen readers; the grey blocks themselves are hidden from them.
 */
export function Skeleton({ className = 'h-4 w-full' }: { className?: string }) {
  return <span aria-hidden="true" className={`block animate-pulse rounded-chip bg-line-soft ${className}`} />;
}

export function SkeletonCard({ label, rows = 3 }: { label: string; rows?: number }) {
  return (
    <div role="status" className="flex flex-col gap-4 rounded-card bg-surface p-5 ring-1 ring-line">
      <span className="sr-only">{label}</span>
      <Skeleton className="h-6 w-40" />
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex items-center gap-4">
          <Skeleton className="h-11 w-8" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-1/3" />
          </div>
          <Skeleton className="h-6 w-16" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonStat({ label }: { label: string }) {
  return (
    <div role="status" className="flex flex-col gap-3 rounded-card bg-surface p-5 ring-1 ring-line">
      <span className="sr-only">{label}</span>
      <Skeleton className="h-3 w-24" />
      <Skeleton className="h-8 w-32" />
    </div>
  );
}
