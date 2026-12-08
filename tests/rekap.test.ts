import { describe, expect, it } from "vitest";
import { hitungHari, ringkas, type InputRekap } from "@/lib/rekap";
import { tanggalDalamBulan } from "@/lib/waktu";

const dasar = (over: Partial<InputRekap> = {}): InputRekap => ({
  tanggalList: tanggalDalamBulan("2026-12").slice(0, 10), // 1..10 Des
  hariIni: "2026-12-08",
  sekarang: new Date("2026-12-08T03:00:00Z"), // 10:00 WIB
  jadwalPulangHariIni: "19:20:00",
  tanggalMulai: "2026-12-02",
  nonaktifSejak: null,
  absensi: [
    {
      tanggal: "2026-12-03",
      jam_masuk: "2026-12-03T00:10:00Z", // 07:10
      jam_pulang: "2026-12-03T12:25:00Z", // 19:25
      jadwal_masuk: "07:15:00",
      jadwal_pulang: "19:20:00",
      status: "tepat_waktu",
      telat_menit: 0,
    },
    {
      tanggal: "2026-12-04",
      jam_masuk: "2026-12-04T00:30:00Z", // 07:30 telat 15
      jam_pulang: "2026-12-04T11:00:00Z", // 18:00 pulang cepat
      jadwal_masuk: "07:15:00",
      jadwal_pulang: "19:20:00",
      status: "telat",
      telat_menit: 15,
    },
    {
      tanggal: "2026-12-05",
      jam_masuk: "2026-12-05T00:15:00Z",
      jam_pulang: null, // lupa absen pulang
      jadwal_masuk: "07:15:00",
      jadwal_pulang: "19:20:00",
      status: "tepat_waktu",
      telat_menit: 0,
    },
  ],
  liburToko: [{ tanggal: "2026-12-06", keterangan: "Minggu tutup" }],
  liburPribadi: [{ tanggal_mulai: "2026-12-07", tanggal_selesai: "2026-12-07", alasan: "Sakit" }],
  ...over,
});

describe("hitungHari", () => {
  const hari = hitungHari(dasar());
  const status = Object.fromEntries(hari.map((h) => [h.tanggal.slice(8), h.status]));

  it("menentukan status tiap hari sesuai prioritas", () => {
    expect(status).toEqual({
      "01": "belum_mulai",
      "02": "alpa",
      "03": "tepat_waktu",
      "04": "telat",
      "05": "tepat_waktu",
      "06": "libur_toko",
      "07": "libur",
      "08": "belum_absen",
      "09": "mendatang",
      "10": "mendatang",
    });
  });

  it("menandai tidak absen pulang & pulang cepat", () => {
    expect(hari[4].tidakAbsenPulang).toBe(true);
    expect(hari[3].pulangCepat).toBe(true);
    expect(hari[2].pulangCepat).toBe(false);
    expect(hari[2].menitKerja).toBe(12 * 60 + 15);
  });

  it("hari ini jadi alpa setelah lewat jam pulang", () => {
    const h = hitungHari(dasar({ sekarang: new Date("2026-12-08T12:20:00Z") })); // 19:20 WIB
    expect(h[7].status).toBe("alpa");
  });

  it("libur yang sudah direncanakan tampil di tanggal mendatang", () => {
    const h = hitungHari(dasar({ liburToko: [{ tanggal: "2026-12-10", keterangan: "Tutup" }] }));
    expect(h[9].status).toBe("libur_toko");
  });

  it("tidak menghitung alpa setelah nonaktif", () => {
    const h = hitungHari(dasar({ nonaktifSejak: "2026-12-07" }));
    expect(h[6].status).toBe("nonaktif");
    expect(h[7].status).toBe("nonaktif");
  });

  it("absen tetap tercatat walau di hari libur toko", () => {
    const h = hitungHari(dasar({ liburToko: [{ tanggal: "2026-12-03", keterangan: "Tutup" }] }));
    expect(h[2].status).toBe("tepat_waktu");
  });
});

describe("ringkas", () => {
  it("menjumlahkan dengan benar", () => {
    const r = ringkas(hitungHari(dasar()));
    expect(r).toMatchObject({
      hadir: 3,
      tepatWaktu: 2,
      telat: 1,
      totalTelatMenit: 15,
      alpa: 1,
      liburToko: 1,
      libur: 1,
      tidakAbsenPulang: 1,
      pulangCepat: 1,
      hariKerja: 4,
    });
    expect(r.totalMenitKerja).toBe(12 * 60 + 15 + (10 * 60 + 30));
  });

  it("tidak menghitung libur mendatang dalam ringkasan sampai hari ini", () => {
    const hari = hitungHari(dasar({ liburToko: [{ tanggal: "2026-12-10", keterangan: "Tutup" }] }));
    expect(ringkas(hari, "2026-12-08").liburToko).toBe(0);
  });
});
