/**
 * Pemetaan kode error fungsi database (RAISE EXCEPTION '<KODE>') ke pesan pengguna dan status HTTP.
 */
const KODE_ERROR: Record<string, { pesan: string; http: number }> = {
  SUDAH_ABSEN_MASUK: { pesan: "Anda sudah absen masuk hari ini.", http: 409 },
  SUDAH_ABSEN_PULANG: { pesan: "Anda sudah absen pulang hari ini.", http: 409 },
  BELUM_ABSEN_MASUK: { pesan: "Anda belum absen masuk hari ini.", http: 409 },
  AKUN_NONAKTIF: { pesan: "Akun Anda nonaktif. Hubungi admin.", http: 403 },
  BUKAN_KARYAWAN: { pesan: "Hanya akun karyawan yang bisa absen.", http: 403 },
  FOTO_WAJIB: { pesan: "Foto selfie wajib.", http: 400 },
  JENIS_TIDAK_VALID: { pesan: "Permintaan tidak valid.", http: 400 },
  JAM_PULANG_SEBELUM_MASUK: { pesan: "Jam pulang tidak boleh sebelum jam masuk.", http: 400 },
  TANGGAL_DI_MASA_DEPAN: { pesan: "Tidak bisa mengoreksi tanggal yang belum terjadi.", http: 400 },
  CATATAN_WAJIB: { pesan: "Isi alasan koreksi.", http: 400 },
  JAM_MASUK_WAJIB: { pesan: "Isi jam masuk.", http: 400 },
  BUKAN_ADMIN: { pesan: "Hanya admin yang boleh mengoreksi.", http: 403 },
  PENGAJUAN_TUMPANG_TINDIH: { pesan: "Sudah ada pengajuan/libur pada tanggal tersebut.", http: 409 },
  MASIH_DALAM_AKTIVITAS: { pesan: "Selesaikan aktivitas yang sedang berjalan dulu (Kembali Kerja).", http: 409 },
  TIDAK_ADA_AKTIVITAS_AKTIF: { pesan: "Tidak ada aktivitas yang sedang berjalan.", http: 409 },
  AKTIVITAS_TIDAK_VALID: { pesan: "Jenis aktivitas tidak ditemukan atau nonaktif.", http: 400 },
  SUDAH_ISTIRAHAT_SHIFT: { pesan: "Anda sudah mengambil istirahat shift hari ini.", http: 409 },
};

type ErrorDb = { message: string; details?: string | null };

function kodeDari(err: ErrorDb): string | null {
  if (KODE_ERROR[err.message]) return err.message;
  return Object.keys(KODE_ERROR).find((k) => err.message.includes(k)) ?? null;
}

export function terjemahkanError(err: ErrorDb, cadangan = "Terjadi kesalahan. Coba lagi.") {
  const kode = kodeDari(err);
  if (!kode) return { kode: null, pesan: cadangan, http: 400 };
  const { pesan, http } = KODE_ERROR[kode];
  return { kode, pesan, http };
}
