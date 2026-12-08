"use server";

import { redirect } from "next/navigation";
import { requireModeAbsen } from "@/lib/auth";
import { akhiriModeAbsen, cekPin } from "@/lib/mode-absen";
import { pinSchema } from "@/lib/pin";
import { pesanDari, type FormState } from "@/lib/form";

const PESAN = {
  salah: "PIN salah.",
  terkunci: "Salah 5 kali. Coba lagi 5 menit lagi.",
  belum_ada: "PIN belum dibuat. Pakai “Lupa PIN”.",
} as const;

/** Keluar dari mode absen ke panel admin, hanya dengan PIN yang benar. */
export async function keluarModeAbsen(_prev: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireModeAbsen();
  const pin = pinSchema.safeParse(fd.get("pin"));
  if (!pin.success) return { error: "PIN harus 6 angka." };
  try {
    const hasil = await cekPin(admin.id, pin.data);
    if (hasil !== "ok") return { error: PESAN[hasil] };
    await akhiriModeAbsen();
  } catch (e) {
    return { error: pesanDari(e) };
  }
  redirect("/admin");
}
