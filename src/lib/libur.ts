import { z } from "zod";
import { isTanggal, tambahHari } from "./waktu";

/** Satu pengajuan/catatan libur karyawan maksimal 31 hari (sama dengan CHECK di tabel pengajuan_libur). */
export const MAKS_HARI_PENGAJUAN = 31;
/** Libur toko boleh ditambahkan maksimal 62 hari sekaligus. */
export const MAKS_HARI_LIBUR_TOKO = 62;
/** Karyawan boleh mengajukan libur untuk tanggal lampau maksimal 7 hari (juga ditegakkan RLS). */
export const BATAS_MUNDUR_HARI = 7;

export const rentangTanggal = {
  tanggal_mulai: z.string().refine(isTanggal, "Tanggal mulai tidak valid"),
  tanggal_selesai: z.string().refine(isTanggal, "Tanggal selesai tidak valid"),
};

/** Tambahkan aturan rentang (selesai ≥ mulai, maks N hari) ke skema yang punya `rentangTanggal`. */
export function denganRentang<T extends z.ZodType<{ tanggal_mulai: string; tanggal_selesai: string }>>(skema: T, maksHari: number) {
  return skema
    .refine((d) => d.tanggal_selesai >= d.tanggal_mulai, "Tanggal selesai harus setelah tanggal mulai")
    .refine((d) => d.tanggal_selesai <= tambahHari(d.tanggal_mulai, maksHari - 1), `Maksimal ${maksHari} hari`);
}
