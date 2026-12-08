/**
 * Isi data contoh realistis untuk pengembangan LOKAL (10 karyawan + riwayat absen bulan ini).
 * Menolak berjalan bila NEXT_PUBLIC_SUPABASE_URL bukan lokal.
 *
 *   npm run db:seed:lokal
 */
import { buatAkun } from "../src/lib/kelola-akun";
import { buatClientSecret } from "../src/lib/supabase/secret";
import { tambahHari, tanggalJakarta } from "../src/lib/waktu";

const KARYAWAN_CONTOH = [
  { username: "budi", nama: "Budi Santoso", noHp: "081210000001" },
  { username: "siti", nama: "Siti Aminah", noHp: "081210000002" },
  { username: "agus", nama: "Agus Pratama", noHp: "081210000003" },
  { username: "rina", nama: "Rina Wulandari", noHp: "081210000004" },
  { username: "hendra", nama: "Hendra Wijaya", noHp: "081210000005" },
  { username: "dewi", nama: "Dewi Lestari", noHp: "081210000006" },
  { username: "rizky", nama: "Rizky Ramadhan", noHp: "081210000007" },
  { username: "yanti", nama: "Yanti Kusuma", noHp: "081210000008" },
  { username: "fajar", nama: "Fajar Nugroho", noHp: "081210000009" },
  { username: "nurul", nama: "Nurul Hidayah", noHp: "081210000010" },
];

const PASSWORD_CONTOH = "karyawan123";

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  if (!/127\.0\.0\.1|localhost/.test(url)) {
    throw new Error(`Seed lokal hanya boleh ke Supabase lokal, bukan ${url}`);
  }

  const db = buatClientSecret();
  const hariIni = tanggalJakarta();
  const awalBulan = `${hariIni.slice(0, 7)}-01`;

  // 1. Bersihkan semua akun & data sisa tes E2E
  const { data: e2e } = await db.from("profiles").select("id").like("username", "e2e-%");
  for (const p of e2e ?? []) await db.auth.admin.deleteUser(p.id);
  await db.from("libur_toko").delete().eq("keterangan", "Libur uji");

  // 2. Pastikan pengaturan toko & shift rapi
  await db.from("store_settings").update({ nama_toko: "Toko Grosir Makmur" }).eq("id", true);
  const { data: shift } = await db.from("shifts").select("*").order("id").limit(1).single();
  if (!shift) throw new Error("Shift default tidak ditemukan.");

  // 3. Pastikan admin ada
  const { data: adminRow } = await db.from("profiles").select("id").eq("role", "admin").limit(1).maybeSingle();
  const adminId = adminRow?.id ?? (await buatAkun(db, {
    nama: "Admin Toko",
    username: "admin",
    password: "gantiPassword123",
    role: "admin",
  })).id;

  // 4. Pastikan 10 karyawan contoh ada & mulai bekerja awal bulan ini
  const ids = new Map<string, string>();
  for (const k of KARYAWAN_CONTOH) {
    const { data: existing } = await db.from("profiles").select("id").eq("username", k.username).maybeSingle();
    let id = existing?.id;
    if (!id) {
      id = (await buatAkun(db, { ...k, password: PASSWORD_CONTOH, role: "karyawan" })).id;
    }
    await db
      .from("profiles")
      .update({ nama: k.nama, no_hp: k.noHp, aktif: true, tanggal_mulai: awalBulan, nonaktif_sejak: null })
      .eq("id", id);
    ids.set(k.username, id);
  }

  // 5. Isi contoh riwayat absen & libur dari awal bulan sampai kemarin (hanya hari sebelum hari ini)
  const tanggalLalu: string[] = [];
  for (let t = awalBulan; t < hariIni; t = tambahHari(t, 1)) tanggalLalu.push(t);

  for (const [idx, k] of KARYAWAN_CONTOH.entries()) {
    const userId = ids.get(k.username)!;
    // Bersihkan data bulan ini untuk akun contoh agar idempoten saat dijalankan ulang
    await db.from("attendance").delete().eq("user_id", userId).gte("tanggal", awalBulan);
    await db.from("pengajuan_libur").delete().eq("user_id", userId).gte("tanggal_mulai", awalBulan);

    const rows: Array<{
      user_id: string;
      tanggal: string;
      shift_id: number;
      jadwal_masuk: string;
      jadwal_pulang: string;
      toleransi_menit: number;
      jam_masuk: string;
      jam_pulang: string | null;
      status: "tepat_waktu" | "telat";
      telat_menit: number;
      via_tablet_masuk: boolean;
      via_tablet_pulang: boolean;
    }> = [];

    for (const [dIdx, tgl] of tanggalLalu.entries()) {
      // Skenario bervariasi per karyawan agar seluruh kolom Rekap langsung terlihat
      const adalahLiburPribadi = (idx === 1 && dIdx === 2) || (idx === 5 && dIdx === 4);
      const adalahAlpa = (idx === 2 && dIdx === 3) || (idx === 6 && dIdx === 1);
      if (adalahLiburPribadi || adalahAlpa) continue;

      const adalahTelat = (idx === 0 && dIdx === 1) || (idx === 2 && dIdx === 0) || (idx === 4 && dIdx === 2) || (idx === 8 && dIdx === 4);
      const lupaPulang = (idx === 3 && dIdx === tanggalLalu.length - 1) || (idx === 7 && dIdx === 2);
      const pulangCepat = idx === 9 && dIdx === 1;
      const viaTablet = idx % 3 === 2;

      const menitMasuk = adalahTelat ? 25 + ((idx * 7 + dIdx * 5) % 25) : 5 + ((idx * 3 + dIdx * 2) % 14);
      const jamMasukStr = `${tgl}T07:${String(menitMasuk).padStart(2, "0")}:00+07:00`;
      const telatMenit = adalahTelat ? Math.max(0, menitMasuk - 15) : 0;

      const jamPulangStr = lupaPulang
        ? null
        : pulangCepat
          ? `${tgl}T17:30:00+07:00`
          : `${tgl}T19:${String(20 + ((idx + dIdx) % 15)).padStart(2, "0")}:00+07:00`;

      rows.push({
        user_id: userId,
        tanggal: tgl,
        shift_id: shift.id,
        jadwal_masuk: shift.jam_masuk,
        jadwal_pulang: shift.jam_pulang,
        toleransi_menit: shift.toleransi_menit,
        jam_masuk: jamMasukStr,
        jam_pulang: jamPulangStr,
        status: adalahTelat ? "telat" : "tepat_waktu",
        telat_menit: telatMenit,
        via_tablet_masuk: viaTablet,
        via_tablet_pulang: viaTablet && !lupaPulang,
      });
    }

    if (rows.length > 0) {
      const { error } = await db.from("attendance").insert(rows);
      if (error) throw new Error(`Gagal insert attendance ${k.username}: ${error.message}`);
    }

    // Libur pribadi disetujui untuk Siti (hari ke-3) & Dewi (hari ke-5)
    if (idx === 1 && tanggalLalu[2]) {
      await db.from("pengajuan_libur").insert({
        user_id: userId,
        tanggal_mulai: tanggalLalu[2],
        tanggal_selesai: tanggalLalu[2],
        alasan: "Urusan keluarga",
        status: "disetujui",
        diputuskan_oleh: adminId,
        diputuskan_at: new Date().toISOString(),
      });
    }
    if (idx === 5 && tanggalLalu[4]) {
      await db.from("pengajuan_libur").insert({
        user_id: userId,
        tanggal_mulai: tanggalLalu[4],
        tanggal_selesai: tanggalLalu[4],
        alasan: "Sakit demam",
        status: "disetujui",
        diputuskan_oleh: adminId,
        diputuskan_at: new Date().toISOString(),
      });
    }
    // 1 pengajuan menunggu untuk Fajar minggu depan
    if (idx === 8) {
      const tglDepan = tambahHari(hariIni, 4);
      await db.from("pengajuan_libur").insert({
        user_id: userId,
        tanggal_mulai: tglDepan,
        tanggal_selesai: tglDepan,
        alasan: "Keperluan keluarga",
        status: "menunggu",
      });
    }
  }

  console.log(`Selesai: 10 karyawan contoh & riwayat absen ${awalBulan}..${tambahHari(hariIni, -1)} siap.`);
  console.log(`Password default karyawan contoh: ${PASSWORD_CONTOH}`);
}

main().catch((e) => {
  console.error("GAGAL:", e instanceof Error ? e.message : e);
  process.exit(1);
});
