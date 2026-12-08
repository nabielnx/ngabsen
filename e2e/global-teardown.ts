import { adminDb } from "./helpers";

/** Bersihkan akun dan data uji E2E setelah tes selesai agar database lokal tetap bersih. */
export default async function globalTeardown() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  if (!/127\.0\.0\.1|localhost/.test(url)) return;
  const db = adminDb();

  const { data: uji } = await db.from("profiles").select("id").like("username", "e2e-%");
  for (const p of uji ?? []) {
    await db.auth.admin.deleteUser(p.id);
  }
  await db.from("libur_toko").delete().eq("keterangan", "Libur uji");
}
