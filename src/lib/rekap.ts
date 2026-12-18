/**
 * Logika rekap (murni, tanpa I/O) — dipakai rekap harian, bulanan, riwayat karyawan, dan ekspor Excel.
 *
 * Urutan prioritas status per hari:
 *   1. Ada data absen          -> tepat_waktu / telat
 *   2. Sebelum tanggal mulai   -> belum_mulai   (tidak dihitung)
 *   3. Sejak dinonaktifkan     -> nonaktif      (tidak dihitung)
 *   4. Libur toko              -> libur_toko
 *   5. Pengajuan libur disetujui -> libur
 *   6. Tanggal mendatang       -> mendatang
 *   7. Hari ini                -> belum_absen, atau alpa bila sudah lewat jam pulang
 *   8. Hari lalu tanpa absen   -> alpa
 */
import { formatJam, wibKeDate } from "@/lib/waktu";

export type StatusHari =
  | "tepat_waktu"
  | "telat"
  | "alpa"
  | "libur_toko"
  | "libur"
  | "belum_absen"
  | "belum_mulai"
  | "nonaktif"
  | "mendatang";

export const LABEL_STATUS: Record<StatusHari, string> = {
  tepat_waktu: "Tepat waktu",
  telat: "Telat",
  alpa: "Alpa",
  libur_toko: "Libur toko",
  libur: "Libur (disetujui)",
  belum_absen: "Belum absen",
  belum_mulai: "Belum bekerja",
  nonaktif: "Nonaktif",
  mendatang: "–",
};

export type AbsenRingkas = {
  tanggal: string;
  jam_masuk: string | null;
  jam_pulang: string | null;
  jadwal_masuk: string;
  jadwal_pulang: string;
  status: "tepat_waktu" | "telat" | null;
  telat_menit: number;
};

export type AktivitasRingkas = {
  id: number;
  tanggal: string;
  nama_aktivitas: string;
  batas_menit: number;
  jam_mulai: string;
  jam_selesai: string | null;
  durasi_menit: number | null;
  telat_kembali_menit: number;
  foto_mulai?: string | null;
  foto_selesai?: string | null;
  via_tablet_mulai?: boolean;
  via_tablet_selesai?: boolean;
};

export type LiburPribadi = { tanggal_mulai: string; tanggal_selesai: string; alasan: string };

export type InputRekap<A extends AbsenRingkas = AbsenRingkas> = {
  tanggalList: string[];
  hariIni: string;
  /** Instan sekarang — untuk menentukan apakah hari ini sudah lewat jam pulang. */
  sekarang: Date;
  /** Jadwal pulang efektif karyawan hari ini, "HH:MM[:SS]". */
  jadwalPulangHariIni: string;
  tanggalMulai: string;
  nonaktifSejak: string | null;
  absensi: A[];
  liburToko: { tanggal: string; keterangan: string }[];
  liburPribadi: LiburPribadi[];
};

export type HariRekap<A extends AbsenRingkas = AbsenRingkas, Act extends AktivitasRingkas = AktivitasRingkas> = {
  tanggal: string;
  status: StatusHari;
  keterangan?: string;
  absen?: A;
  aktivitas?: Act[];
  tidakAbsenPulang: boolean;
  pulangCepat: boolean;
  menitKerja: number | null;
};

export type Ringkasan = {
  hariKerja: number; // hari yang dihitung (hadir + alpa)
  hadir: number;
  tepatWaktu: number;
  telat: number;
  totalTelatMenit: number;
  totalTelatKembaliMenit: number;
  alpa: number;
  liburToko: number;
  libur: number;
  tidakAbsenPulang: number;
  pulangCepat: number;
  totalMenitKerja: number;
};

export function hitungHari<A extends AbsenRingkas>(input: InputRekap<A>): HariRekap<A>[] {
  const absenMap = new Map(input.absensi.map((a) => [a.tanggal, a]));
  const tokoMap = new Map(input.liburToko.map((l) => [l.tanggal, l.keterangan]));
  const lewatJamPulangHariIni = input.sekarang >= wibKeDate(input.hariIni, input.jadwalPulangHariIni);

  return input.tanggalList.map((tanggal): HariRekap<A> => {
    const absen = absenMap.get(tanggal);
    if (absen) {
      const tidakAbsenPulang =
        !absen.jam_pulang &&
        (tanggal < input.hariIni || (tanggal === input.hariIni && lewatJamPulangHariIni));
      const pulangCepat =
        !!absen.jam_pulang && new Date(absen.jam_pulang) < wibKeDate(tanggal, absen.jadwal_pulang);
      const menitKerja =
        absen.jam_masuk && absen.jam_pulang
          ? Math.max(
              0,
              Math.floor((new Date(absen.jam_pulang).getTime() - new Date(absen.jam_masuk).getTime()) / 60000),
            )
          : null;
      return {
        tanggal,
        status: absen.status ?? "tepat_waktu",
        absen,
        tidakAbsenPulang,
        pulangCepat,
        menitKerja,
      };
    }

    const kosong = { tanggal, tidakAbsenPulang: false, pulangCepat: false, menitKerja: null };
    if (tanggal < input.tanggalMulai) return { ...kosong, status: "belum_mulai" };
    if (input.nonaktifSejak && tanggal >= input.nonaktifSejak) return { ...kosong, status: "nonaktif" };

    const toko = tokoMap.get(tanggal);
    if (toko !== undefined) return { ...kosong, status: "libur_toko", keterangan: toko };

    const pribadi = input.liburPribadi.find((l) => l.tanggal_mulai <= tanggal && tanggal <= l.tanggal_selesai);
    if (pribadi) return { ...kosong, status: "libur", keterangan: pribadi.alasan };

    if (tanggal > input.hariIni) return { ...kosong, status: "mendatang" };
    if (tanggal === input.hariIni) {
      return { ...kosong, status: lewatJamPulangHariIni ? "alpa" : "belum_absen" };
    }
    return { ...kosong, status: "alpa" };
  });
}

export function ringkas(hari: HariRekap[], sampaiTanggal?: string): Ringkasan {
  const r: Ringkasan = {
    hariKerja: 0,
    hadir: 0,
    tepatWaktu: 0,
    telat: 0,
    totalTelatMenit: 0,
    totalTelatKembaliMenit: 0,
    alpa: 0,
    liburToko: 0,
    libur: 0,
    tidakAbsenPulang: 0,
    pulangCepat: 0,
    totalMenitKerja: 0,
  };
  for (const h of hari) {
    if (sampaiTanggal && h.tanggal > sampaiTanggal) continue;
    for (const act of h.aktivitas ?? []) {
      r.totalTelatKembaliMenit += act.telat_kembali_menit;
    }
    switch (h.status) {
      case "tepat_waktu":
      case "telat":
        r.hadir++;
        if (h.status === "telat") {
          r.telat++;
          r.totalTelatMenit += h.absen?.telat_menit ?? 0;
        } else r.tepatWaktu++;
        if (h.tidakAbsenPulang) r.tidakAbsenPulang++;
        if (h.pulangCepat) r.pulangCepat++;
        r.totalMenitKerja += h.menitKerja ?? 0;
        break;
      case "alpa":
        r.alpa++;
        break;
      case "libur_toko":
        r.liburToko++;
        break;
      case "libur":
        r.libur++;
        break;
    }
  }
  r.hariKerja = r.hadir + r.alpa;
  return r;
}

export function formatDurasi(menit: number): string {
  const j = Math.floor(menit / 60);
  const m = menit % 60;
  return j > 0 ? `${j}j ${m}m` : `${m}m`;
}

/** "07:30 – 19:25", "07:30 – …" (belum pulang), atau "07:30 – tidak absen pulang". */
export function formatRentangJam(h: HariRekap): string {
  if (!h.absen) return "";
  const pulang = h.absen.jam_pulang ? formatJam(h.absen.jam_pulang) : h.tidakAbsenPulang ? "tidak absen pulang" : "…";
  return `${formatJam(h.absen.jam_masuk)} – ${pulang}`;
}
