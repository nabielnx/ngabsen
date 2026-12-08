import { adminDb, AKUN } from "./helpers";
import { buatAkun } from "../src/lib/kelola-akun";

/** Siapkan data uji bersih di Supabase lokal. JANGAN dijalankan ke database produksi. */
export default async function globalSetup() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  if (!/127\.0\.0\.1|localhost/.test(url)) {
    throw new Error(`E2E hanya boleh ke Supabase lokal, bukan ${url}`);
  }
  const db = adminDb();

  const { data: lama } = await db.from("profiles").select("id").like("username", "e2e-%");
  for (const p of lama ?? []) await db.auth.admin.deleteUser(p.id);
  await db.from("libur_toko").delete().gte("tanggal", "1900-01-01");

  await buatAkun(db, { ...AKUN.admin, role: "admin" });
  await buatAkun(db, { ...AKUN.budi, noHp: AKUN.budi.hp, role: "karyawan" });
  await buatAkun(db, { ...AKUN.sari, noHp: AKUN.sari.hp, role: "karyawan" });
  await buatAkun(db, { ...AKUN.dewi, role: "karyawan" });

  await db.from("store_settings").update({ nama_toko: "Toko Uji" }).eq("id", true);
  await db.from("shifts").update({ jam_masuk: "07:15", jam_pulang: "19:20", toleransi_menit: 5 }).gte("id", 0);
}
