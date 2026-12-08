"use client";

import { useState } from "react";
import { FileSpreadsheet } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { RekapEkspor } from "@/lib/rekap-ekspor";

export function TombolEkspor({ bulan }: { bulan: string }) {
  const [proses, setProses] = useState(false);

  async function ekspor() {
    setProses(true);
    try {
      const res = await fetch(`/api/admin/rekap?bulan=${bulan}`);
      if (!res.ok) throw new Error("Gagal mengambil data rekap");
      const data = (await res.json()) as RekapEkspor;
      const { buatExcelRekap } = await import("@/lib/excel");
      const blob = await buatExcelRekap(data);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `rekap-absensi-${bulan}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Gagal membuat Excel");
    } finally {
      setProses(false);
    }
  }

  return (
    <Button onClick={ekspor} disabled={proses} className="bg-masuk text-white hover:bg-masuk-hover">
      <FileSpreadsheet /> {proses ? "Membuat Excel…" : "Ekspor Excel"}
    </Button>
  );
}
