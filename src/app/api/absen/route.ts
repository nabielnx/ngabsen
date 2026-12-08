import type { NextRequest } from "next/server";
import { getProfil } from "@/lib/auth";
import { sedangModeAbsen } from "@/lib/mode-absen";
import { bacaForm, gagal, prosesAbsen } from "@/lib/proses-absen";

/**
 * POST /api/absen (multipart/form-data: jenis, foto)
 * Absen dari HP karyawan. Identitas dari sesi, bukan dari body.
 */
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const profil = await getProfil();
  if (!profil) return gagal("Sesi berakhir. Silakan masuk lagi.", 401);
  if (!profil.aktif) return gagal("Akun Anda nonaktif. Hubungi admin.", 403);
  if (profil.role !== "karyawan" || (await sedangModeAbsen())) {
    return gagal("Hanya akun karyawan yang bisa absen dari halaman ini.", 403);
  }

  const form = await bacaForm(request);
  if (!form) return gagal("Data tidak valid.", 400);
  return prosesAbsen(profil.id, form);
}
