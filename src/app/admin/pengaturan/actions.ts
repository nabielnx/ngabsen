"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { jamSchema, parseForm, type FormState } from "@/lib/form";

const schema = z
  .object({
    nama_toko: z.string().trim().min(1, "Isi nama toko").max(80),
    jam_masuk: jamSchema,
    jam_pulang: jamSchema,
    toleransi_menit: z.coerce.number().int().min(0).max(240, "Toleransi maksimal 240 menit"),
  })
  .refine((d) => d.jam_pulang > d.jam_masuk, "Jam pulang harus setelah jam masuk");

export async function simpanPengaturan(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const r = parseForm(schema, fd);
  if (!r.success) return { error: r.error };
  const d = r.data;
  const supabase = await createClient();
  const { data: toko, error: errToko } = await supabase.from("store_settings").select("default_shift_id").single();
  if (errToko) return { error: `Gagal menyimpan: ${errToko.message}` };

  const [r1, r2] = await Promise.all([
    supabase.from("store_settings").update({ nama_toko: d.nama_toko }).eq("id", true).select("id"),
    supabase
      .from("shifts")
      .update({ jam_masuk: d.jam_masuk, jam_pulang: d.jam_pulang, toleransi_menit: d.toleransi_menit })
      .eq("id", toko.default_shift_id)
      .select("id"),
  ]);
  if (r1.error || r2.error) return { error: `Gagal menyimpan: ${(r1.error ?? r2.error)?.message}` };
  if (!r1.data?.length || !r2.data?.length) return { error: "Gagal menyimpan (akses ditolak)." };

  revalidatePath("/", "layout");
  return { ok: "Pengaturan tersimpan." };
}

const aktivitasSchema = z.object({
  id: z.coerce.number().int().positive(),
  nama: z.string().trim().min(1, "Isi nama aktivitas").max(50),
  jam_anjuran: z.string().trim().max(40).optional().default(""),
  batas_menit: z.coerce.number().int().min(1, "Minimal 1 menit").max(240, "Maksimal 240 menit"),
  aktif: z.enum(["true", "false"]).transform((v) => v === "true"),
});

export async function simpanAktivitas(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const r = parseForm(aktivitasSchema, fd);
  if (!r.success) return { error: r.error };
  const d = r.data;
  const supabase = await createClient();
  const { error } = await supabase
    .from("activity_types")
    .update({
      nama: d.nama,
      jam_anjuran: d.jam_anjuran || null,
      batas_menit: d.batas_menit,
      aktif: d.aktif,
      updated_at: new Date().toISOString(),
    })
    .eq("id", d.id);
  if (error) return { error: `Gagal menyimpan: ${error.message}` };
  revalidatePath("/admin/pengaturan");
  revalidatePath("/");
  revalidatePath("/kios");
  return { ok: `${d.nama} tersimpan.` };
}

const tambahAktivitasSchema = z.object({
  nama: z.string().trim().min(1, "Isi nama aktivitas").max(50),
  jam_anjuran: z.string().trim().max(40).optional().default(""),
  batas_menit: z.coerce.number().int().min(1, "Minimal 1 menit").max(240, "Maksimal 240 menit"),
});

export async function tambahAktivitas(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const r = parseForm(tambahAktivitasSchema, fd);
  if (!r.success) return { error: r.error };
  const d = r.data;
  const supabase = await createClient();
  const { error } = await supabase.from("activity_types").insert({
    nama: d.nama,
    jam_anjuran: d.jam_anjuran || null,
    batas_menit: d.batas_menit,
    urutan: 99,
  });
  if (error) return { error: `Gagal menambah: ${error.message}` };
  revalidatePath("/admin/pengaturan");
  revalidatePath("/");
  revalidatePath("/kios");
  return { ok: `${d.nama} ditambahkan.` };
}
