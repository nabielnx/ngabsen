export default function KaryawanLoading() {
  return (
    <main aria-busy="true" className="flex flex-col gap-5 p-4">
      <p className="sr-only">Memuat halaman…</p>
      <div className="pt-2">
        <div className="h-7 w-32 rounded-lg bg-secondary motion-safe:animate-pulse" />
        <div className="mt-2 h-4 w-44 rounded bg-secondary motion-safe:animate-pulse" />
      </div>
      <div className="divide-y divide-border">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="flex items-center justify-between py-3.5">
            <div className="h-4 w-28 rounded bg-secondary motion-safe:animate-pulse" />
            <div className="h-4 w-24 rounded bg-secondary motion-safe:animate-pulse" />
          </div>
        ))}
      </div>
    </main>
  );
}
