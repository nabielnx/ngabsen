"use client";

import { LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FormDialog } from "@/components/form";
import { logout } from "@/app/(auth)/login/actions";
import { keluarModeAbsen } from "./actions";

/** Tombol kecil "Admin" di layar absen: kembali ke panel admin dengan PIN. */
export function PinAdmin() {
  return (
    <FormDialog
      trigger={<Button variant="ghost" size="sm" className="text-muted-foreground"><LockKeyhole /> Admin</Button>}
      judul="Masukkan PIN admin"
      action={keluarModeAbsen}
      tombol="Buka panel admin"
      footer={
        <form action={logout}>
          <Button type="submit" variant="ghost" className="w-full text-muted-foreground">
            Lupa PIN? Keluar akun
          </Button>
        </form>
      }
    >
      <Field
        label="PIN (6 angka)"
        id="pin-admin"
        name="pin"
        type="password"
        inputMode="numeric"
        pattern="\d{6}"
        maxLength={6}
        autoComplete="off"
        required
        autoFocus
      />
    </FormDialog>
  );
}
