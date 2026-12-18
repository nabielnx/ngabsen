import { JamServer } from "@/components/jam-server";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getPengaturan, shiftEfektif } from "@/lib/data";
import { formatJam, formatTanggalPanjang, formatTime, tanggalJakarta, waktuServerMs } from "@/lib/waktu";
import { AbsenPanel } from "./absen-panel";

export const metadata = { title: "Absen · Absensi Toko" };

export default async function AbsenPage() {
  const supabase = await createClient();
  const hariIni = tanggalJakarta();
  const [profil, pengaturan, shiftRes, liburTokoRes] = await Promise.all([
    requireUser(),
    getPengaturan(),
    supabase.from("shifts").select("*"),
    supabase.from("libur_toko").select("keterangan").eq("tanggal", hariIni).maybeSingle(),
  ]);
  const [absenRes, aktivitasRes, jenisAktivitasRes, liburRes] = await Promise.all([
    supabase
      .from("attendance")
      .select("jam_masuk, jam_pulang, jadwal_masuk, jadwal_pulang, status, telat_menit")
      .eq("user_id", profil.id)
      .eq("tanggal", hariIni)
      .maybeSingle(),
    supabase
      .from("attendance_activities")
      .select("id, activity_type_id, nama_aktivitas, batas_menit, jam_mulai, jam_selesai, durasi_menit, telat_kembali_menit")
      .eq("user_id", profil.id)
      .eq("tanggal", hariIni)
      .order("jam_mulai"),
    supabase
      .from("activity_types")
      .select("id, nama, jam_anjuran, batas_menit")
      .eq("aktif", true)
      .order("urutan")
      .order("id"),
    supabase
      .from("pengajuan_libur")
      .select("alasan")
      .eq("user_id", profil.id)
      .eq("status", "disetujui")
      .lte("tanggal_mulai", hariIni)
      .gte("tanggal_selesai", hariIni)
      .maybeSingle(),
  ]);

  const absen = absenRes.data;
  const shift = shiftEfektif(profil.shift_id, new Map((shiftRes.data ?? []).map((s) => [s.id, s])), pengaturan);
  const jadwalMasuk = absen?.jadwal_masuk ?? shift.jam_masuk;
  const jadwalPulang = absen?.jadwal_pulang ?? shift.jam_pulang;
  const libur = liburTokoRes.data?.keterangan ?? (liburRes.data ? `Libur: ${liburRes.data.alasan}` : null);

  return (
    <main className="flex flex-col gap-6 p-4">
      <header className="pt-2">
        <h1 className="text-xl font-bold">Halo, {profil.nama.split(" ")[0]}</h1>
        <p className="text-sm text-muted-foreground">{formatTanggalPanjang(hariIni)}</p>
      </header>

      <div className="flex flex-col items-center gap-1 py-4 text-center">
        <p className="text-6xl font-extrabold tracking-tight tabular-nums">
          <JamServer serverNowMs={waktuServerMs()} />
        </p>
        <p className="text-muted-foreground tabular-nums">
          {absen ? (
            <>
              Masuk {formatJam(absen.jam_masuk)}
              {absen.jam_pulang && <> · Pulang {formatJam(absen.jam_pulang)}</>}
              {absen.status === "telat" && <span className="text-telat"> · Telat {absen.telat_menit} mnt</span>}
            </>
          ) : libur ? (
            <span className="text-libur">{libur}</span>
          ) : (
            <>Masuk {formatTime(jadwalMasuk)} · Pulang {formatTime(jadwalPulang)}</>
          )}
        </p>
      </div>

      <AbsenPanel
        jamMasuk={absen?.jam_masuk ?? null}
        jamPulang={absen?.jam_pulang ?? null}
        jenisAktivitas={jenisAktivitasRes.data ?? []}
        aktivitasHariIni={aktivitasRes.data ?? []}
      />
    </main>
  );
}
