"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PesanForm, useAksiForm } from "@/components/form";
import type { JenisAktivitas } from "@/lib/data";
import { simpanAktivitas, tambahAktivitas } from "./actions";

function BarisAktivitas({ item }: { item: JenisAktivitas }) {
  const [state, action, pending] = useAksiForm(simpanAktivitas);
  const [aktif, setAktif] = useState(item.aktif);

  return (
    <form action={action} className="flex flex-col gap-2 rounded-xl border p-3">
      <input type="hidden" name="id" value={item.id} />
      <input type="hidden" name="aktif" value={aktif ? "true" : "false"} />
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:items-end">
        <div className="sm:col-span-5">
          <Label htmlFor={`nama-${item.id}`} className="text-xs text-muted-foreground">Nama</Label>
          <Input id={`nama-${item.id}`} name="nama" required defaultValue={item.nama} />
        </div>
        <div className="sm:col-span-4">
          <Label htmlFor={`jam-${item.id}`} className="text-xs text-muted-foreground">Jam anjuran</Label>
          <Input id={`jam-${item.id}`} name="jam_anjuran" placeholder="12:00 - 13:00" defaultValue={item.jam_anjuran ?? ""} />
        </div>
        <div className="sm:col-span-3">
          <Label htmlFor={`batas-${item.id}`} className="text-xs text-muted-foreground">Batas (mnt)</Label>
          <Input id={`batas-${item.id}`} name="batas_menit" type="number" min={1} max={240} required defaultValue={item.batas_menit} />
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 pt-1">
        <button
          type="button"
          onClick={() => setAktif((v) => !v)}
          className={`text-xs font-semibold ${aktif ? "text-masuk" : "text-muted-foreground"}`}
        >
          {aktif ? "Aktif" : "Nonaktif"} (klik ubah)
        </button>
        <Button type="submit" size="sm" variant="outline" disabled={pending}>
          {pending ? "Menyimpan…" : "Simpan"}
        </Button>
      </div>
      <PesanForm state={state} />
    </form>
  );
}

export function FormAktivitas({ items }: { items: JenisAktivitas[] }) {
  const [stateTambah, actionTambah, pendingTambah] = useAksiForm(tambahAktivitas);
  const [bukaTambah, setBukaTambah] = useState(false);

  return (
    <section className="flex flex-col gap-3 border-t-[1.5px] border-border pt-6">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="font-bold">Aktivitas tengah hari</h2>
          <p className="text-sm text-muted-foreground">Pilihan absen keluar-masuk selain Masuk dan Pulang.</p>
        </div>
        <Button type="button" size="sm" variant="outline" onClick={() => setBukaTambah((v) => !v)}>
          <Plus className="size-4" aria-hidden="true" />
          Tambah
        </Button>
      </div>

      {bukaTambah && (
        <form action={actionTambah} className="flex flex-col gap-2 rounded-xl border border-dashed p-3">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
            <Input name="nama" required placeholder="Nama aktivitas" className="sm:col-span-5" />
            <Input name="jam_anjuran" placeholder="Jam anjuran (opsional)" className="sm:col-span-4" />
            <Input name="batas_menit" type="number" min={1} max={240} required defaultValue={20} placeholder="Menit" className="sm:col-span-3" />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" size="sm" variant="ghost" onClick={() => setBukaTambah(false)}>Batal</Button>
            <Button type="submit" size="sm" disabled={pendingTambah}>
              {pendingTambah ? "Menambah…" : "Tambah aktivitas"}
            </Button>
          </div>
          <PesanForm state={stateTambah} />
        </form>
      )}

      <div className="flex flex-col gap-2.5">
        {items.map((item) => (
          <BarisAktivitas key={item.id} item={item} />
        ))}
      </div>
    </section>
  );
}
