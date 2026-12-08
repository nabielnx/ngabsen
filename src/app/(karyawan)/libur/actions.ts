"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { sedangModeAbsen } from "@/lib/mode-absen";
import { createClient } from "@/lib/supabase/server";
import { parseForm, type FormState } from "@/lib/form";
import { BATAS_MUNDUR_HARI, denganRentang, MAKS_HARI_PENGAJUAN, rentangTanggal } from "@/lib/libur";
import { terjemahkanError } from "@/lib/pesan-error";
import { tambahHari, tanggalJakarta } from "@/lib/waktu";

const schema = denganRentang(
  z.object({ ...rentangTanggal, alasan: z.string().trim().min(3, "Isi alasan (minimal 3 huruf)").max(500) }),
  MAKS_HARI_PENGAJUAN,
);

export async function ajukanLibur(_prev: FormState, fd: FormData): Promise<FormState> {
  const profil = await requireUser();
  if (profil.role !== "karyawan" || (await sedangModeAbsen())) return { error: "Hanya karyawan yang bisa mengajukan libur." };
  const r = parseForm(schema, fd);
  if (!r.success) return { error: r.error };
  const d = r.data;
  // Juga ditegakkan RLS; dicek di sini agar pesannya jelas.
  if (d.tanggal_mulai < tambahHari(tanggalJakarta(), -BATAS_MUNDUR_HARI)) {
    return { error: `Pengajuan untuk tanggal lampau maksimal ${BATAS_MUNDUR_HARI} hari ke belakang.` };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("pengajuan_libur").insert({ user_id: profil.id, ...d });
  if (error) return { error: terjemahkanError(error, "Gagal mengirim pengajuan.").pesan };
  revalidatePath("/libur");
  return { ok: "Pengajuan terkirim. Menunggu persetujuan admin." };
}

export async function batalkanLibur(fd: FormData) {
  const profil = await requireUser();
  if (profil.role !== "karyawan" || (await sedangModeAbsen())) return;
  const id = Number(fd.get("id"));
  if (!Number.isInteger(id)) return;
  const supabase = await createClient();
  // RLS: hanya milik sendiri & masih 'menunggu'
  await supabase.from("pengajuan_libur").delete().eq("id", id).eq("user_id", profil.id).eq("status", "menunggu");
  revalidatePath("/libur");
}
