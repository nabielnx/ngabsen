"use client";

import { useEffect, useState } from "react";
import { formatJamDetik } from "@/lib/waktu";

/** Jam berjalan berdasarkan waktu SERVER (offset dihitung saat halaman dimuat), zona WIB. */
export function JamServer({ serverNowMs }: { serverNowMs: number }) {
  const [sekarang, setSekarang] = useState<Date | null>(null);

  useEffect(() => {
    const offset = serverNowMs - Date.now();
    const tick = () => setSekarang(new Date(Date.now() + offset));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [serverNowMs]);

  return (
    <span className="tabular-nums" suppressHydrationWarning>
      {sekarang ? formatJamDetik(sekarang) : formatJamDetik(new Date(serverNowMs))}
    </span>
  );
}
