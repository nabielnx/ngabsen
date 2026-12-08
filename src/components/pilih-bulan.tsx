"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { geserBulan } from "@/components/kalender";
import { cn } from "@/lib/utils";
import { NAMA_BULAN, formatBulan } from "@/lib/waktu";

/** Navigasi bulan (?bulan=YYYY-MM): panah kiri/kanan + ikon kalender untuk lompat ke bulan mana pun. */
export function PilihBulan({ bulan, basePath, bulanIni }: { bulan: string; basePath: string; bulanIni: string }) {
  const router = useRouter();
  const [buka, setBuka] = useState(false);
  const [tahun, setTahun] = useState(Number(bulan.slice(0, 4)));
  const berikut = geserBulan(bulan, 1);
  const tahunIni = Number(bulanIni.slice(0, 4));

  return (
    <div className="flex items-center justify-between gap-2">
      <Link href={`${basePath}?bulan=${geserBulan(bulan, -1)}`} className={buttonVariants({ variant: "ghost", size: "icon-lg" })} aria-label="Bulan sebelumnya">
        <ChevronLeft />
      </Link>

      <Popover open={buka} onOpenChange={(b) => { setBuka(b); if (b) setTahun(Number(bulan.slice(0, 4))); }}>
        <PopoverTrigger
          aria-label="Pilih bulan"
          className="flex items-center gap-2 rounded-lg px-2 py-1 font-semibold hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
        >
          {formatBulan(bulan)}
          <CalendarDays className="size-5" />
        </PopoverTrigger>
        <PopoverContent className="w-[19rem]">
          <div className="mb-2 flex items-center justify-between">
            <Button variant="ghost" size="icon-sm" aria-label="Tahun sebelumnya" onClick={() => setTahun(tahun - 1)}><ChevronLeft /></Button>
            <p className="font-bold">{tahun}</p>
            <Button variant="ghost" size="icon-sm" aria-label="Tahun berikutnya" disabled={tahun >= tahunIni} onClick={() => setTahun(tahun + 1)}><ChevronRight /></Button>
          </div>
          <div className="grid grid-cols-3 gap-1">
            {NAMA_BULAN.map((nama, i) => {
              const b = `${tahun}-${String(i + 1).padStart(2, "0")}`;
              const terpilih = b === bulan;
              return (
                <button
                  key={b}
                  type="button"
                  disabled={b > bulanIni}
                  onClick={() => { setBuka(false); router.push(`${basePath}?bulan=${b}`); }}
                  className={cn(
                    "h-11 rounded-full text-sm font-medium focus-visible:outline-2 focus-visible:outline-ring",
                    terpilih ? "bg-primary font-bold text-primary-foreground" : b > bulanIni ? "text-input" : "hover:bg-muted",
                    !terpilih && b === bulanIni && "border-[1.5px] border-foreground font-bold",
                  )}
                >
                  {nama.slice(0, 3)}
                </button>
              );
            })}
          </div>
        </PopoverContent>
      </Popover>

      {berikut <= bulanIni ? (
        <Link href={`${basePath}?bulan=${berikut}`} className={buttonVariants({ variant: "ghost", size: "icon-lg" })} aria-label="Bulan berikutnya">
          <ChevronRight />
        </Link>
      ) : (
        <span className="size-11" />
      )}
    </div>
  );
}

export { geserBulan };
