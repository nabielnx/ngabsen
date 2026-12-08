import type { BarisRekap } from "@/lib/data";
import { LABEL_STATUS, type Ringkasan, type StatusHari } from "@/lib/rekap";
import { formatJam, formatTime } from "@/lib/waktu";

/** Bentuk data rekap yang dikirim ke browser untuk ekspor Excel (tanpa foto). */
export type RekapEkspor = {
  bulan: string;
  namaToko: string;
  dibuat: string;
  karyawan: {
    nama: string;
    username: string;
    noHp: string | null;
    ringkasan: Ringkasan;
    hari: {
      tanggal: string;
      status: StatusHari;
      statusLabel: string;
      jadwalMasuk: string;
      jamMasuk: string;
      jamPulang: string;
      telatMenit: number;
      menitKerja: number | null;
      keterangan: string;
    }[];
  }[];
};

export function keRekapEkspor(bulan: string, namaToko: string, baris: BarisRekap[]): RekapEkspor {
  return {
    bulan,
    namaToko,
    dibuat: new Date().toISOString(),
    karyawan: baris.map((b) => ({
      nama: b.profil.nama,
      username: b.profil.username,
      noHp: b.profil.no_hp,
      ringkasan: b.ringkasan,
      hari: b.hari
        .filter((h) => h.status !== "belum_mulai" && h.status !== "mendatang" && h.status !== "nonaktif")
        .map((h) => {
          const ket: string[] = [];
          if (h.keterangan) ket.push(h.keterangan);
          if (h.tidakAbsenPulang) ket.push("Tidak absen pulang");
          if (h.pulangCepat) ket.push("Pulang cepat");
          if (h.absen?.catatan_admin) ket.push(`Koreksi admin: ${h.absen.catatan_admin}`);
          return {
            tanggal: h.tanggal,
            status: h.status,
            statusLabel: LABEL_STATUS[h.status],
            jadwalMasuk: h.absen ? formatTime(h.absen.jadwal_masuk) : "",
            jamMasuk: h.absen?.jam_masuk ? formatJam(h.absen.jam_masuk) : "",
            jamPulang: h.absen?.jam_pulang ? formatJam(h.absen.jam_pulang) : "",
            telatMenit: h.absen?.telat_menit ?? 0,
            menitKerja: h.menitKerja,
            keterangan: ket.join("; "),
          };
        }),
    })),
  };
}
