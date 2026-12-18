import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { BUCKET_SELFIE, MAKS_FOTO_BYTES } from "@/lib/foto";
import { terjemahkanError } from "@/lib/pesan-error";
import { gagal } from "@/lib/proses-absen";
import { tanggalJakarta } from "@/lib/waktu";

/**
 * Pencatatan aktivitas tengah hari (Istirahat, Mandi, Isoma) untuk /api/aktivitas & /api/kios/aktivitas.
 * Jam = now() database, foto selfie JPEG wajib diunggah ke bucket privat.
 */
const schema = z.discriminatedUnion("aksi", [
  z.object({
    aksi: z.literal("mulai"),
    activity_type_id: z.coerce.number().int().positive(),
  }),
  z.object({
    aksi: z.literal("selesai"),
  }),
]);

export async function prosesAktivitas(
  userId: string,
  form: FormData,
  opsi: { viaTablet?: boolean } = {},
) {
  const parsed = schema.safeParse({
    aksi: form.get("aksi"),
    activity_type_id: form.get("activity_type_id") ?? undefined,
  });
  if (!parsed.success) return gagal("Permintaan tidak valid.", 400);

  const foto = form.get("foto");
  if (!(foto instanceof Blob) || foto.size === 0) return gagal("Foto selfie wajib.", 400);
  if (foto.size > MAKS_FOTO_BYTES) return gagal("Ukuran foto terlalu besar.", 413);
  const bytes = new Uint8Array(await foto.arrayBuffer());
  if (!(bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff)) {
    return gagal("Foto harus berformat JPEG.", 400);
  }

  const admin = createAdminClient();
  const aksi = parsed.data.aksi;
  const typeId = parsed.data.aksi === "mulai" ? parsed.data.activity_type_id : null;
  const args = {
    p_user_id: userId,
    p_aksi: aksi,
    p_activity_type_id: typeId,
  };

  const cek = await admin.rpc("catat_aktivitas", { ...args, p_foto: "", p_dry_run: true });
  if (cek.error) {
    const { pesan, http, kode } = terjemahkanError(cek.error);
    return gagal(pesan, http, kode);
  }

  const path = `${userId}/${tanggalJakarta()}_aktivitas_${aksi}_${crypto.randomUUID().slice(0, 8)}.jpg`;
  const up = await admin.storage.from(BUCKET_SELFIE).upload(path, bytes, { contentType: "image/jpeg", upsert: false });
  if (up.error) return gagal("Gagal mengunggah foto. Coba lagi.", 502);

  const res = await admin.rpc("catat_aktivitas", { ...args, p_foto: path, p_dry_run: false });
  if (res.error || !res.data) {
    await admin.storage.from(BUCKET_SELFIE).remove([path]);
    const { pesan, http, kode } = terjemahkanError(res.error ?? { message: "" });
    return gagal(pesan, http, kode);
  }
  const row = res.data;

  if (opsi.viaTablet) {
    await admin
      .from("attendance_activities")
      .update(aksi === "mulai" ? { via_tablet_mulai: true } : { via_tablet_selesai: true })
      .eq("id", row.id);
  }

  return NextResponse.json({
    ok: true,
    aksi,
    aktivitas: row,
  });
}
