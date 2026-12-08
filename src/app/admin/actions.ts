"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { jamSchema, parseForm, type FormState } from "@/lib/form";
import { terjemahkanError } from "@/lib/pesan-error";
import { isTanggal } from "@/lib/waktu";

const koreksiSchema = z.object({
  user_id: z.uuid(),
  tanggal: z.string().refine(isTanggal, "Tanggal tidak valid"),
  jam_masuk: jamSchema,
  jam_pulang: z.union([jamSchema, z.literal("")]),
  catatan: z.string().trim().min(3, "Isi alasan koreksi").max(300),
});

export async function koreksiAbsen(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const r = parseForm(koreksiSchema, fd);
  if (!r.success) return { error: r.error };
  const d = r.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc("koreksi_absen", {
    p_user_id: d.user_id,
    p_tanggal: d.tanggal,
    p_jam_masuk: d.jam_masuk,
    p_jam_pulang: d.jam_pulang || undefined, // kosong = belum pulang (NULL)
    p_catatan: d.catatan,
  });
  if (error) return { error: terjemahkanError(error, `Gagal menyimpan: ${error.message}`).pesan };
  revalidatePath("/admin", "layout");
  return { ok: "Koreksi tersimpan." };
}
