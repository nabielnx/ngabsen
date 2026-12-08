import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/database.types";
import { getSesi, sedangModeAbsen } from "@/lib/mode-absen";

export type Profil = Tables<"profiles">;

/** Profil user yang sedang login (di-cache per request). null bila belum login. */
export const getProfil = cache(async (): Promise<Profil | null> => {
  const sesi = await getSesi();
  if (!sesi) return null;
  const supabase = await createClient();
  const { data: profil } = await supabase.from("profiles").select("*").eq("id", sesi.userId).maybeSingle();
  return profil ?? null;
});

/** Wajib login & aktif. */
export async function requireUser(): Promise<Profil> {
  const profil = await getProfil();
  if (!profil) redirect("/login");
  if (!profil.aktif) redirect("/login?error=nonaktif");
  return profil;
}

/** Wajib admin aktif dan sesinya TIDAK sedang dikunci ke mode absen (cek paralel). */
export async function requireAdmin(): Promise<Profil> {
  const [profil, terkunci] = await Promise.all([getProfil(), sedangModeAbsen()]);
  if (!profil) redirect("/login");
  if (!profil.aktif) redirect("/login?error=nonaktif");
  if (profil.role !== "admin") redirect("/");
  if (terkunci) redirect("/kios");
  return profil;
}

/** Untuk layar absen di tablet: wajib admin yang sesinya sedang dikunci ke mode absen (cek paralel). */
export async function requireModeAbsen(): Promise<Profil> {
  const [profil, terkunci] = await Promise.all([getProfil(), sedangModeAbsen()]);
  if (!profil) redirect("/login");
  if (!profil.aktif) redirect("/login?error=nonaktif");
  if (profil.role !== "admin") redirect("/");
  if (!terkunci) redirect("/admin/mode-absen");
  return profil;
}
