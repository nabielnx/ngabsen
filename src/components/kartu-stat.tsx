import { cn } from "@/lib/utils";

export type ItemStat = { label: string; nilai: string | number; warna?: string };

/** Deretan angka ringkasan (Hadir, Telat, Alpa, Libur) rata tengah. */
export function KartuStat({ items, kecil = false, className }: { items: ItemStat[]; kecil?: boolean; className?: string }) {
  return (
    <section className={cn("grid grid-cols-4 gap-2 border-y-[1.5px] border-border py-3 text-center", className)}>
      {items.map((k) => (
        <div key={k.label}>
          <p className={cn("font-extrabold tabular-nums", kecil ? "text-2xl md:text-3xl" : "text-2xl md:text-3xl", k.warna)}>{k.nilai}</p>
          <p className="text-xs font-medium text-muted-foreground md:text-sm">{k.label}</p>
        </div>
      ))}
    </section>
  );
}
