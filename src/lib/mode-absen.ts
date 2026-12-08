import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Mode absen: sesi login admin di tablet dikunci ke layar absen (/kios).
 * Kunci disimpan per session_id (dari JWT) di tabel mode_absen, sehingga:
 *  - semua halaman/aksi admin menolak sesi ini (requireAdmin),
 *  - database juga mencabut hak admin sesi ini (private.is_admin),
 *  - membersihkan cookie browser = keluar akun, bukan membuka kunci.
 */
export const getSesi = cache(async (): Promise<{ userId: string; sessionId: string | null } | null> => {
  const { data } = await (await createClient()).auth.getClaims();
  const c = data?.claims;
  if (!c?.sub) return null;
  return { userId: c.sub, sessionId: typeof c.session_id === "string" ? c.session_id : null };
});

export const sedangModeAbsen = cache(async (): Promise<boolean> => {
  const s = await getSesi();
  if (!s?.sessionId) return false;
  const { data } = await createAdminClient().from("mode_absen").select("session_id").eq("session_id", s.sessionId).maybeSingle();
  return Boolean(data);
});

export async function adaPin(userId: string): Promise<boolean> {
  const { data } = await createAdminClient().from("pin_admin").select("user_id").eq("user_id", userId).maybeSingle();
  return Boolean(data);
}

export async function aturPin(userId: string, pin: string): Promise<void> {
  const { error } = await createAdminClient().rpc("atur_pin_admin", { p_user_id: userId, p_pin: pin });
  if (error) throw new Error("PIN harus 6 angka.");
}

export type HasilPin = "ok" | "salah" | "terkunci" | "belum_ada";

export async function cekPin(userId: string, pin: string): Promise<HasilPin> {
  const { data, error } = await createAdminClient().rpc("cek_pin_admin", { p_user_id: userId, p_pin: pin });
  if (error) throw new Error("Gagal memeriksa PIN. Coba lagi.");
  return data as HasilPin;
}

export async function mulaiModeAbsen(): Promise<void> {
  const s = await getSesi();
  if (!s?.sessionId) throw new Error("Sesi berakhir. Silakan masuk lagi.");
  const admin = createAdminClient();
  // Bersihkan sesi lama (>30 hari) agar tabel tidak menumpuk bila tablet keluar tanpa logout.
  const batas = new Date(Date.now() - 30 * 86400_000).toISOString();
  await admin.from("mode_absen").delete().lt("created_at", batas);
  const { error } = await admin
    .from("mode_absen")
    .upsert({ session_id: s.sessionId, user_id: s.userId }, { onConflict: "session_id" });
  if (error) throw new Error("Gagal membuka mode absen.");
}

/** Lepas kunci sesi ini (setelah PIN benar, atau saat keluar akun). */
export async function akhiriModeAbsen(): Promise<void> {
  const s = await getSesi();
  if (s?.sessionId) await createAdminClient().from("mode_absen").delete().eq("session_id", s.sessionId);
}
