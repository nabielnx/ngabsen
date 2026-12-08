import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/database.types";
import { sedangModeAbsen } from "@/lib/mode-absen";

export type Profil = Tables<"profiles">;

/** Profil user yang sedang login (di-cache per request). null bila belum login. */
export const getProfil = cache(async (): Promise<Profil | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return null;
  const { data: profil } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
  return profil ?? null;
});

/** Wajib login & aktif. */
export async function requireUser(): Promise<Profil> {
  const profil = await getProfil();
  if (!profil) redirect("/login");
  if (!profil.aktif) redirect("/login?error=nonaktif");
  return profil;
}

/** Wajib admin aktif dan sesinya TIDAK sedang dikunci ke mode absen. */
export async function requireAdmin(): Promise<Profil> {
  const profil = await requireUser();
  if (profil.role !== "admin") redirect("/");
  if (await sedangModeAbsen()) redirect("/kios");
  return profil;
}

/** Untuk layar absen di tablet: wajib admin yang sesinya sedang dikunci ke mode absen. */
export async function requireModeAbsen(): Promise<Profil> {
  const profil = await requireUser();
  if (profil.role !== "admin") redirect("/");
  if (!(await sedangModeAbsen())) redirect("/admin/mode-absen");
  return profil;
}
