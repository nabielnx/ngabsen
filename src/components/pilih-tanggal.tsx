"use client";

import { useState } from "react";
import { CalendarDays } from "lucide-react";
import { useRouter } from "next/navigation";
import { Kalender } from "@/components/kalender";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatRentangTanggal } from "@/lib/waktu";

/** Judul tanggal + ikon kalender; mengetuknya membuka kalender. */
export function PilihTanggal({ tanggal, max, basePath }: { tanggal: string; max: string; basePath: string }) {
  const router = useRouter();
  const [buka, setBuka] = useState(false);
  return (
    <Popover open={buka} onOpenChange={setBuka}>
      <PopoverTrigger
        aria-label="Pilih tanggal"
        className="flex items-center gap-2 rounded-lg px-2 py-1 hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
      >
        <h1 className="text-xl font-bold whitespace-nowrap">{formatRentangTanggal(tanggal, tanggal)}</h1>
        <CalendarDays className="size-5" />
      </PopoverTrigger>
      <PopoverContent>
        <Kalender
          nilai={tanggal}
          hariIni={max}
          onPilih={(t) => {
            setBuka(false);
            router.push(`${basePath}?tanggal=${t}`);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
