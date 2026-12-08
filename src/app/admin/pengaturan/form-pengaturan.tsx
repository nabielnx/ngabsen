"use client";

import { Button } from "@/components/ui/button";
import { Field, PesanForm, useAksiForm } from "@/components/form";
import { simpanPengaturan } from "./actions";

type Props = {
  nama_toko: string;
  jam_masuk: string;
  jam_pulang: string;
  toleransi_menit: number;
};

export function FormPengaturan(awal: Props) {
  const [state, action, pending] = useAksiForm(simpanPengaturan);

  return (
    <form action={action} className="flex flex-col gap-6 divide-y-[1.5px] [&>section]:pb-6">
      <section className="flex flex-col gap-3">
        <h2 className="font-bold">Toko</h2>
        <Field label="Nama toko" id="nama_toko" name="nama_toko" required defaultValue={awal.nama_toko} />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-bold">Jam kerja (WIB)</h2>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Jam masuk" id="jam_masuk" name="jam_masuk" type="time" required defaultValue={awal.jam_masuk} />
          <Field label="Jam pulang" id="jam_pulang" name="jam_pulang" type="time" required defaultValue={awal.jam_pulang} />
        </div>
        <Field label="Toleransi telat (menit)" id="toleransi_menit" name="toleransi_menit" type="number" min={0} max={240} required defaultValue={awal.toleransi_menit} />
      </section>

      <PesanForm state={state} />
      <Button type="submit" disabled={pending}>{pending ? "Menyimpan…" : "Simpan pengaturan"}</Button>
    </form>
  );
}
