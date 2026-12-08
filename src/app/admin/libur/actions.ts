"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { parseForm, type FormState } from "@/lib/form";
import { denganRentang, MAKS_HARI_LIBUR_TOKO, MAKS_HARI_PENGAJUAN, rentangTanggal } from "@/lib/libur";
import { terjemahkanError } from "@/lib/pesan-error";
import { isTanggal, tambahHari } from "@/lib/waktu";

export async function putuskanPengajuan(fd: FormData) {
  const admin = await requireAdmin();
  const id = Number(fd.get("id"));
  const status = z.enum(["disetujui", "ditolak"]).parse(fd.get("status"));
  const catatan = String(fd.get("catatan") ?? "").trim().slice(0, 500) || null;
  if (!Number.isInteger(id)) return;
  const supabase = await createClient();
  await supabase
    .from("pengajuan_libur")
    .update({ status, catatan_admin: catatan, diputuskan_oleh: admin.id, diputuskan_at: new Date().toISOString() })
    .eq("id", id);
  revalidatePath("/admin", "layout");
}

const liburTokoSchema = denganRentang(
  z.object({ ...rentangTanggal, keterangan: z.string().trim().min(1, "Isi keterangan").max(200) }),
  MAKS_HARI_LIBUR_TOKO,
);

export async function tambahLiburToko(_prev: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const r = parseForm(liburTokoSchema, fd);
  if (!r.success) return { error: r.error };
  const d = r.data;
  const rows: { tanggal: string; keterangan: string; dibuat_oleh: string }[] = [];
  for (let t = d.tanggal_mulai; t <= d.tanggal_selesai; t = tambahHari(t, 1)) {
    rows.push({ tanggal: t, keterangan: d.keterangan, dibuat_oleh: admin.id });
  }
  const supabase = await createClient();
  const { error } = await supabase.from("libur_toko").upsert(rows, { onConflict: "tanggal" });
  if (error) return { error: `Gagal menyimpan: ${error.message}` };
  revalidatePath("/admin", "layout");
  return { ok: `${rows.length} hari libur toko tersimpan.` };
}

export async function hapusLiburToko(fd: FormData) {
  await requireAdmin();
  const tanggal = String(fd.get("tanggal"));
  if (!isTanggal(tanggal)) return;
  const supabase = await createClient();
  await supabase.from("libur_toko").delete().eq("tanggal", tanggal);
  revalidatePath("/admin", "layout");
}

const liburKaryawanSchema = denganRentang(
  z.object({
    user_id: z.uuid("Pilih karyawan"),
    ...rentangTanggal,
    alasan: z.string().trim().min(1, "Isi keterangan").max(500),
  }),
  MAKS_HARI_PENGAJUAN,
);

/** Admin mencatat libur karyawan langsung (otomatis disetujui). */
export async function tambahLiburKaryawan(_prev: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const r = parseForm(liburKaryawanSchema, fd);
  if (!r.success) return { error: r.error };
  const d = r.data;
  const supabase = await createClient();
  const { error } = await supabase.from("pengajuan_libur").insert({
    ...d,
    status: "disetujui",
    catatan_admin: "Dicatat oleh admin",
    diputuskan_oleh: admin.id,
    diputuskan_at: new Date().toISOString(),
  });
  if (error) return { error: terjemahkanError(error, `Gagal menyimpan: ${error.message}`).pesan };
  revalidatePath("/admin", "layout");
  return { ok: "Libur karyawan tercatat." };
}

export async function hapusPengajuan(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("id"));
  if (!Number.isInteger(id)) return;
  const supabase = await createClient();
  await supabase.from("pengajuan_libur").delete().eq("id", id);
  revalidatePath("/admin", "layout");
}
