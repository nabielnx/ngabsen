"use client";

import dynamic from "next/dynamic";

/** Dimuat hanya di browser: menjaga exceljs keluar dari bundle server (batas ukuran Worker). */
export const TombolEksporLazy = dynamic(() => import("./tombol-ekspor").then((m) => m.TombolEkspor), {
  ssr: false,
  loading: () => <span className="h-11 w-36" />,
});
