export default function AdminLoading() {
  return (
    <div aria-busy="true" className="flex flex-col gap-5">
      <p className="sr-only">Memuat data…</p>
      <div className="flex items-center justify-between gap-3">
        <div className="h-7 w-36 rounded-lg bg-secondary motion-safe:animate-pulse" />
        <div className="h-10 w-28 rounded-lg bg-secondary motion-safe:animate-pulse" />
      </div>
      <div className="divide-y divide-border">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="flex items-center gap-3 py-4">
            <div className="size-10 shrink-0 rounded-full bg-secondary motion-safe:animate-pulse md:size-12" />
            <div className="flex flex-1 flex-col gap-2">
              <div className="h-4 w-40 rounded bg-secondary motion-safe:animate-pulse" />
              <div className="h-3.5 w-28 rounded bg-secondary motion-safe:animate-pulse" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
