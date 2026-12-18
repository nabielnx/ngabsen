import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { buttonVariants } from "@/components/ui/button";
import { FotoAbsen } from "@/components/foto-absen";
import { KartuStat } from "@/components/kartu-stat";
import { PilihTanggal } from "@/components/pilih-tanggal";
import { StatusBadge } from "@/components/status-badge";
import { requireAdmin } from "@/lib/auth";
import { ambilRekap } from "@/lib/data";
import { formatRentangJam, type StatusHari } from "@/lib/rekap";
import { formatJam, tambahHari, tanggalDariParam } from "@/lib/waktu";
import { KoreksiDialog } from "./koreksi-dialog";

export const metadata = { title: "Hari ini · Admin" };

export default async function AdminHarianPage({ searchParams }: PageProps<"/admin">) {
  const { tanggal, hariIni } = tanggalDariParam((await searchParams).tanggal);
  const [, baris] = await Promise.all([
    requireAdmin(),
    ambilRekap({ tanggalList: [tanggal], sertakanNonaktif: false }),
  ]);
  const data = baris
    .map((b) => ({ ...b, h: b.hari[0] }))
    .filter((b) => b.h.status !== "belum_mulai" && b.h.status !== "nonaktif");

  const hitung = (...status: StatusHari[]) => data.filter((b) => status.includes(b.h.status)).length;

  const kelompokShift = (pola: RegExp) =>
    data.flatMap((b) => {
      const act = (b.h.aktivitas ?? []).find((a) => pola.test(a.nama_aktivitas));
      return act ? [{ nama: b.profil.nama, act }] : [];
    });
  const shift1 = kelompokShift(/shift\s*1/i);
  const shift2 = kelompokShift(/shift\s*2/i);

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <Link href={`/admin?tanggal=${tambahHari(tanggal, -1)}`} className={buttonVariants({ variant: "ghost", size: "icon-lg" })} aria-label="Hari sebelumnya">
          <ChevronLeft aria-hidden="true" />
        </Link>
        <PilihTanggal tanggal={tanggal} max={hariIni} basePath="/admin" />
        {tanggal < hariIni ? (
          <Link href={`/admin?tanggal=${tambahHari(tanggal, 1)}`} className={buttonVariants({ variant: "ghost", size: "icon-lg" })} aria-label="Hari berikutnya">
            <ChevronRight aria-hidden="true" />
          </Link>
        ) : <span className="size-11" />}
      </div>

      <KartuStat
        kecil
        items={[
          { label: "Hadir", nilai: hitung("tepat_waktu", "telat"), warna: "text-masuk" },
          { label: "Telat", nilai: hitung("telat"), warna: "text-telat" },
          { label: tanggal === hariIni ? "Belum" : "Alpa", nilai: hitung("alpa", "belum_absen"), warna: "text-alpa" },
          { label: "Libur", nilai: hitung("libur", "libur_toko"), warna: "text-libur" },
        ]}
      />

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2" aria-label="Kelompok istirahat">
        {[
          { judul: "Istirahat Shift 1", jam: "12:00 - 13:00", daftar: shift1 },
          { judul: "Istirahat Shift 2", jam: "13:00 - 14:00", daftar: shift2 },
        ].map((g) => (
          <div key={g.judul} className="rounded-xl border p-3.5">
            <div className="mb-2 flex items-baseline justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold">{g.judul}</h2>
                <p className="text-xs text-muted-foreground">{g.jam}</p>
              </div>
              <span className="text-xs font-semibold tabular-nums text-muted-foreground">{g.daftar.length} orang</span>
            </div>
            {g.daftar.length === 0 ? (
              <p className="text-xs text-muted-foreground">Belum ada yang pilih.</p>
            ) : (
              <ul className="flex flex-col gap-1.5 text-sm">
                {g.daftar.map(({ nama, act }) => (
                  <li key={act.id} className="flex items-center justify-between gap-2">
                    <span className="truncate font-medium">{nama}</span>
                    <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                      {formatJam(act.jam_mulai)}-{act.jam_selesai ? formatJam(act.jam_selesai) : "sedang keluar"}
                      {act.telat_kembali_menit > 0 && (
                        <span className="ml-1 font-semibold text-alpa">+{act.telat_kembali_menit}m</span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </section>

      <ul className="flex flex-col divide-y-[1.5px]">
        {data.length === 0 && (
          <li className="py-3 text-sm text-muted-foreground">
            Belum ada karyawan. <Link href="/admin/karyawan" className="underline">Tambah karyawan</Link>
          </li>
        )}
        {data.map(({ profil, h }) => {
          const a = h.absen;
          const aktivitas = h.aktivitas ?? [];
          return (
            <li key={profil.id} className="flex flex-col gap-2 py-3.5 md:py-4">
              <div className="flex items-center gap-3 md:gap-4">
                <Avatar nama={profil.nama} foto={profil.foto_profil} size="sm" className="md:size-12 md:text-sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-semibold md:text-lg">{profil.nama}</p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <StatusBadge status={h.status} telatMenit={a?.telat_menit} className="md:text-base" />
                    {a && <span className="text-sm tabular-nums text-muted-foreground md:text-base">{formatRentangJam(h)}</span>}
                    {h.pulangCepat && <span className="text-sm text-telat md:text-base">pulang cepat</span>}
                    {(a?.via_tablet_masuk || a?.via_tablet_pulang) && <span className="text-sm text-libur md:text-base">via tablet</span>}
                  </div>
                  {a?.catatan_admin && <p className="text-sm text-muted-foreground md:text-base">Dikoreksi: {a.catatan_admin}</p>}
                  {h.keterangan && <p className="text-sm text-muted-foreground md:text-base">{h.keterangan}</p>}
                </div>
                <FotoAbsen path={a?.foto_masuk ?? null} label="Masuk" nama={profil.nama} jam={a?.jam_masuk ? formatJam(a.jam_masuk) : null} viaTablet={a?.via_tablet_masuk} />
                <FotoAbsen path={a?.foto_pulang ?? null} label="Pulang" nama={profil.nama} jam={a?.jam_pulang ? formatJam(a.jam_pulang) : null} viaTablet={a?.via_tablet_pulang} />
                <KoreksiDialog userId={profil.id} nama={profil.nama} tanggal={tanggal} jamMasuk={a?.jam_masuk} jamPulang={a?.jam_pulang} />
              </div>
              {aktivitas.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pl-12 md:pl-16">
                  {aktivitas.map((act) => (
                    <div key={act.id} className="flex items-center gap-1.5 rounded-lg border bg-muted/40 px-2.5 py-1 text-xs md:text-sm">
                      <span className={act.jam_selesai ? "font-medium" : "font-semibold text-amber-800"}>
                        {act.jam_selesai ? act.nama_aktivitas : `Sedang ${act.nama_aktivitas}`}
                      </span>
                      <span className="tabular-nums text-muted-foreground">
                        {formatJam(act.jam_mulai)}-{act.jam_selesai ? formatJam(act.jam_selesai) : "…"}
                      </span>
                      {act.telat_kembali_menit > 0 && (
                        <span className="font-semibold text-alpa">+{act.telat_kembali_menit} mnt</span>
                      )}
                      <FotoAbsen path={act.foto_mulai ?? null} label={`Mulai ${act.nama_aktivitas}`} nama={profil.nama} jam={formatJam(act.jam_mulai)} viaTablet={act.via_tablet_mulai} />
                      {act.jam_selesai && (
                        <FotoAbsen path={act.foto_selesai ?? null} label={`Kembali ${act.nama_aktivitas}`} nama={profil.nama} jam={formatJam(act.jam_selesai)} viaTablet={act.via_tablet_selesai} />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
