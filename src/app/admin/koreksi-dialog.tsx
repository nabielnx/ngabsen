"use client";

import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FormDialog } from "@/components/form";
import { formatJam } from "@/lib/waktu";
import { koreksiAbsen } from "./actions";

type Props = {
  userId: string;
  nama: string;
  tanggal: string;
  /** Timestamp dari baris absensi (null bila belum ada). */
  jamMasuk: string | null | undefined;
  jamPulang: string | null | undefined;
};

/** "HH:MM" WIB untuk <input type="time">, atau "" bila kosong. */
const keInputJam = (ts: string | null | undefined) => (ts ? formatJam(ts) : "");

export function KoreksiDialog({ userId, nama, tanggal, jamMasuk, jamPulang }: Props) {
  return (
    <FormDialog
      trigger={
        <Button variant="ghost" size="icon" aria-label={jamMasuk ? "Koreksi" : "Isi manual"} title={jamMasuk ? "Koreksi" : "Isi manual"}>
          <Pencil />
        </Button>
      }
      judul="Koreksi absen"
      deskripsi={`${nama} · ${tanggal}`}
      action={koreksiAbsen}
      tombol="Simpan koreksi"
    >
      <input type="hidden" name="user_id" value={userId} />
      <input type="hidden" name="tanggal" value={tanggal} />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Jam masuk" id={`jam-masuk-${userId}-${tanggal}`} name="jam_masuk" type="time" required defaultValue={keInputJam(jamMasuk)} />
        <Field label="Jam pulang" id={`jam-pulang-${userId}-${tanggal}`} name="jam_pulang" type="time" defaultValue={keInputJam(jamPulang)} />
      </div>
      <Field label="Alasan koreksi" id={`catatan-${userId}-${tanggal}`} name="catatan" required placeholder="mis. HP rusak, dikonfirmasi pemilik" />
    </FormDialog>
  );
}
