"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { emailSintetis, normalisasiNoHp, normalisasiUsername } from "@/lib/akun";
import { akhiriModeAbsen } from "@/lib/mode-absen";

export type LoginState = { error?: string; identitas?: string };

const schema = z.object({
  identitas: z.string().trim().min(1, "Isi username atau nomor HP").max(64),
  password: z.string().min(1, "Isi password").max(128),
});

const GAGAL = "Username/nomor HP atau password salah.";

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = schema.safeParse({
    identitas: formData.get("identitas"),
    password: formData.get("password"),
  });
  const identitas = String(formData.get("identitas") ?? "");
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? GAGAL, identitas };
  }

  // Tentukan username: input bisa berupa nomor HP atau username.
  let username = normalisasiUsername(parsed.data.identitas);
  const noHp = normalisasiNoHp(parsed.data.identitas);
  if (noHp) {
    const admin = createAdminClient();
    const { data } = await admin.from("profiles").select("username").eq("no_hp", noHp).maybeSingle();
    if (data) username = data.username;
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: emailSintetis(username),
    password: parsed.data.password,
  });

  if (error || !data.user) {
    const banned = error?.code === "user_banned";
    return { error: banned ? "Akun Anda dinonaktifkan. Hubungi admin." : GAGAL, identitas };
  }

  const { data: profil } = await supabase
    .from("profiles")
    .select("role, aktif")
    .eq("id", data.user.id)
    .maybeSingle();

  if (!profil || !profil.aktif) {
    await supabase.auth.signOut();
    return { error: "Akun Anda dinonaktifkan. Hubungi admin.", identitas };
  }

  redirect(profil.role === "admin" ? "/admin" : "/");
}

export async function logout() {
  await akhiriModeAbsen(); // juga dipakai "Lupa PIN" di layar absen
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
