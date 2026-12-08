import { Button } from "@/components/ui/button";
import { StatusPengajuanBadge } from "@/components/status-badge";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatRentangTanggal, formatTanggalPendek, tanggalJakarta } from "@/lib/waktu";
import { batalkanLibur } from "./actions";
import { FormLibur } from "./form-libur";

export const metadata = { title: "Libur · Absensi Toko" };

export default async function LiburPage() {
  const profil = await requireUser();
  const supabase = await createClient();
  const hariIni = tanggalJakarta();

  const [{ data: pengajuan }, { data: liburToko }] = await Promise.all([
    supabase
      .from("pengajuan_libur")
      .select("*")
      .eq("user_id", profil.id)
      .order("tanggal_mulai", { ascending: false })
      .limit(30),
    supabase.from("libur_toko").select("*").gte("tanggal", hariIni).order("tanggal").limit(10),
  ]);

  return (
    <main className="flex flex-col gap-4 p-4">
      <h1 className="pt-2 text-xl font-bold">Libur</h1>

      {liburToko && liburToko.length > 0 && (
        <section className="text-sm text-libur">
          <p className="mb-1 font-semibold">Jadwal libur toko</p>
          <ul className="list-inside list-disc">
            {liburToko.map((l) => (
              <li key={l.tanggal}>{formatTanggalPendek(l.tanggal)} · {l.keterangan}</li>
            ))}
          </ul>
        </section>
      )}

      <FormLibur hariIni={hariIni} />

      {pengajuan && pengajuan.length > 0 && (
      <section className="flex flex-col gap-2">
        <h2 className="font-bold">Pengajuan saya</h2>
        <ul className="flex flex-col divide-y-[1.5px]">
          {pengajuan?.map((p) => (
            <li key={p.id} className="flex items-start justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="font-semibold">{formatRentangTanggal(p.tanggal_mulai, p.tanggal_selesai)}</p>
                <p className="truncate text-sm text-muted-foreground">{p.alasan}</p>
                {p.catatan_admin && <p className="text-sm text-muted-foreground">Admin: {p.catatan_admin}</p>}
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <StatusPengajuanBadge status={p.status} />
                {p.status === "menunggu" && (
                  <form action={batalkanLibur}>
                    <input type="hidden" name="id" value={p.id} />
                    <Button type="submit" variant="link" size="sm" className="text-destructive">Batalkan</Button>
                  </form>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>
      )}
    </main>
  );
}
