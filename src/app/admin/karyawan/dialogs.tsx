"use client";

import { useState } from "react";
import { ArrowLeft, KeyRound, Pencil, UserCheck, UserPlus, UserX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Field, FormDialog, PesanForm, useAksiForm } from "@/components/form";
import { UploadFotoProfil } from "@/components/upload-foto-profil";
import { PASSWORD_MIN } from "@/lib/akun";
import { editKaryawan, resetPassword, tambahKaryawan, ubahAktif } from "./actions";

export function TambahKaryawanDialog() {
  return (
    <FormDialog
      trigger={<Button size="sm"><UserPlus aria-hidden="true" /> Tambah</Button>}
      judul="Tambah karyawan"
      action={tambahKaryawan}
      tombol="Buat akun"
    >
      <Field label="Nama lengkap" id="nama" name="nama" required />
      <Field label="Username (untuk login)" id="username" name="username" required autoCapitalize="none" placeholder="mis. budi" pattern="[a-zA-Z0-9._\-]{3,32}" />
      <Field label="No. HP (opsional, bisa untuk login)" id="no_hp" name="no_hp" inputMode="tel" placeholder="08…" />
      <Field label={`Password awal (min. ${PASSWORD_MIN} karakter)`} id="password" name="password" required minLength={PASSWORD_MIN} />
    </FormDialog>
  );
}

type Akun = { id: string; nama: string; no_hp: string | null; tanggal_mulai: string; aktif: boolean; foto_profil: string | null };

/** Satu pintu untuk mengelola akun (tanpa modal bertumpuk): foto profil, edit data, reset password, (non)aktifkan. */
export function AturAkunDialog({ p, bisaNonaktif }: { p: Akun; bisaNonaktif: boolean }) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"edit" | "reset">("edit");
  const [editState, editAction, editPending] = useAksiForm(editKaryawan, () => setOpen(false));
  const [resetState, resetAction, resetPending] = useAksiForm(resetPassword, () => setMode("edit"));

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (!next) setMode("edit");
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger render={<Button variant="outline" size="sm" className="md:h-11 md:px-4 md:text-base"><Pencil aria-hidden="true" /> Atur</Button>} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{mode === "reset" ? `Reset password ${p.nama}` : p.nama}</DialogTitle>
        </DialogHeader>

        {mode === "reset" ? (
          <form action={resetAction} className="flex flex-col gap-3">
            <input type="hidden" name="id" value={p.id} />
            <Field
              label={`Password baru (min. ${PASSWORD_MIN} karakter)`}
              id={`pw-${p.id}`}
              name="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={PASSWORD_MIN}
              autoFocus
            />
            <PesanForm state={resetState} />
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={() => setMode("edit")} disabled={resetPending}>
                <ArrowLeft aria-hidden="true" /> Kembali
              </Button>
              <Button type="submit" className="flex-1" disabled={resetPending}>
                {resetPending ? "Menyimpan…" : "Simpan password baru"}
              </Button>
            </div>
          </form>
        ) : (
          <>
            <UploadFotoProfil userId={p.id} nama={p.nama} foto={p.foto_profil} />

            <form action={editAction} className="flex flex-col gap-3 border-t-[1.5px] border-border pt-3">
              <input type="hidden" name="id" value={p.id} />
              <Field label="Nama lengkap" id={`nama-${p.id}`} name="nama" required defaultValue={p.nama} />
              <Field label="No. HP" id={`hp-${p.id}`} name="no_hp" inputMode="tel" defaultValue={p.no_hp ?? ""} />
              <Field label="Mulai bekerja" id={`mulai-${p.id}`} name="tanggal_mulai" type="date" required defaultValue={p.tanggal_mulai} />
              <PesanForm state={editState} />
              <Button type="submit" disabled={editPending}>{editPending ? "Menyimpan…" : "Simpan"}</Button>
            </form>

            <div className="flex flex-col gap-2 border-t-[1.5px] border-border pt-3">
              <Button type="button" variant="outline" className="w-full" onClick={() => setMode("reset")}>
                <KeyRound aria-hidden="true" /> Reset password
              </Button>
              {bisaNonaktif && (
                <form action={ubahAktif}>
                  <input type="hidden" name="id" value={p.id} />
                  <input type="hidden" name="aktif" value={String(!p.aktif)} />
                  <Button type="submit" variant={p.aktif ? "destructive" : "secondary"} className="w-full">
                    {p.aktif ? <><UserX aria-hidden="true" /> Nonaktifkan akun</> : <><UserCheck aria-hidden="true" /> Aktifkan lagi</>}
                  </Button>
                </form>
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
