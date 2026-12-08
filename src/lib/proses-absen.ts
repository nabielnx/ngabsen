import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { BUCKET_SELFIE, MAKS_FOTO_BYTES } from "@/lib/foto";
import { terjemahkanError } from "@/lib/pesan-error";
import { tanggalJakarta } from "@/lib/waktu";

/**
 * Inti absen untuk /api/absen (HP karyawan) dan /api/kios/absen (tablet toko).
 * Jam = now() database, tanggal = Asia/Jakarta, foto JPEG wajib disimpan di bucket privat.
 */
const schema = z.object({
  jenis: z.enum(["masuk", "pulang"]),
});

export function gagal(pesan: string, status: number, kode?: string | null) {
  return NextResponse.json({ ok: false, pesan, kode: kode ?? undefined }, { status });
}

function gagalDb(err: { message: string; details?: string | null }) {
  const { pesan, http, kode } = terjemahkanError(err);
  return gagal(pesan, http, kode);
}

export async function prosesAbsen(userId: string, form: FormData, opsi: { viaTablet?: boolean } = {}) {
  const parsed = schema.safeParse({ jenis: form.get("jenis") });
  if (!parsed.success) return gagal("Permintaan tidak valid.", 400);
  const { jenis } = parsed.data;

  const foto = form.get("foto");
  if (!(foto instanceof Blob) || foto.size === 0) return gagal("Foto selfie wajib.", 400);
  if (foto.size > MAKS_FOTO_BYTES) return gagal("Ukuran foto terlalu besar.", 413);
  const bytes = new Uint8Array(await foto.arrayBuffer());
  if (!(bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff)) {
    return gagal("Foto harus berformat JPEG.", 400);
  }

  const admin = createAdminClient();
  const args = { p_user_id: userId, p_jenis: jenis };

  // Validasi aturan absen (urutan masuk/pulang, akun aktif) sebelum upload foto.
  const cek = await admin.rpc("catat_absen", { ...args, p_foto: "", p_dry_run: true });
  if (cek.error) return gagalDb(cek.error);

  const path = `${userId}/${tanggalJakarta()}_${jenis}_${crypto.randomUUID().slice(0, 8)}.jpg`;
  const up = await admin.storage.from(BUCKET_SELFIE).upload(path, bytes, { contentType: "image/jpeg", upsert: false });
  if (up.error) return gagal("Gagal mengunggah foto. Coba lagi.", 502);

  // Catat absen secara atomik; hapus foto bila gagal agar tidak meninggalkan sampah storage.
  const res = await admin.rpc("catat_absen", { ...args, p_foto: path, p_dry_run: false });
  if (res.error || !res.data) {
    await admin.storage.from(BUCKET_SELFIE).remove([path]);
    return gagalDb(res.error ?? { message: "" });
  }
  const row = res.data;

  if (opsi.viaTablet) {
    await admin.from("attendance").update(jenis === "masuk" ? { via_tablet_masuk: true } : { via_tablet_pulang: true }).eq("id", row.id);
  }

  return NextResponse.json({
    ok: true,
    jenis,
    jam: jenis === "masuk" ? row.jam_masuk : row.jam_pulang,
    status: row.status,
    telat_menit: row.telat_menit,
  });
}

export async function bacaForm(request: Request): Promise<FormData | null> {
  try {
    return await request.formData();
  } catch {
    return null;
  }
}
