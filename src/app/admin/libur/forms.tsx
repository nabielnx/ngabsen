"use client";

import { Store, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Field, FormDialog } from "@/components/form";
import { RentangTanggal } from "@/components/rentang-tanggal";
import { tambahLiburKaryawan, tambahLiburToko } from "./actions";

export function DialogLiburToko({ hariIni }: { hariIni: string }) {
  return (
    <FormDialog
      trigger={<Button variant="outline" className="w-full"><Store aria-hidden="true" /> Libur toko</Button>}
      judul="Tambah libur toko"
      action={tambahLiburToko}
      tombol="Tambah libur toko"
    >
      <RentangTanggal hariIni={hariIni} prefix="toko" />
      <Field label="Keterangan" id="toko-ket" name="keterangan" required placeholder="mis. Idul Fitri" />
    </FormDialog>
  );
}

export function DialogLiburKaryawan({ hariIni, karyawan }: { hariIni: string; karyawan: { id: string; nama: string }[] }) {
  return (
    <FormDialog
      trigger={<Button variant="outline" className="w-full"><UserRound aria-hidden="true" /> Libur karyawan</Button>}
      judul="Catat libur karyawan"
      action={tambahLiburKaryawan}
      tombol="Catat libur karyawan"
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="lk-user">Karyawan</Label>
        <select id="lk-user" name="user_id" required defaultValue="" className="h-11 rounded-lg border-[1.5px] border-input bg-background px-2.5 text-base">
          <option value="" disabled>Pilih karyawan…</option>
          {karyawan.map((k) => <option key={k.id} value={k.id}>{k.nama}</option>)}
        </select>
      </div>
      <RentangTanggal hariIni={hariIni} prefix="lk" />
      <Field label="Keterangan" id="lk-alasan" name="alasan" required placeholder="mis. libur mingguan, sakit" />
    </FormDialog>
  );
}
