"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { NAMA_BULAN, hariKe, tanggalDalamBulan } from "@/lib/waktu";

const HARI = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

function geserBulan(bulan: string, n: number): string {
  const [y, m] = bulan.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7);
}

type Props = {
  /** Tanggal terpilih "YYYY-MM-DD". */
  nilai: string;
  /** Hari ini (ditandai) — tanggal setelahnya tidak bisa dipilih. */
  hariIni: string;
  onPilih: (tanggal: string) => void;
};

/** Kalender bulanan (Senin di kiri), monokrom: terpilih = lingkaran hitam, hari ini = cincin. */
export function Kalender({ nilai, hariIni, onPilih }: Props) {
  const [bulan, setBulan] = useState(nilai.slice(0, 7));
  const tanggal = tanggalDalamBulan(bulan);
  const kosongAwal = (hariKe(tanggal[0]) + 6) % 7; // Senin = 0
  const bisaMaju = geserBulan(bulan, 1) <= hariIni.slice(0, 7);
  const [y, m] = bulan.split("-").map(Number);

  return (
    <div className="w-[19rem]">
      <div className="mb-2 flex items-center justify-between">
        <Button variant="ghost" size="icon-sm" aria-label="Bulan sebelumnya" onClick={() => setBulan(geserBulan(bulan, -1))}>
          <ChevronLeft />
        </Button>
        <p className="font-bold" aria-live="polite">{NAMA_BULAN[m - 1]} {y}</p>
        <Button variant="ghost" size="icon-sm" aria-label="Bulan berikutnya" disabled={!bisaMaju} onClick={() => setBulan(geserBulan(bulan, 1))}>
          <ChevronRight />
        </Button>
      </div>

      <div className="grid grid-cols-7 text-center text-xs font-semibold text-muted-foreground">
        {HARI.map((h) => <span key={h} className="py-1">{h}</span>)}
      </div>
      <div className="grid grid-cols-7 gap-y-1">
        {Array.from({ length: kosongAwal }, (_, i) => <span key={`k${i}`} />)}
        {tanggal.map((t) => {
          const terpilih = t === nilai;
          const mendatang = t > hariIni;
          return (
            <button
              key={t}
              type="button"
              disabled={mendatang}
              onClick={() => onPilih(t)}
              aria-label={t}
              aria-pressed={terpilih}
              className={cn(
                "mx-auto grid size-10 place-items-center rounded-full text-sm font-medium tabular-nums",
                "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
                terpilih
                  ? "bg-primary font-bold text-primary-foreground"
                  : mendatang
                    ? "text-input"
                    : "hover:bg-muted",
                !terpilih && t === hariIni && "border-[1.5px] border-foreground font-bold",
              )}
            >
              {Number(t.slice(8))}
            </button>
          );
        })}
      </div>

      {nilai !== hariIni && (
        <Button variant="outline" size="sm" className="mt-3 w-full" onClick={() => onPilih(hariIni)}>
          Hari ini
        </Button>
      )}
    </div>
  );
}

export { geserBulan };
