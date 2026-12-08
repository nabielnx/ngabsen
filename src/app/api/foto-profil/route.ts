import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getProfil } from "@/lib/auth";
import { BUCKET_PROFIL, MAKS_PROFIL_BYTES } from "@/lib/foto";
import { sedangModeAbsen } from "@/lib/mode-absen";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const USER_PATH_RE = /^[0-9a-f-]{36}\/[\w.-]+\.jpg$/;
const TOKO_PATH_RE = /^toko\/[\w.-]+\.jpg$/;

function jsonError(pesan: string, status: number) {
  return NextResponse.json({ ok: false, pesan }, { status });
}

/**
 * GET /api/foto-profil?path=...
 * - toko/<file>.jpg: publik (tampil di halaman login).
 * - <user_id>/<file>.jpg: privat (pemilik foto atau admin, termasuk saat Mode Absen).
 */
export async function GET(request: NextRequest) {
  const path = request.nextUrl.searchParams.get("path") ?? "";
  const isToko = TOKO_PATH_RE.test(path);
  const isUser = USER_PATH_RE.test(path);
  if (!isToko && !isUser) return new NextResponse("Path tidak valid", { status: 400 });

  if (isUser) {
    const profil = await getProfil();
    if (!profil?.aktif) return new NextResponse("Unauthorized", { status: 401 });
    const pemilik = path.startsWith(`${profil.id}/`);
    if (!pemilik && profil.role !== "admin") return new NextResponse("Forbidden", { status: 403 });
  }

  const { data, error } = await createAdminClient().storage.from(BUCKET_PROFIL).download(path);
  if (error || !data) return new NextResponse("Foto tidak ditemukan", { status: 404 });

  return new NextResponse(data, {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": isToko ? "public, max-age=86400, immutable" : "private, max-age=86400, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

/** POST /api/foto-profil (multipart/form-data: foto, target="toko" | user_id?) */
export async function POST(request: NextRequest) {
  const profil = await getProfil();
  if (!profil?.aktif) return jsonError("Sesi berakhir. Silakan masuk lagi.", 401);
  if (await sedangModeAbsen()) return jsonError("Keluar dari mode absen dulu untuk mengubah foto.", 403);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return jsonError("Data tidak valid.", 400);
  }

  const foto = form.get("foto");
  if (!(foto instanceof Blob) || foto.size === 0) return jsonError("Pilih file foto terlebih dahulu.", 400);
  if (foto.size > MAKS_PROFIL_BYTES) return jsonError("Ukuran foto terlalu besar.", 413);
  const bytes = new Uint8Array(await foto.arrayBuffer());
  if (!(bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff)) {
    return jsonError("Format foto harus JPEG.", 400);
  }

  const admin = createAdminClient();

  if (form.get("target") === "toko") {
    if (profil.role !== "admin") return jsonError("Hanya admin yang bisa mengubah foto toko.", 403);
    const { data: lama } = await admin.from("store_settings").select("foto_toko").eq("id", true).single();
    const path = `toko/${crypto.randomUUID().slice(0, 12)}.jpg`;
    const up = await admin.storage.from(BUCKET_PROFIL).upload(path, bytes, { contentType: "image/jpeg", upsert: false });
    if (up.error) return jsonError("Gagal mengunggah foto. Coba lagi.", 502);

    const { error: errUpd } = await admin.from("store_settings").update({ foto_toko: path }).eq("id", true);
    if (errUpd) {
      await admin.storage.from(BUCKET_PROFIL).remove([path]);
      return jsonError("Gagal menyimpan foto toko.", 500);
    }
    if (lama?.foto_toko && lama.foto_toko !== path) {
      await admin.storage.from(BUCKET_PROFIL).remove([lama.foto_toko]);
    }
    revalidatePath("/login");
    revalidatePath("/admin/pengaturan");
    return NextResponse.json({ ok: true, path });
  }

  const targetRaw = form.get("user_id");
  let targetId = profil.id;
  if (typeof targetRaw === "string" && targetRaw.trim() !== "") {
    const parsed = z.uuid().safeParse(targetRaw);
    if (!parsed.success) return jsonError("ID akun tidak valid.", 400);
    targetId = parsed.data;
  }
  if (targetId !== profil.id && profil.role !== "admin") {
    return jsonError("Tidak punya izin mengubah foto akun ini.", 403);
  }

  const { data: lama, error: errLama } = await admin
    .from("profiles")
    .select("foto_profil")
    .eq("id", targetId)
    .maybeSingle();
  if (errLama || !lama) return jsonError("Akun tidak ditemukan.", 404);

  const path = `${targetId}/${crypto.randomUUID().slice(0, 12)}.jpg`;
  const up = await admin.storage.from(BUCKET_PROFIL).upload(path, bytes, { contentType: "image/jpeg", upsert: false });
  if (up.error) return jsonError("Gagal mengunggah foto. Coba lagi.", 502);

  const { error: errUpd } = await admin.from("profiles").update({ foto_profil: path }).eq("id", targetId);
  if (errUpd) {
    await admin.storage.from(BUCKET_PROFIL).remove([path]);
    return jsonError("Gagal menyimpan foto profil.", 500);
  }

  if (lama.foto_profil && lama.foto_profil !== path) {
    await admin.storage.from(BUCKET_PROFIL).remove([lama.foto_profil]);
  }

  return NextResponse.json({ ok: true, path });
}

/** DELETE /api/foto-profil?target=toko | ?user_id=... */
export async function DELETE(request: NextRequest) {
  const profil = await getProfil();
  if (!profil?.aktif) return jsonError("Sesi berakhir. Silakan masuk lagi.", 401);
  if (await sedangModeAbsen()) return jsonError("Keluar dari mode absen dulu untuk menghapus foto.", 403);

  const admin = createAdminClient();

  if (request.nextUrl.searchParams.get("target") === "toko") {
    if (profil.role !== "admin") return jsonError("Hanya admin yang bisa menghapus foto toko.", 403);
    const { data: lama } = await admin.from("store_settings").select("foto_toko").eq("id", true).single();
    const { error } = await admin.from("store_settings").update({ foto_toko: null }).eq("id", true);
    if (error) return jsonError("Gagal menghapus foto toko.", 500);
    if (lama?.foto_toko) {
      await admin.storage.from(BUCKET_PROFIL).remove([lama.foto_toko]);
    }
    revalidatePath("/login");
    revalidatePath("/admin/pengaturan");
    return NextResponse.json({ ok: true });
  }

  const targetParam = request.nextUrl.searchParams.get("user_id");
  let targetId = profil.id;
  if (targetParam) {
    const parsed = z.uuid().safeParse(targetParam);
    if (!parsed.success) return jsonError("ID akun tidak valid.", 400);
    targetId = parsed.data;
  }
  if (targetId !== profil.id && profil.role !== "admin") {
    return jsonError("Tidak punya izin menghapus foto akun ini.", 403);
  }

  const { data: lama } = await admin.from("profiles").select("foto_profil").eq("id", targetId).maybeSingle();
  if (!lama) return jsonError("Akun tidak ditemukan.", 404);

  const { error } = await admin.from("profiles").update({ foto_profil: null }).eq("id", targetId);
  if (error) return jsonError("Gagal menghapus foto profil.", 500);

  if (lama.foto_profil) {
    await admin.storage.from(BUCKET_PROFIL).remove([lama.foto_profil]);
  }
  return NextResponse.json({ ok: true });
}
