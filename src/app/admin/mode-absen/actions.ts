"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { adaPin, aturPin, mulaiModeAbsen } from "@/lib/mode-absen";
import { pinSchema } from "@/lib/pin";
import { parseForm, pesanDari, type FormState } from "@/lib/form";

const schemaPinBaru = z
  .object({ pin: pinSchema, ulangi: z.string() })
  .refine((d) => d.pin === d.ulangi, "Ulangi PIN tidak sama");

/** Buat atau ganti PIN. Bila `mulai` = "1", langsung masuk mode absen. */
export async function simpanPin(_prev: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const r = parseForm(schemaPinBaru, fd);
  if (!r.success) return { error: r.error };
  try {
    await aturPin(admin.id, r.data.pin);
    if (fd.get("mulai") === "1") await mulaiModeAbsen();
  } catch (e) {
    return { error: pesanDari(e) };
  }
  if (fd.get("mulai") === "1") redirect("/kios");
  return { ok: "PIN baru tersimpan." };
}

export async function bukaModeAbsen(): Promise<void> {
  const admin = await requireAdmin();
  if (!(await adaPin(admin.id))) redirect("/admin/mode-absen");
  await mulaiModeAbsen();
  redirect("/kios");
}
