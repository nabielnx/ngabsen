import { requireUser } from "@/lib/auth";
import { ambilRekap } from "@/lib/data";
import { formatDurasi, formatRentangJam } from "@/lib/rekap";
import { formatJam, bulanDariParam, formatTanggalPendek, namaHari, tanggalDalamBulan } from "@/lib/waktu";
import { KartuStat } from "@/components/kartu-stat";
import { PilihBulan } from "@/components/pilih-bulan";
import { StatusBadge } from "@/components/status-badge";

export const metadata = { title: "Riwayat · Absensi Toko" };

export default async function RiwayatPage({ searchParams }: PageProps<"/riwayat">) {
  const profil = await requireUser();
  const { bulan, bulanIni } = bulanDariParam((await searchParams).bulan);
  const [data] = await ambilRekap({ tanggalList: tanggalDalamBulan(bulan), userId: profil.id });
  const hari = (data?.hari ?? [])
    .filter((h) => h.status !== "mendatang" && h.status !== "belum_mulai")
    .reverse();
  const r = data?.ringkasan;

  return (
    <main className="flex flex-col gap-4 p-4">
      <h1 className="pt-2 text-xl font-bold">Riwayat Absen</h1>
      <PilihBulan bulan={bulan} basePath="/riwayat" bulanIni={bulanIni} />

      {r && (
        <KartuStat
          items={[
            { label: "Hadir", nilai: r.hadir, warna: "text-masuk" },
            { label: "Telat", nilai: r.telat, warna: "text-telat" },
            { label: "Alpa", nilai: r.alpa, warna: "text-alpa" },
            { label: "Libur", nilai: r.libur + r.liburToko, warna: "text-libur" },
          ]}
        />
      )}
      {r && r.totalTelatMenit > 0 && (
        <p className="text-center text-sm text-muted-foreground">Total telat bulan ini: {formatDurasi(r.totalTelatMenit)}</p>
      )}

      <ul className="flex flex-col divide-y-[1.5px]">
        {hari.length === 0 && <li className="py-3 text-sm text-muted-foreground">Belum ada data.</li>}
        {hari.map((h) => (
          <li key={h.tanggal} className="flex items-center justify-between gap-3 py-3">
            <div>
              <p className="font-semibold">{formatTanggalPendek(h.tanggal)}</p>
              <p className="text-sm text-muted-foreground">{namaHari(h.tanggal)}</p>
            </div>
            <div className="flex flex-col items-end gap-1">
              <StatusBadge status={h.status} telatMenit={h.absen?.telat_menit} />
              {h.absen ? (
                <p className="text-sm tabular-nums text-muted-foreground">{formatRentangJam(h)}</p>
              ) : h.keterangan ? (
                <p className="max-w-40 truncate text-sm text-muted-foreground">{h.keterangan}</p>
              ) : null}
              {(h.aktivitas ?? []).map((act) => (
                <p key={act.id} className="text-xs tabular-nums text-muted-foreground">
                  {act.nama_aktivitas} {formatJam(act.jam_mulai)}-{act.jam_selesai ? formatJam(act.jam_selesai) : "…"}
                  {act.telat_kembali_menit > 0 && (
                    <span className="ml-1 font-semibold text-alpa">(+{act.telat_kembali_menit} mnt)</span>
                  )}
                </p>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
