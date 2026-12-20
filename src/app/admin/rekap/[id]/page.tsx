import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { PilihBulan } from "@/components/pilih-bulan";
import { requireAdmin } from "@/lib/auth";
import { ambilRekap } from "@/lib/data";
import { formatDurasi } from "@/lib/rekap";
import { bulanDariParam, tanggalDalamBulan, tanggalJakarta } from "@/lib/waktu";
import { RekapDetailList } from "./rekap-detail-list";

export default async function RekapDetailPage({ params, searchParams }: PageProps<"/admin/rekap/[id]">) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { bulan, bulanIni } = bulanDariParam(sp.bulan);
  const [, [data]] = await Promise.all([
    requireAdmin(),
    ambilRekap({ tanggalList: tanggalDalamBulan(bulan), userId: id }),
  ]);
  if (!data) notFound();
  const r = data.ringkasan;
  const hariIni = tanggalJakarta();
  const hari = data.hari.filter((h) => h.tanggal <= hariIni && h.status !== "mendatang" && h.status !== "belum_mulai");

  return (
    <div className="flex flex-col gap-5">
      <Link
        href={`/admin/rekap?bulan=${bulan}`}
        className="inline-flex min-h-10 w-fit items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
      >
        <ChevronLeft className="size-4" aria-hidden="true" /> Rekap bulanan
      </Link>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold">
            {data.profil.nama}
            {!data.profil.aktif && <span className="ml-1.5 text-sm font-normal text-muted-foreground">(nonaktif)</span>}
          </h1>
          <p className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-sm tabular-nums text-muted-foreground">
            <span className="font-semibold text-foreground">Hadir {r.hadir} hari</span>
            {r.telat > 0 && <span>Telat {r.telat}× ({formatDurasi(r.totalTelatMenit)})</span>}
            {r.alpa > 0 && <span className="font-semibold text-alpa">Tanpa keterangan {r.alpa} hari</span>}
            {r.tidakAbsenPulang > 0 && <span className="font-semibold text-alpa">Lupa pulang {r.tidakAbsenPulang}×</span>}
            {r.libur + r.liburToko > 0 && <span>Izin {r.libur + r.liburToko} hari</span>}
            <span>Jam kerja {formatDurasi(r.totalMenitKerja)}</span>
          </p>
        </div>
        <PilihBulan bulan={bulan} basePath={`/admin/rekap/${id}`} bulanIni={bulanIni} />
      </div>

      <RekapDetailList userId={id} nama={data.profil.nama} hari={hari} />
    </div>
  );
}
