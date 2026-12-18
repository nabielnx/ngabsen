"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FotoAbsen } from "@/components/foto-absen";
import { StatusBadge } from "@/components/status-badge";
import type { AbsenRekap, AktivitasRekap } from "@/lib/data";
import { RETENSI_FOTO_HARI } from "@/lib/foto";
import { formatDurasi, formatRentangJam, type HariRekap } from "@/lib/rekap";
import { cn } from "@/lib/utils";
import { formatJam, formatTanggalPendek, namaHari } from "@/lib/waktu";
import { KoreksiDialog } from "../../koreksi-dialog";

type Filter = "semua" | "perlu_cek";

const PER_HALAMAN = 10;

function hariPerluCek(h: HariRekap<AbsenRekap, AktivitasRekap>): boolean {
  return (
    h.status === "telat" ||
    h.status === "alpa" ||
    h.tidakAbsenPulang ||
    h.pulangCepat ||
    (h.aktivitas ?? []).some((a) => a.telat_kembali_menit > 0 || !a.jam_selesai)
  );
}

export function RekapDetailList({
  userId,
  nama,
  hari,
}: {
  userId: string;
  nama: string;
  hari: HariRekap<AbsenRekap, AktivitasRekap>[];
}) {
  const [filter, setFilter] = useState<Filter>("semua");
  const [halaman, setHalaman] = useState(1);

  const jumlahPerluCek = useMemo(() => hari.filter(hariPerluCek).length, [hari]);
  const tersaring = useMemo(
    () => (filter === "perlu_cek" ? hari.filter(hariPerluCek) : hari),
    [filter, hari],
  );
  const totalHalaman = Math.max(1, Math.ceil(tersaring.length / PER_HALAMAN));
  const halAktif = Math.min(halaman, totalHalaman);
  const awal = (halAktif - 1) * PER_HALAMAN;
  const tampil = tersaring.slice(awal, awal + PER_HALAMAN);

  function ubahFilter(f: Filter) {
    setFilter(f);
    setHalaman(1);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-5 border-b-[1.5px] border-border" role="group" aria-label="Filter riwayat harian">
        <button
          type="button"
          aria-pressed={filter === "semua"}
          onClick={() => ubahFilter("semua")}
          className={cn(
            "-mb-[1.5px] flex min-h-11 items-center gap-1.5 border-b-2 pb-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-ring",
            filter === "semua" ? "border-foreground text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
          )}
        >
          Semua hari <span className="tabular-nums text-muted-foreground">{hari.length}</span>
        </button>
        <button
          type="button"
          aria-pressed={filter === "perlu_cek"}
          onClick={() => ubahFilter("perlu_cek")}
          className={cn(
            "-mb-[1.5px] flex min-h-11 items-center gap-1.5 border-b-2 pb-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-ring",
            filter === "perlu_cek" ? "border-foreground text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
          )}
        >
          Perlu dicek <span className="tabular-nums text-muted-foreground">{jumlahPerluCek}</span>
        </button>
      </div>

      {tersaring.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">
          {filter === "perlu_cek" ? "Tidak ada hari yang perlu dicek pada bulan ini." : "Belum ada catatan pada bulan ini."}
        </p>
      ) : (
        <>
          <ul className="divide-y divide-border">
            {tampil.map((h) => (
              <li key={h.tanggal} className="flex flex-wrap items-center gap-3 py-3">
                <div className="w-16 shrink-0">
                  <p className="font-semibold">{formatTanggalPendek(h.tanggal)}</p>
                  <p className="text-xs text-muted-foreground">{namaHari(h.tanggal)}</p>
                </div>
                <div className="flex shrink-0 gap-1.5">
                  <FotoAbsen
                    path={h.absen?.foto_masuk ?? null}
                    label="Masuk"
                    nama={nama}
                    jam={h.absen?.jam_masuk ? formatJam(h.absen.jam_masuk) : null}
                    viaTablet={h.absen?.via_tablet_masuk}
                  />
                  <FotoAbsen
                    path={h.absen?.foto_pulang ?? null}
                    label="Pulang"
                    nama={nama}
                    jam={h.absen?.jam_pulang ? formatJam(h.absen.jam_pulang) : null}
                    viaTablet={h.absen?.via_tablet_pulang}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <StatusBadge status={h.status} telatMenit={h.absen?.telat_menit} />
                    {h.absen && (
                      <span className="text-sm tabular-nums text-muted-foreground">
                        {formatRentangJam(h)}
                      </span>
                    )}
                    {h.menitKerja != null && (
                      <span className="text-xs tabular-nums text-muted-foreground">
                        ({formatDurasi(h.menitKerja)})
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 flex flex-wrap gap-x-2 text-xs text-muted-foreground">
                    {h.pulangCepat && <span className="font-semibold text-foreground">Pulang cepat</span>}
                    {(h.absen?.via_tablet_masuk || h.absen?.via_tablet_pulang) && <span>via tablet</span>}
                    {h.keterangan && <span>{h.keterangan}</span>}
                    {h.absen?.catatan_admin && <span>Dikoreksi: {h.absen.catatan_admin}</span>}
                    {h.absen && !h.absen.foto_masuk && h.absen.foto_dihapus_at && (
                      <span>Foto dihapus otomatis (&gt;{RETENSI_FOTO_HARI} hari)</span>
                    )}
                  </div>
                  {(h.aktivitas ?? []).length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {(h.aktivitas ?? []).map((act) => (
                        <span key={act.id} className="inline-flex items-center gap-1.5 rounded-md border bg-muted/40 px-2 py-0.5 text-xs">
                          <span className="font-medium">{act.nama_aktivitas}</span>
                          <span className="tabular-nums text-muted-foreground">
                            {formatJam(act.jam_mulai)}-{act.jam_selesai ? formatJam(act.jam_selesai) : "…"}
                          </span>
                          {act.telat_kembali_menit > 0 && (
                            <span className="font-semibold text-alpa">+{act.telat_kembali_menit} mnt</span>
                          )}
                          <FotoAbsen path={act.foto_mulai ?? null} label={`Mulai ${act.nama_aktivitas}`} nama={nama} jam={formatJam(act.jam_mulai)} viaTablet={act.via_tablet_mulai} />
                          {act.jam_selesai && (
                            <FotoAbsen path={act.foto_selesai ?? null} label={`Kembali ${act.nama_aktivitas}`} nama={nama} jam={formatJam(act.jam_selesai)} viaTablet={act.via_tablet_selesai} />
                          )}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                {h.status !== "nonaktif" && (
                  <KoreksiDialog
                    userId={userId}
                    nama={nama}
                    tanggal={h.tanggal}
                    jamMasuk={h.absen?.jam_masuk}
                    jamPulang={h.absen?.jam_pulang}
                  />
                )}
              </li>
            ))}
          </ul>

          {totalHalaman > 1 && (
            <nav
              aria-label="Navigasi halaman detail rekap"
              className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3 text-sm"
            >
              <p className="tabular-nums text-muted-foreground">
                Menampilkan {awal + 1}–{Math.min(awal + PER_HALAMAN, tersaring.length)} dari {tersaring.length} hari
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
