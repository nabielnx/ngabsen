"use client";

import { Button } from "@/components/ui/button";
import { PesanForm, useAksiForm } from "@/components/form";
import { simpanPengaturan } from "./actions";

type Props = {
  nama_toko: string;
  jam_masuk: string;
  jam_pulang: string;
  toleransi_menit: number;
};

const INPUT_DATAR =
  "w-full min-w-0 border-0 border-b border-border bg-transparent px-0 py-1.5 outline-none transition-colors focus:border-foreground";

function Baris({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex items-center justify-between gap-4 py-3">
      <span className="shrink-0 text-sm font-medium">{label}</span>
      <span className="flex min-w-0 items-center justify-end gap-1.5">{children}</span>
    </label>
  );
}

export function FormPengaturan(awal: Props) {
  const [state, action, pending] = useAksiForm(simpanPengaturan);

  return (
    <form action={action} className="flex flex-col gap-3">
      <div>
        <h2 className="font-bold">Toko dan jam kerja</h2>
        <p className="text-sm text-muted-foreground">Jam dalam WIB. Toleransi dihitung dari jam masuk.</p>
      </div>
      <div className="divide-y divide-border">
        <Baris label="Nama toko">
          <input name="nama_toko" required defaultValue={awal.nama_toko} className={`${INPUT_DATAR} max-w-56 text-right`} />
        </Baris>
        <Baris label="Jam masuk">
          <input name="jam_masuk" type="time" required defaultValue={awal.jam_masuk} className={`${INPUT_DATAR} w-28 text-right tabular-nums`} />
        </Baris>
        <Baris label="Jam pulang">
          <input name="jam_pulang" type="time" required defaultValue={awal.jam_pulang} className={`${INPUT_DATAR} w-28 text-right tabular-nums`} />
        </Baris>
        <Baris label="Toleransi telat">
          <input name="toleransi_menit" type="number" min={0} max={240} required defaultValue={awal.toleransi_menit} className={`${INPUT_DATAR} w-16 text-right tabular-nums`} />
          <span className="text-sm text-muted-foreground">menit</span>
        </Baris>
      </div>
      <PesanForm state={state} />
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? "Menyimpan…" : "Simpan pengaturan"}
      </Button>
    </form>
  );
}
