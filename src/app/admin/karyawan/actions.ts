"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { buatAkun, setAktif, setPassword } from "@/lib/kelola-akun";
import { normalisasiNoHp } from "@/lib/akun";
import { parseForm, passwordSchema, pesanDari, type FormState } from "@/lib/form";
import { isTanggal, tanggalJakarta } from "@/lib/waktu";

const tambahSchema = z.object({
  nama: z.string().trim().min(1, "Isi nama").max(100),
  username: z.string().trim().min(3, "Username minimal 3 karakter").max(32),
  no_hp: z.string().trim().max(20).optional(),
  password: passwordSchema,
});

export async function tambahKaryawan(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const r = parseForm(tambahSchema, fd);
  if (!r.success) return { error: r.error };
  const d = r.data;
  try {
    // Admin hanya satu: akun baru selalu karyawan.
    await buatAkun(createAdminClient(), { ...d, noHp: d.no_hp || null, role: "karyawan" });
  } catch (e) {
    return { error: pesanDari(e) };
  }
  revalidatePath("/admin", "layout");
  return { ok: `Akun ${d.username} dibuat.` };
}

const editSchema = z.object({
  id: z.uuid(),
  nama: z.string().trim().min(1, "Isi nama").max(100),
  no_hp: z.string().trim().max(20).optional(),
  tanggal_mulai: z.string().refine(isTanggal, "Tanggal mulai tidak valid"),
});

export async function editKaryawan(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const r = parseForm(editSchema, fd);
  if (!r.success) return { error: r.error };
  const d = r.data;
  const noHp = d.no_hp ? normalisasiNoHp(d.no_hp) : null;
  if (d.no_hp && !noHp) return { error: "Format nomor HP tidak valid." };
  const { error } = await createAdminClient()
    .from("profiles")
    .update({ nama: d.nama, no_hp: noHp, tanggal_mulai: d.tanggal_mulai })
    .eq("id", d.id);
  if (error) return { error: error.code === "23505" ? "Nomor HP sudah dipakai." : error.message };
  revalidatePath("/admin", "layout");
  return { ok: "Data tersimpan." };
}

const resetSchema = z.object({
  id: z.uuid(),
  password: passwordSchema,
});

export async function resetPassword(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const r = parseForm(resetSchema, fd);
  if (!r.success) return { error: r.error };
  const d = r.data;
  try {
    await setPassword(createAdminClient(), d.id, d.password);
  } catch (e) {
    return { error: pesanDari(e) };
  }
  return { ok: "Password baru tersimpan. Beritahukan ke karyawan." };
}

export async function ubahAktif(fd: FormData) {
  const admin = await requireAdmin();
  const id = z.uuid().parse(fd.get("id"));
  const aktif = fd.get("aktif") === "true";
  if (id === admin.id && !aktif) throw new Error("Tidak bisa menonaktifkan akun sendiri.");
  await setAktif(createAdminClient(), id, aktif, tanggalJakarta());
  revalidatePath("/admin", "layout");
}
