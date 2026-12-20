import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { KartuStat } from "@/components/kartu-stat";
import { PilihTanggal } from "@/components/pilih-tanggal";
import { requireAdmin } from "@/lib/auth";
import { ambilRekap } from "@/lib/data";
import type { StatusHari } from "@/lib/rekap";
import { tambahHari, tanggalDariParam } from "@/lib/waktu";
import { BarisKaryawan } from "./baris-karyawan";

export const metadata = { title: "Hari ini · Admin" };

const POLA_SHIFT1 = /shift\s*1/i;
const POLA_SHIFT2 = /shift\s*2/i;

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

  const adaIzin = (b: (typeof data)[number]) => b.h.status === "libur" || b.h.status === "libur_toko";
  const izin = data.filter(adaIzin);
  const bekerja = data.filter((b) => !adaIzin(b));
  const pilihShift = (b: (typeof data)[number], pola: RegExp) =>
    (b.h.aktivitas ?? []).some((a) => pola.test(a.nama_aktivitas));
  const shift1 = bekerja.filter((b) => pilihShift(b, POLA_SHIFT1));
  const shift2 = bekerja.filter((b) => !pilihShift(b, POLA_SHIFT1) && pilihShift(b, POLA_SHIFT2));
  const lainnya = bekerja.filter((b) => !pilihShift(b, POLA_SHIFT1) && !pilihShift(b, POLA_SHIFT2));

  const kolom = [
    { kunci: "lainnya", judul: "Belum pilih shift", jam: null, daftar: lainnya },
    { kunci: "shift1", judul: "Istirahat Shift 1", jam: "12:00 - 13:00", daftar: shift1 },
    { kunci: "shift2", judul: "Istirahat Shift 2", jam: "13:00 - 14:00", daftar: shift2 },
  ];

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
          { label: "Belum absen", nilai: hitung("alpa", "belum_absen"), warna: "text-alpa" },
          { label: "Izin", nilai: hitung("libur", "libur_toko"), warna: "text-libur" },
        ]}
      />

      {data.length === 0 ? (
        <p className="py-3 text-sm text-muted-foreground">
          Belum ada karyawan. <Link href="/admin/karyawan" className="underline">Tambah karyawan</Link>
        </p>
      ) : (
        <div className="flex flex-col gap-8">
          <div className="grid grid-cols-1 gap-x-6 gap-y-6 md:grid-cols-3 md:divide-x-[1.5px]">
            {kolom.map((k, i) => (
              <section key={k.kunci} aria-label={k.judul} className={i > 0 ? "md:pl-6" : undefined}>
                <div className="flex items-baseline justify-between gap-2 border-b-[1.5px] pb-2">
                  <h2 className="font-bold">{k.judul}</h2>
                  <span className="text-sm tabular-nums text-muted-foreground">
                    {k.jam && <>{k.jam} · </>}
                    <span className="font-semibold text-foreground">{k.daftar.length}</span>
                  </span>
                </div>
                {k.daftar.length === 0 ? (
                  <p className="py-3 text-sm text-muted-foreground">
                    {k.kunci === "lainnya" ? "Semua sudah pilih shift." : "Belum ada yang pilih."}
                  </p>
                ) : (
                  <ul className="divide-y divide-border">
                    {k.daftar.map(({ profil, h }) => (
                      <BarisKaryawan key={profil.id} profil={profil} h={h} tanggal={tanggal} />
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>

          {izin.length > 0 && (
            <section aria-label="Izin dan libur">
              <div className="flex items-baseline justify-between gap-2 border-b-[1.5px] pb-2">
                <h2 className="font-bold">Izin dan libur</h2>
                <span className="text-sm font-semibold tabular-nums">{izin.length}</span>
              </div>
              <ul className="grid grid-cols-1 gap-x-6 divide-y divide-border md:grid-cols-3 md:divide-y-0">
                {izin.map(({ profil, h }) => (
                  <BarisKaryawan key={profil.id} profil={profil} h={h} tanggal={tanggal} />
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </>
  );
}
