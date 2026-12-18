/**
 * Retensi foto selfie: hapus foto yang lebih tua dari N hari (default 30).
 * Data jam absen TETAP disimpan; kolom foto dikosongkan dan foto_dihapus_at diisi.
 *
 *   npm run foto:hapus-lama              # jalankan (pakai .env.local)
 *   npm run foto:hapus-lama -- --dry-run # hanya tampilkan apa yang akan dihapus
 *   npm run foto:hapus-lama -- --hari 120
 *
 * Di GitHub Actions dijalankan harian (.github/workflows/retensi-foto.yml) dengan
 * NEXT_PUBLIC_SUPABASE_URL & SUPABASE_SECRET_KEY dari repository secrets.
 * Penghapusan WAJIB lewat Storage API (bukan SQL) agar file benar-benar terhapus.
 */
import { parseArgs } from "node:util";
import { BUCKET_SELFIE as BUCKET, RETENSI_FOTO_HARI } from "../src/lib/foto";
import { buatClientSecret } from "../src/lib/supabase/secret";
import { tambahHari, tanggalJakarta } from "../src/lib/waktu";

const { values } = parseArgs({
  options: {
    "dry-run": { type: "boolean", default: false },
    hari: { type: "string", default: String(RETENSI_FOTO_HARI) },
  },
});

const dryRun = values["dry-run"]!;
const hari = Number(values.hari);
if (!Number.isInteger(hari) || hari < 30) throw new Error("--hari minimal 30");

const db = buatClientSecret();

/** Foto dengan tanggal < batas akan dihapus. */
const batas = tambahHari(tanggalJakarta(), -hari);

async function hapusObjek(paths: string[]): Promise<void> {
  for (let i = 0; i < paths.length; i += 1000) {
    const potong = paths.slice(i, i + 1000);
    if (dryRun) continue;
    const { error } = await db.storage.from(BUCKET).remove(potong);
    if (error) throw new Error(`Gagal menghapus objek: ${error.message}`);
  }
}

/** 1) Foto yang tercatat di tabel attendance. */
async function bersihkanTercatat(): Promise<number> {
  let total = 0;
  for (;;) {
    const { data, error } = await db
      .from("attendance")
      .select("id, foto_masuk, foto_pulang")
      .lt("tanggal", batas)
      .or("foto_masuk.not.is.null,foto_pulang.not.is.null")
      .order("id")
      .limit(500);
    if (error) throw new Error(error.message);
    if (!data || data.length === 0) break;

    const paths = data.flatMap((r) => [r.foto_masuk, r.foto_pulang]).filter((p): p is string => !!p);
    await hapusObjek(paths);
    total += paths.length;
    if (dryRun) {
      console.log(`[dry-run] ${paths.length} foto dari ${data.length} baris absensi`);
      break; // tidak ada perubahan data, hindari loop tanpa akhir
    }
    const { error: e2 } = await db
      .from("attendance")
      .update({ foto_masuk: null, foto_pulang: null, foto_dihapus_at: new Date().toISOString() })
      .in("id", data.map((r) => r.id));
    if (e2) throw new Error(e2.message);
  }
  return total;
}

/** 1b) Foto yang tercatat di tabel attendance_activities. */
async function bersihkanAktivitas(): Promise<number> {
  let total = 0;
  for (;;) {
    const { data, error } = await db
      .from("attendance_activities")
      .select("id, foto_mulai, foto_selesai")
      .lt("tanggal", batas)
      .or("foto_mulai.not.is.null,foto_selesai.not.is.null")
      .order("id")
      .limit(500);
    if (error) throw new Error(error.message);
    if (!data || data.length === 0) break;

    const paths = data.flatMap((r) => [r.foto_mulai, r.foto_selesai]).filter((p): p is string => !!p);
    await hapusObjek(paths);
    total += paths.length;
    if (dryRun) {
      console.log(`[dry-run] ${paths.length} foto dari ${data.length} baris aktivitas`);
      break;
    }
    const { error: e2 } = await db
      .from("attendance_activities")
      .update({ foto_mulai: null, foto_selesai: null, foto_dihapus_at: new Date().toISOString() })
      .in("id", data.map((r) => r.id));
    if (e2) throw new Error(e2.message);
  }
  return total;
}

/**
 * 2) Sapu bersih objek "yatim" (mis. upload yang gagal dicatat) berdasarkan
 *    tanggal di nama file: <user_id>/<YYYY-MM-DD>_<jenis>_<acak>.jpg
 */
async function bersihkanYatim(): Promise<number> {
  let total = 0;
  const { data: folder, error } = await db.storage.from(BUCKET).list("", { limit: 1000 });
  if (error) throw new Error(error.message);
  for (const f of folder ?? []) {
    if (f.id) continue; // file di root (bukan folder) — abaikan
    // Kumpulkan dulu semua nama (agar paginasi tidak bergeser), baru hapus.
    const lama: string[] = [];
    for (let offset = 0; ; offset += 1000) {
      const { data: isi, error: e } = await db.storage
        .from(BUCKET)
        .list(f.name, { limit: 1000, offset, sortBy: { column: "name", order: "asc" } });
      if (e) throw new Error(e.message);
      for (const o of isi ?? []) {
        if (/^\d{4}-\d{2}-\d{2}_/.test(o.name) && o.name.slice(0, 10) < batas) lama.push(`${f.name}/${o.name}`);
      }
      if (!isi || isi.length < 1000) break;
    }
    await hapusObjek(lama);
    total += lama.length;
  }
  return total;
}

async function main() {
  console.log(`Retensi foto: hapus foto sebelum ${batas} (${hari} hari)${dryRun ? " [DRY RUN]" : ""}`);
  const tercatat = (await bersihkanTercatat()) + (await bersihkanAktivitas());
  const yatim = await bersihkanYatim();
  console.log(`Selesai: ${tercatat} foto tercatat + ${yatim} foto yatim ${dryRun ? "akan" : ""} dihapus.`);
}

main().catch((e) => {
  console.error("GAGAL:", e instanceof Error ? e.message : e);
  process.exit(1);
});
