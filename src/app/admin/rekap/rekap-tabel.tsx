"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Ringkasan } from "@/lib/rekap";
import { cn } from "@/lib/utils";

export type BarisRekapRingkas = {
  id: string;
  nama: string;
  aktif: boolean;
  ringkasan: Ringkasan;
};

type Filter = "semua" | "masalah";

const PER_HALAMAN = 20;

function adaMasalah(r: Ringkasan): boolean {
  return r.alpa > 0 || r.tidakAbsenPulang > 0;
}

const normal = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

export function RekapTabel({ bulan, baris }: { bulan: string; baris: BarisRekapRingkas[] }) {
  const [filter, setFilter] = useState<Filter>("semua");
  const [cari, setCari] = useState("");
  const [halaman, setHalaman] = useState(1);

  const jumlahMasalah = useMemo(() => baris.filter((b) => adaMasalah(b.ringkasan)).length, [baris]);

  const tersaring = useMemo(() => {
    const q = normal(cari);
    return baris.filter((b) => {
      if (filter === "masalah" && !adaMasalah(b.ringkasan)) return false;
      if (q && !normal(b.nama).includes(q)) return false;
      return true;
    });
  }, [baris, cari, filter]);

  const totalHalaman = Math.max(1, Math.ceil(tersaring.length / PER_HALAMAN));
  const halAktif = Math.min(halaman, totalHalaman);
  const awal = (halAktif - 1) * PER_HALAMAN;
  const tampil = tersaring.slice(awal, awal + PER_HALAMAN);

  function ubahFilter(f: Filter) {
    setFilter(f);
    setHalaman(1);
  }

  function ubahCari(v: string) {
    setCari(v);
    setHalaman(1);
  }

  if (baris.length === 0) {
    return (
      <div className="border-t-[1.5px] border-border py-8 text-center">
        <p className="font-semibold">Belum ada karyawan pada bulan ini.</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Tambahkan karyawan di menu{" "}
          <Link href="/admin/karyawan" className="font-semibold text-foreground underline underline-offset-4">
            Karyawan
          </Link>
          .
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 border-b-[1.5px] border-border sm:flex-row sm:items-end sm:justify-between">
        <div className="flex gap-5" role="group" aria-label="Filter rekap karyawan">
          <TabFilter aktif={filter === "semua"} onClick={() => ubahFilter("semua")}>
            Semua <span className="tabular-nums text-muted-foreground">{baris.length}</span>
          </TabFilter>
          <TabFilter aktif={filter === "masalah"} onClick={() => ubahFilter("masalah")}>
            Alpa / lupa pulang <span className="tabular-nums text-muted-foreground">{jumlahMasalah}</span>
          </TabFilter>
        </div>

        <div className="relative pb-2 sm:w-56">
          <Search className="pointer-events-none absolute top-3 left-3 size-4 text-muted-foreground" aria-hidden="true" />
          <Input
            type="search"
            value={cari}
            onChange={(e) => ubahCari(e.target.value)}
            placeholder="Cari nama…"
            aria-label="Cari nama karyawan"
            className="h-10 pl-9 text-sm"
          />
        </div>
      </div>

      {tersaring.length === 0 ? (
        <div className="py-8 text-center">
          <p className="font-semibold">
            {filter === "masalah" && !cari
              ? "Tidak ada alpa atau lupa pulang bulan ini."
              : "Nama karyawan tidak ditemukan."}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-3"
            onClick={() => { ubahFilter("semua"); ubahCari(""); }}
          >
            Tampilkan semua
          </Button>
        </div>
      ) : (
        <>
          {/* Tabel 5 kolom sederhana untuk tablet & desktop */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-base">
              <thead>
                <tr className="border-b-[1.5px] border-foreground text-left text-sm font-bold text-muted-foreground">
                  <th scope="col" className="py-3 pr-4">Karyawan</th>
                  <th scope="col" className="px-4 py-3 text-right">Hadir</th>
                  <th scope="col" className="px-4 py-3 text-right">Alpa</th>
                  <th scope="col" className="px-4 py-3 text-right">Libur</th>
                  <th scope="col" className="w-10 py-3"><span className="sr-only">Detail</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {tampil.map(({ id, nama, aktif, ringkasan: r }) => {
                  const href = `/admin/rekap/${id}?bulan=${bulan}`;
                  const totalLibur = r.libur + r.liburToko;
                  return (
                    <tr key={id} className="hover:bg-muted">
                      <td className="py-3.5 pr-4">
                        <Link
                          href={href}
                          className="font-semibold text-foreground underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                        >
                          {nama}
                        </Link>
                        {!aktif && <span className="ml-1.5 text-sm text-muted-foreground">(nonaktif)</span>}
                        {(r.tidakAbsenPulang > 0 || r.pulangCepat > 0) && (
                          <p className="mt-0.5 flex flex-wrap gap-x-2 text-sm">
                            {r.tidakAbsenPulang > 0 && (
                              <span className="font-semibold text-alpa">Lupa absen pulang {r.tidakAbsenPulang}×</span>
                            )}
                            {r.pulangCepat > 0 && (
                              <span className="text-muted-foreground">Pulang cepat {r.pulangCepat}×</span>
                            )}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold tabular-nums">
                        {r.hadir} hari
                      </td>
                      <td className={cn("px-4 py-3.5 text-right tabular-nums", r.alpa > 0 ? "font-bold text-alpa" : "text-muted-foreground")}>
                        {r.alpa > 0 ? `${r.alpa} hari` : "–"}
                      </td>
                      <td className={cn("px-4 py-3.5 text-right tabular-nums", totalLibur > 0 ? "text-foreground" : "text-muted-foreground")}>
                        {totalLibur > 0 ? `${totalLibur} hari` : "–"}
                      </td>
                      <td className="py-3.5 text-right">
                        <Link
                          href={href}
                          aria-label={`Detail ${nama}`}
                          className="inline-flex size-10 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                        >
                          <ChevronRight className="size-5" aria-hidden="true" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Daftar ringkas untuk HP */}
          <ul className="divide-y divide-border md:hidden">
            {tampil.map(({ id, nama, aktif, ringkasan: r }) => {
              const totalLibur = r.libur + r.liburToko;
              const catatanKosong = r.alpa === 0 && totalLibur === 0 && r.tidakAbsenPulang === 0 && r.pulangCepat === 0;
              return (
                <li key={id}>
                  <Link
                    href={`/admin/rekap/${id}?bulan=${bulan}`}
                    className="block py-3 hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="min-w-0 truncate font-semibold">
                        {nama}
                        {!aktif && <span className="ml-1 text-xs font-normal text-muted-foreground">(nonaktif)</span>}
                      </p>
                      <span className="flex shrink-0 items-center gap-1 text-sm font-bold tabular-nums">
                        {r.hadir} hari
                        <ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" />
                      </span>
                    </div>

                    <p className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs tabular-nums text-muted-foreground">
                      {catatanKosong && <span>Hadir penuh</span>}
                      {r.alpa > 0 && <span className="font-bold text-alpa">Alpa {r.alpa}</span>}
                      {r.tidakAbsenPulang > 0 && <span className="font-bold text-alpa">Lupa pulang {r.tidakAbsenPulang}×</span>}
                      {totalLibur > 0 && <span>Libur {totalLibur}</span>}
                      {r.pulangCepat > 0 && <span>Pulang cepat {r.pulangCepat}×</span>}
                    </p>
                  </Link>
                </li>
              );
            })}
          </ul>

          {totalHalaman > 1 && (
            <nav
              aria-label="Navigasi halaman rekap"
              className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3 text-sm"
            >
              <p className="tabular-nums text-muted-foreground">
                {awal + 1}–{Math.min(awal + PER_HALAMAN, tersaring.length)} dari {tersaring.length} karyawan
              </p>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="min-h-11 px-3"
                  disabled={halAktif <= 1}
                  onClick={() => setHalaman(halAktif - 1)}
                >
                  <ChevronLeft className="size-4" aria-hidden="true" /> Sebelumnya
                </Button>
                <span className="min-w-12 text-center font-semibold tabular-nums">
                  {halAktif} / {totalHalaman}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="min-h-11 px-3"
                  disabled={halAktif >= totalHalaman}
                  onClick={() => setHalaman(halAktif + 1)}
                >
                  Berikutnya <ChevronRight className="size-4" aria-hidden="true" />
                </Button>
              </div>
            </nav>
          )}
        </>
      )}
    </div>
  );
}

function TabFilter({ aktif, onClick, children }: { aktif: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={aktif}
      onClick={onClick}
      className={cn(
        "-mb-[1.5px] flex min-h-11 items-center gap-1.5 border-b-2 pb-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-ring",
        aktif ? "border-foreground text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}
