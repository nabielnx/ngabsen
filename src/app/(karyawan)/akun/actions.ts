"use server";

import { z } from "zod";
import { emailSintetis } from "@/lib/akun";
import { requireUser } from "@/lib/auth";
import { sedangModeAbsen } from "@/lib/mode-absen";
import { createClient } from "@/lib/supabase/server";
import { parseForm, passwordSchema, type FormState } from "@/lib/form";

const schema = z
  .object({
    password_lama: z.string().min(1, "Isi password lama").max(128),
    password: passwordSchema,
    konfirmasi: z.string(),
  })
  .refine((d) => d.password === d.konfirmasi, "Konfirmasi password tidak sama");

export async function gantiPassword(_prev: FormState, fd: FormData): Promise<FormState> {
  const profil = await requireUser();
  if (await sedangModeAbsen()) return { error: "Keluar dari mode absen dulu untuk mengganti password." };

  const r = parseForm(schema, fd);
  if (!r.success) return { error: r.error };
  const d = r.data;
  const supabase = await createClient();

  const verifikasi = await supabase.auth.signInWithPassword({
    email: emailSintetis(profil.username),
    password: d.password_lama,
  });
  if (verifikasi.error) return { error: "Password lama salah." };

  const { error } = await supabase.auth.updateUser({ password: d.password });
  if (error) {
    return {
      error: error.code === "same_password" ? "Password baru sama dengan yang lama." : "Gagal mengganti password.",
    };
  }
  return { ok: "Password berhasil diganti." };
}
