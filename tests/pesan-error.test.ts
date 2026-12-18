import { describe, expect, it } from "vitest";
import { terjemahkanError } from "../src/lib/pesan-error";

describe("terjemahkanError", () => {
  it("memetakan error aktivitas tengah hari ke status HTTP dan pesan yang tepat", () => {
    expect(terjemahkanError({ message: "MASIH_DALAM_AKTIVITAS" })).toEqual({
      kode: "MASIH_DALAM_AKTIVITAS",
      pesan: "Selesaikan aktivitas yang sedang berjalan dulu (Kembali Kerja).",
      http: 409,
    });
    expect(terjemahkanError({ message: "TIDAK_ADA_AKTIVITAS_AKTIF" })).toEqual({
      kode: "TIDAK_ADA_AKTIVITAS_AKTIF",
      pesan: "Tidak ada aktivitas yang sedang berjalan.",
      http: 409,
    });
    expect(terjemahkanError({ message: "AKTIVITAS_TIDAK_VALID" })).toEqual({
      kode: "AKTIVITAS_TIDAK_VALID",
      pesan: "Jenis aktivitas tidak ditemukan atau nonaktif.",
      http: 400,
    });
    expect(terjemahkanError({ message: "SUDAH_ISTIRAHAT_SHIFT" })).toEqual({
      kode: "SUDAH_ISTIRAHAT_SHIFT",
      pesan: "Anda sudah mengambil istirahat shift hari ini.",
      http: 409,
    });
  });
});
