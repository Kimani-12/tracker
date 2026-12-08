export function StudentRouteFallback({ label }: { label: string }) {
  return (
    <div role="status" aria-busy="true" className="space-y-4">
      <span className="sr-only">Loading {label}</span>
      <div className="h-4 w-44 animate-pulse rounded bg-slate-200" />
      <div className="h-9 w-64 animate-pulse rounded bg-slate-200" />
      <div className="h-24 animate-pulse rounded-2xl bg-slate-100" />
      <div className="h-48 animate-pulse rounded-2xl bg-slate-100" />
    </div>
  );
}
