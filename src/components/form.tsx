"use client";

import { useActionState, useState, type ComponentProps, type ReactElement, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import type { AksiForm, FormState } from "@/lib/form";

/**
 * useActionState + toast saat sukses. `onOk` dipanggil langsung setelah action berhasil
 * (tanpa useEffect), mis. untuk menutup dialog.
 */
export function useAksiForm(action: AksiForm, onOk?: () => void) {
  return useActionState<FormState, FormData>(async (prev, fd) => {
    const hasil = await action(prev, fd);
    if (hasil.ok) {
      toast.success(hasil.ok);
      onOk?.();
    }
    return hasil;
  }, {});
}

/** Pesan error (dan opsional pesan sukses) di bawah form. */
export function PesanForm({ state, tampilkanOk = false }: { state: FormState; tampilkanOk?: boolean }) {
  return (
    <>
      {state.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}
      {tampilkanOk && state.ok && <p className="text-sm text-masuk">{state.ok}</p>}
    </>
  );
}

/** Label + Input. */
export function Field({ label, ...props }: { label: string } & ComponentProps<typeof Input>) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={props.id}>{label}</Label>
      <Input {...props} />
    </div>
  );
}

/**
 * Dialog berisi form server action; tertutup otomatis + toast saat sukses.
 * `footer` tampil di bawah form (di luar <form>), mis. untuk aksi lain.
 */
export function FormDialog({ trigger, judul, deskripsi, action, tombol, children, footer }: {
  trigger: ReactElement;
  judul: string;
  deskripsi?: string;
  action: AksiForm;
  tombol: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useAksiForm(action, () => setOpen(false));
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{judul}</DialogTitle>
          {deskripsi && <DialogDescription>{deskripsi}</DialogDescription>}
        </DialogHeader>
        <form action={formAction} className="flex flex-col gap-3">
          {children}
          <PesanForm state={state} />
          <Button type="submit" disabled={pending}>{pending ? "Menyimpan…" : tombol}</Button>
        </form>
        {footer && <div className="flex flex-col gap-2 border-t-[1.5px] pt-3">{footer}</div>}
      </DialogContent>
    </Dialog>
  );
}
