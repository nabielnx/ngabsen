import type { NextRequest } from "next/server";
import { z } from "zod";
import { getProfil } from "@/lib/auth";
import { sedangModeAbsen } from "@/lib/mode-absen";
import { createAdminClient } from "@/lib/supabase/admin";
import { bacaForm, gagal, prosesAbsen } from "@/lib/proses-absen";

/**
 * POST /api/kios/absen (multipart/form-data: user_id, jenis, foto)
 * Absen lewat tablet admin yang sedang mode absen. Karyawan dipilih dari daftar nama,
 * selfie menjadi bukti, jam divalidasi di server.
 */
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const admin = await getProfil();
  if (!admin?.aktif || admin.role !== "admin") return gagal("Sesi berakhir. Minta admin masuk lagi.", 401);
  if (!(await sedangModeAbsen())) return gagal("Mode absen belum dibuka.", 403);

  const form = await bacaForm(request);
  if (!form) return gagal("Data tidak valid.", 400);

  const userId = z.uuid().safeParse(form.get("user_id"));
  if (!userId.success) return gagal("Pilih nama karyawan.", 400);

  const { data: profil } = await createAdminClient()
    .from("profiles")
    .select("role, aktif")
    .eq("id", userId.data)
    .maybeSingle();
  if (!profil || profil.role !== "karyawan" || !profil.aktif) return gagal("Karyawan tidak ditemukan.", 404);

  return prosesAbsen(userId.data, form, { viaTablet: true });
}
