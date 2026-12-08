"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, PesanForm } from "@/components/form";
import { PASSWORD_MIN } from "@/lib/akun";
import type { FormState } from "@/lib/form";
import { gantiPassword } from "@/app/(karyawan)/akun/actions";

export function FormGantiPassword() {
  const [state, action, pending] = useActionState<FormState, FormData>(gantiPassword, {});
  const propsBaru = { type: "password", autoComplete: "new-password", minLength: PASSWORD_MIN, required: true };
  return (
    <form action={action} className="flex flex-col gap-3">
      <h2 className="font-bold">Ganti password</h2>
      <Field
        label="Password lama"
        id="password_lama"
        name="password_lama"
        type="password"
        autoComplete="current-password"
        required
      />
      <Field label="Password baru" id="password" name="password" {...propsBaru} />
      <Field label="Ulangi password baru" id="konfirmasi" name="konfirmasi" {...propsBaru} />
      <PesanForm state={state} tampilkanOk />
      <Button type="submit" disabled={pending}>{pending ? "Menyimpan…" : "Simpan password"}</Button>
    </form>
  );
}
