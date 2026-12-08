"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, PesanForm } from "@/components/form";
import { RentangTanggal } from "@/components/rentang-tanggal";
import type { FormState } from "@/lib/form";
import { ajukanLibur } from "./actions";

export function FormLibur({ hariIni }: { hariIni: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(ajukanLibur, {});
  return (
    <form action={action} className="flex flex-col gap-3">
      <RentangTanggal hariIni={hariIni} prefix="tanggal" />
      <Field label="Alasan" id="alasan" name="alasan" required maxLength={500} placeholder="mis. acara keluarga" />
      <PesanForm state={state} tampilkanOk />
      <Button type="submit" disabled={pending}>{pending ? "Mengirim…" : "Kirim pengajuan"}</Button>
    </form>
  );
}
