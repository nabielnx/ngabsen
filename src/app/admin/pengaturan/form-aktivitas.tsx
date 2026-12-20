"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PesanForm, useAksiForm } from "@/components/form";
import type { JenisAktivitas } from "@/lib/data";
import { simpanAktivitas, tambahAktivitas } from "./actions";

/** Input tanpa bingkai: garis bawah muncul saat hover/fokus, jadi daftar terbaca sebagai teks. */
const INPUT_DATAR =
  "w-full min-w-0 border-0 border-b border-transparent bg-transparent px-0 py-1.5 outline-none transition-colors hover:border-border focus:border-foreground";

function BarisAktivitas({ item }: { item: JenisAktivitas }) {
  const [state, action, pending] = useAksiForm(simpanAktivitas);
  const [aktif, setAktif] = useState(item.aktif);

  return (
    <li className="py-3.5">
      <form action={action} className="flex flex-wrap items-end gap-x-4 gap-y-1 sm:flex-nowrap">
        <input type="hidden" name="id" value={item.id} />
        <input type="hidden" name="aktif" value={aktif ? "true" : "false"} />

        <input
          name="nama"
          required
          defaultValue={item.nama}
          aria-label="Nama aktivitas"
          className={`${INPUT_DATAR} basis-full font-semibold sm:basis-auto sm:flex-1 ${aktif ? "" : "text-muted-foreground"}`}
        />
        <input
          name="jam_anjuran"
          defaultValue={item.jam_anjuran ?? ""}
          placeholder="Jam anjuran"
          aria-label="Jam anjuran"
          className={`${INPUT_DATAR} flex-1 text-sm tabular-nums sm:w-32 sm:flex-none`}
        />
        <label className="flex shrink-0 items-center gap-1.5 text-sm text-muted-foreground">
          <input
            name="batas_menit"
            type="number"
            min={1}
            max={240}
            required
            defaultValue={item.batas_menit}
            aria-label="Batas durasi dalam menit"
            className={`${INPUT_DATAR} w-12 text-right tabular-nums text-foreground`}
          />
          mnt
        </label>
        <label className="flex shrink-0 items-center gap-1.5 text-sm">
          <input
            type="checkbox"
            checked={aktif}
            onChange={(e) => setAktif(e.target.checked)}
            className="size-4 accent-foreground"
          />
          Aktif
        </label>
        <Button type="submit" size="sm" variant="ghost" disabled={pending} className="shrink-0">
          {pending ? "Menyimpan…" : "Simpan"}
        </Button>
      </form>
      <PesanForm state={state} />
    </li>
  );
}

function TambahAktivitas() {
  const [state, action, pending] = useAksiForm(tambahAktivitas);
  const [buka, setBuka] = useState(false);

  if (!buka) {
    return (
      <Button type="button" variant="ghost" size="sm" onClick={() => setBuka(true)} className="self-start">
        Tambah aktivitas
      </Button>
    );
  }

  return (
    <div className="pt-1">
      <form action={action} className="flex flex-wrap items-end gap-x-4 gap-y-1 sm:flex-nowrap">
        <input
          name="nama"
          required
          autoFocus
          placeholder="Nama aktivitas"
          aria-label="Nama aktivitas baru"
          className={`${INPUT_DATAR} basis-full border-border font-semibold sm:basis-auto sm:flex-1`}
        />
        <input
          name="jam_anjuran"
          placeholder="Jam anjuran"
          aria-label="Jam anjuran"
          className={`${INPUT_DATAR} flex-1 border-border text-sm sm:w-32 sm:flex-none`}
        />
        <label className="flex shrink-0 items-center gap-1.5 text-sm text-muted-foreground">
          <input
            name="batas_menit"
            type="number"
            min={1}
            max={240}
            required
            defaultValue={20}
            aria-label="Batas durasi dalam menit"
            className={`${INPUT_DATAR} w-12 border-border text-right tabular-nums text-foreground`}
          />
          mnt
        </label>
        <Button type="submit" size="sm" disabled={pending} className="shrink-0">
          {pending ? "Menambah…" : "Tambah"}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={() => setBuka(false)} className="shrink-0">
          Batal
        </Button>
      </form>
      <PesanForm state={state} />
    </div>
  );
}

export function FormAktivitas({ items }: { items: JenisAktivitas[] }) {
  return (
    <section className="flex flex-col gap-2 border-t-[1.5px] border-border pt-6">
      <div>
        <h2 className="font-bold">Aktivitas tengah hari</h2>
        <p className="text-sm text-muted-foreground">
          Pilihan keluar sebentar selain Masuk dan Pulang. Batas durasi dipakai untuk menandai telat kembali.
        </p>
      </div>
      <ul className="divide-y divide-border">
        {items.map((item) => (
          <BarisAktivitas key={item.id} item={item} />
        ))}
      </ul>
      <TambahAktivitas />
    </section>
  );
}
