import { Field } from "@/components/form";

/** Dua input tanggal "Dari"–"Sampai" (name: tanggal_mulai, tanggal_selesai). */
export function RentangTanggal({ hariIni, prefix, className }: { hariIni: string; prefix: string; className?: string }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Field label="Dari" id={`${prefix}-mulai`} name="tanggal_mulai" type="date" required defaultValue={hariIni} className={className} />
      <Field label="Sampai" id={`${prefix}-selesai`} name="tanggal_selesai" type="date" required defaultValue={hariIni} className={className} />
    </div>
  );
}
