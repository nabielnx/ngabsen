import "server-only";
import { cache } from "react";
import type { Tables } from "@/lib/database.types";
import { createClient } from "@/lib/supabase/server";
import { hitungHari, ringkas, type HariRekap, type LiburPribadi, type Ringkasan } from "@/lib/rekap";
import { tanggalJakarta } from "@/lib/waktu";

export type Shift = Tables<"shifts">;
export type JenisAktivitas = Tables<"activity_types">;
export type Pengaturan = Tables<"store_settings"> & { shift: Shift };

/** Pengaturan toko + shift default. Di-cache per request (layout & page memakai hasil yang sama). */
export const getPengaturan = cache(async (): Promise<Pengaturan> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("store_settings")
    .select("*, shift:shifts!store_settings_default_shift_id_fkey(*)")
    .single();
  if (error || !data) throw new Error(`Gagal memuat pengaturan: ${error?.message}`);
  return data as Pengaturan;
});

/** Shift yang berlaku untuk karyawan: shift pribadinya, atau shift default toko. */
export function shiftEfektif(shiftId: number | null, shifts: Map<number, Shift>, pengaturan: Pengaturan): Shift {
  return shifts.get(shiftId ?? pengaturan.default_shift_id) ?? pengaturan.shift;
}

/** Kolom absensi yang dipakai rekap, halaman, dan ekspor. */
const KOLOM_ABSEN =
  "user_id, tanggal, jam_masuk, jam_pulang, jadwal_masuk, jadwal_pulang, status, telat_menit, catatan_admin, foto_masuk, foto_pulang, foto_dihapus_at, via_tablet_masuk, via_tablet_pulang";
export type AbsenRekap = Pick<
  Tables<"attendance">,
  | "user_id" | "tanggal" | "jam_masuk" | "jam_pulang" | "jadwal_masuk" | "jadwal_pulang"
  | "status" | "telat_menit" | "catatan_admin" | "foto_masuk" | "foto_pulang" | "foto_dihapus_at"
  | "via_tablet_masuk" | "via_tablet_pulang"
>;

const KOLOM_AKTIVITAS =
  "id, user_id, activity_type_id, nama_aktivitas, batas_menit, tanggal, jam_mulai, foto_mulai, via_tablet_mulai, jam_selesai, foto_selesai, via_tablet_selesai, durasi_menit, telat_kembali_menit, foto_dihapus_at";
export type AktivitasRekap = Pick<
  Tables<"attendance_activities">,
  | "id" | "user_id" | "activity_type_id" | "nama_aktivitas" | "batas_menit" | "tanggal"
  | "jam_mulai" | "foto_mulai" | "via_tablet_mulai" | "jam_selesai" | "foto_selesai" | "via_tablet_selesai"
  | "durasi_menit" | "telat_kembali_menit" | "foto_dihapus_at"
>;

export type BarisRekap = {
  profil: Pick<
    Tables<"profiles">,
    "id" | "nama" | "username" | "no_hp" | "aktif" | "tanggal_mulai" | "nonaktif_sejak" | "shift_id" | "foto_profil"
  >;
  hari: HariRekap<AbsenRekap, AktivitasRekap>[];
  ringkasan: Ringkasan;
};

function kelompokkan<T extends { user_id: string }>(rows: T[]): Map<string, T[]> {
  const peta = new Map<string, T[]>();
  for (const r of rows) {
    const list = peta.get(r.user_id);
    if (list) list.push(r);
    else peta.set(r.user_id, [r]);
  }
  return peta;
}

/**
 * Rekap untuk daftar tanggal (urut). Hanya peran karyawan.
 * RLS memastikan karyawan hanya mendapat datanya sendiri.
 */
export async function ambilRekap(opts: {
  tanggalList: string[];
  userId?: string;
  sertakanNonaktif?: boolean;
}): Promise<BarisRekap[]> {
  const supabase = await createClient();
  const dari = opts.tanggalList[0];
  const sampai = opts.tanggalList[opts.tanggalList.length - 1];

  let qProfil = supabase
    .from("profiles")
    .select("id, nama, username, no_hp, aktif, tanggal_mulai, nonaktif_sejak, shift_id, foto_profil")
    .eq("role", "karyawan")
    .lte("tanggal_mulai", sampai)
    .order("nama");
  let qAbsen = supabase.from("attendance").select(KOLOM_ABSEN).gte("tanggal", dari).lte("tanggal", sampai);
  let qAktivitas = supabase
    .from("attendance_activities")
    .select(KOLOM_AKTIVITAS)
    .gte("tanggal", dari)
    .lte("tanggal", sampai)
    .order("jam_mulai");
  let qPengajuan = supabase
    .from("pengajuan_libur")
    .select("user_id, tanggal_mulai, tanggal_selesai, alasan")
    .eq("status", "disetujui")
    .lte("tanggal_mulai", sampai)
    .gte("tanggal_selesai", dari);
  if (opts.userId) {
    qProfil = qProfil.eq("id", opts.userId);
    qAbsen = qAbsen.eq("user_id", opts.userId);
    qAktivitas = qAktivitas.eq("user_id", opts.userId);
    qPengajuan = qPengajuan.eq("user_id", opts.userId);
  }

  const [profilRes, absenRes, aktivitasRes, tokoRes, pengajuanRes, shiftRes, pengaturan] = await Promise.all([
    qProfil,
    qAbsen,
    qAktivitas,
    supabase.from("libur_toko").select("tanggal, keterangan").gte("tanggal", dari).lte("tanggal", sampai),
    qPengajuan,
    supabase.from("shifts").select("*"),
    getPengaturan(),
  ]);
  for (const r of [profilRes, absenRes, aktivitasRes, tokoRes, pengajuanRes, shiftRes]) {
    if (r.error) throw new Error(`Gagal memuat rekap: ${r.error.message}`);
  }

  const shifts = new Map((shiftRes.data ?? []).map((s) => [s.id, s]));
  const absenPerUser = kelompokkan<AbsenRekap>(absenRes.data ?? []);
  const aktivitasPerUser = kelompokkan<AktivitasRekap>(aktivitasRes.data ?? []);
  const liburPerUser = kelompokkan<LiburPribadi & { user_id: string }>(pengajuanRes.data ?? []);
  const hariIni = tanggalJakarta();
  const sekarang = new Date();

  return (profilRes.data ?? [])
    .filter(
      (p) =>
        opts.sertakanNonaktif !== false ||
        p.aktif ||
        // karyawan nonaktif tetap tampil bila masih punya hari aktif di rentang ini
        (p.nonaktif_sejak !== null && p.nonaktif_sejak > dari),
    )
    .map((p) => {
      const actMap = new Map<string, AktivitasRekap[]>();
      for (const a of aktivitasPerUser.get(p.id) ?? []) {
        const list = actMap.get(a.tanggal);
        if (list) list.push(a);
        else actMap.set(a.tanggal, [a]);
      }
      const hari: HariRekap<AbsenRekap, AktivitasRekap>[] = hitungHari({
        tanggalList: opts.tanggalList,
        hariIni,
        sekarang,
        jadwalPulangHariIni: shiftEfektif(p.shift_id, shifts, pengaturan).jam_pulang,
        tanggalMulai: p.tanggal_mulai,
        nonaktifSejak: p.nonaktif_sejak,
        absensi: absenPerUser.get(p.id) ?? [],
        liburToko: tokoRes.data ?? [],
        liburPribadi: liburPerUser.get(p.id) ?? [],
      }).map((h) => ({ ...h, aktivitas: actMap.get(h.tanggal) ?? [] }));
      return { profil: p, hari, ringkasan: ringkas(hari, hariIni) };
    });
}
