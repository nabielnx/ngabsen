import { PilihBulan } from "@/components/pilih-bulan";
import { requireAdmin } from "@/lib/auth";
import { ambilRekap } from "@/lib/data";
import { bulanDariParam, formatTanggalPendek, tanggalDalamBulan, tanggalJakarta } from "@/lib/waktu";
import { RekapTabel } from "./rekap-tabel";
import { TombolEksporLazy as TombolEkspor } from "./tombol-ekspor-lazy";

export const metadata = { title: "Rekap bulanan · Admin" };

export default async function RekapPage({ searchParams }: PageProps<"/admin/rekap">) {
  const { bulan, bulanIni } = bulanDariParam((await searchParams).bulan);
  const tanggalList = tanggalDalamBulan(bulan);
  const [, baris] = await Promise.all([requireAdmin(), ambilRekap({ tanggalList })]);
  const hariIni = tanggalJakarta();
  const periode =
    bulan === bulanIni
      ? `Rekap 1 s/d ${formatTanggalPendek(hariIni)}`
      : `Rekap ${formatTanggalPendek(tanggalList[0])} s/d ${formatTanggalPendek(tanggalList[tanggalList.length - 1])}`;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h1 className="text-xl font-bold">Rekap</h1>
            <PilihBulan bulan={bulan} basePath="/admin/rekap" bulanIni={bulanIni} />
          </div>
          <p className="text-sm text-muted-foreground">{periode}</p>
        </div>
        <TombolEkspor bulan={bulan} />
      </div>

      <RekapTabel
        bulan={bulan}
        baris={baris.map((b) => ({
          id: b.profil.id,
          nama: b.profil.nama,
          aktif: b.profil.aktif,
          ringkasan: b.ringkasan,
        }))}
      />
    </div>
  );
}
