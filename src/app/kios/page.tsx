import { JamServer } from "@/components/jam-server";
import { requireModeAbsen } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatTanggalPanjang, tanggalJakarta, waktuServerMs } from "@/lib/waktu";
import { KiosAbsen } from "./kios-absen";
import { PinAdmin } from "./pin-admin";

export const metadata = { title: "Mode Absen" };
export const dynamic = "force-dynamic";

/**
 * Layar absen di tablet admin. Hak admin di DB dicabut selama mode absen,
 * sehingga data dibaca lewat service role setelah requireModeAbsen().
 */
export default async function KiosPage() {
  await requireModeAbsen();
  const hariIni = tanggalJakarta();
  const db = createAdminClient();
  const [{ data: toko }, { data: karyawan }, { data: absen }, { data: aktivitas }, { data: jenisAktivitas }] =
    await Promise.all([
      db.from("store_settings").select("nama_toko").single(),
      db.from("profiles").select("id, nama, foto_profil").eq("role", "karyawan").eq("aktif", true).order("nama"),
      db.from("attendance").select("user_id, jam_masuk, jam_pulang").eq("tanggal", hariIni),
      db
        .from("attendance_activities")
        .select("id, user_id, nama_aktivitas, batas_menit, jam_mulai, jam_selesai")
        .eq("tanggal", hariIni),
      db
        .from("activity_types")
        .select("id, nama, jam_anjuran, batas_menit")
        .eq("aktif", true)
        .order("urutan")
        .order("id"),
    ]);
  const absenPer = new Map((absen ?? []).map((a) => [a.user_id, a]));
  const aktifPer = new Map<string, { id: number; nama_aktivitas: string; batas_menit: number; jam_mulai: string }>();
  const shiftPer = new Map<string, string>();
  for (const a of aktivitas ?? []) {
    if (!a.jam_selesai) aktifPer.set(a.user_id, a);
    if (/shift\s*[12]/i.test(a.nama_aktivitas)) shiftPer.set(a.user_id, a.nama_aktivitas);
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col gap-6 p-4 md:p-8">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
        <div>
          <h1 className="text-xl font-bold">{toko?.nama_toko ?? "Absensi Toko"}</h1>
          <p className="text-sm text-muted-foreground">{formatTanggalPanjang(hariIni)}</p>
        </div>
        <p className="text-5xl font-extrabold tracking-tight tabular-nums">
          <JamServer serverNowMs={waktuServerMs()} />
        </p>
      </header>
      <KiosAbsen
        hariIni={hariIni}
        jenisAktivitas={jenisAktivitas ?? []}
        karyawan={(karyawan ?? []).map((k) => ({
          id: k.id,
          nama: k.nama,
          fotoProfil: k.foto_profil,
          jamMasuk: absenPer.get(k.id)?.jam_masuk ?? null,
          jamPulang: absenPer.get(k.id)?.jam_pulang ?? null,
          aktivitasAktif: aktifPer.get(k.id) ?? null,
          shiftTerpilih: shiftPer.get(k.id) ?? null,
        }))}
      />
      <footer className="mt-auto flex justify-end">
        <PinAdmin />
      </footer>
    </main>
  );
}
