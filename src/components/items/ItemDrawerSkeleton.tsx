// Placeholder for the drawer body while the full item loads.
export function ItemDrawerSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-6" aria-busy="true" aria-label="Loading item">
      <div className="flex flex-col gap-2">
        <div className="h-4 w-24 rounded bg-muted" />
        <div className="h-4 w-3/4 rounded bg-muted" />
      </div>
      <div className="flex flex-col gap-2">
        <div className="h-4 w-20 rounded bg-muted" />
        <div className="h-40 rounded-lg bg-muted" />
      </div>
      <div className="flex gap-2">
        <div className="h-5 w-14 rounded bg-muted" />
        <div className="h-5 w-14 rounded bg-muted" />
        <div className="h-5 w-14 rounded bg-muted" />
      </div>
    </div>
  );
}
