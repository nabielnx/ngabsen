"use client";

import { Button } from "@/components/ui/button";
import { Field, PesanForm, useAksiForm } from "@/components/form";
import { simpanPin } from "./actions";

const PROPS_PIN = {
  type: "password",
  inputMode: "numeric",
  pattern: "\\d{6}",
  maxLength: 6,
  autoComplete: "off",
  required: true,
} as const;

/** Form PIN 6 angka. `mulai`: setelah disimpan langsung buka mode absen. */
export function FormPin({ mulai, tombol }: { mulai: boolean; tombol: string }) {
  const [state, action, pending] = useAksiForm(simpanPin);
  return (
    <form action={action} className="flex flex-col gap-3">
      {mulai && <input type="hidden" name="mulai" value="1" />}
      <div className="grid grid-cols-2 gap-3">
        <Field label="PIN (6 angka)" id={`pin-${mulai}`} name="pin" {...PROPS_PIN} />
        <Field label="Ulangi PIN" id={`ulangi-${mulai}`} name="ulangi" {...PROPS_PIN} />
      </div>
      <PesanForm state={state} tampilkanOk />
      <Button type="submit" variant={mulai ? "default" : "outline"} disabled={pending}>
        {pending ? "Menyimpan…" : tombol}
      </Button>
    </form>
  );
}
