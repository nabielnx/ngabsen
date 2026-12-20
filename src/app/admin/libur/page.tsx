import { Check, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusPengajuanBadge } from "@/components/status-badge";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatRentangTanggal, tambahHari, tanggalJakarta } from "@/lib/waktu";
import { hapusLiburToko, hapusPengajuan, putuskanPengajuan } from "./actions";
import { DialogLiburKaryawan, DialogLiburToko } from "./forms";

export const metadata = { title: "Libur · Admin" };

export default async function AdminLiburPage() {
  const supabase = await createClient();
  const hariIni = tanggalJakarta();

  const [, { data: menunggu }, { data: riwayat }, { data: liburToko }, { data: karyawan }] = await Promise.all([
    requireAdmin(),
    supabase.from("pengajuan_libur").select("*, profil:profiles!pengajuan_libur_user_id_fkey(nama)").eq("status", "menunggu").order("tanggal_mulai"),
    supabase.from("pengajuan_libur").select("*, profil:profiles!pengajuan_libur_user_id_fkey(nama)").neq("status", "menunggu")
      .gte("tanggal_selesai", tambahHari(hariIni, -60)).order("tanggal_mulai", { ascending: false }).limit(50),
    supabase.from("libur_toko").select("*").gte("tanggal", tambahHari(hariIni, -30)).order("tanggal"),
    supabase.from("profiles").select("id, nama").eq("role", "karyawan").eq("aktif", true).order("nama"),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-bold">Libur</h1>

      {menunggu && menunggu.length > 0 && (
        <section className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-2 border-b-[1.5px] pb-2">
            <h2 className="font-bold">Menunggu persetujuan</h2>
            <span className="text-sm font-semibold tabular-nums text-telat">{menunggu.length}</span>
          </div>
          <ul className="divide-y divide-border">
            {menunggu.map((p) => (
              <li key={p.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="font-semibold">{p.profil?.nama} · {formatRentangTanggal(p.tanggal_mulai, p.tanggal_selesai)}</p>
                  <p className="text-sm text-muted-foreground">{p.alasan}</p>
                </div>
                <form action={putuskanPengajuan} className="grid shrink-0 grid-cols-2 gap-2">
                  <input type="hidden" name="id" value={p.id} />
                  <Button type="submit" name="status" value="ditolak" variant="outline"><X aria-hidden="true" /> Tolak</Button>
                  <Button type="submit" name="status" value="disetujui" className="bg-masuk text-white hover:bg-masuk-hover"><Check aria-hidden="true" /> Setujui</Button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid grid-cols-1 items-start gap-x-8 gap-y-6 md:grid-cols-2">
        <section className="flex flex-col gap-3">
          <DialogLiburToko hariIni={hariIni} />
          <div>
            <div className="flex items-baseline justify-between gap-2 border-b-[1.5px] pb-2">
              <h2 className="font-bold">Libur toko</h2>
              <span className="text-sm font-semibold tabular-nums">{liburToko?.length ?? 0}</span>
            </div>
            {!liburToko || liburToko.length === 0 ? (
              <p className="py-3 text-sm text-muted-foreground">Belum ada jadwal libur toko.</p>
            ) : (
              <ul className="divide-y divide-border text-sm md:max-h-[65dvh] md:overflow-y-auto md:pr-2 md:text-base">
                {liburToko.map((l) => (
                  <li key={l.tanggal} className={`flex items-center justify-between gap-2 py-3 ${l.tanggal < hariIni ? "text-muted-foreground" : ""}`}>
                    <div className="min-w-0">
                      <p className="font-semibold">{formatRentangTanggal(l.tanggal, l.tanggal)}</p>
                      <p className="truncate text-muted-foreground">{l.keterangan}</p>
                    </div>
                    <form action={hapusLiburToko} className="shrink-0">
                      <input type="hidden" name="tanggal" value={l.tanggal} />
                      <Button type="submit" variant="ghost" size="icon-lg" aria-label={`Hapus libur ${l.tanggal}`}>
                        <Trash2 className="size-4" aria-hidden="true" />
                      </Button>
                    </form>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section className="flex flex-col gap-3">
          <DialogLiburKaryawan hariIni={hariIni} karyawan={karyawan ?? []} />
          <div>
            <div className="flex items-baseline justify-between gap-2 border-b-[1.5px] pb-2">
              <h2 className="font-bold">Riwayat libur karyawan</h2>
              <span className="text-sm font-semibold tabular-nums">{riwayat?.length ?? 0}</span>
            </div>
            {!riwayat || riwayat.length === 0 ? (
              <p className="py-3 text-sm text-muted-foreground">Belum ada riwayat libur karyawan.</p>
            ) : (
              <ul className="divide-y divide-border text-sm md:max-h-[65dvh] md:overflow-y-auto md:pr-2 md:text-base">
                {riwayat.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-2 py-3">
                    <div className="min-w-0">
                      <p className="font-semibold">{p.profil?.nama} · {formatRentangTanggal(p.tanggal_mulai, p.tanggal_selesai)}</p>
                      <p className="truncate text-muted-foreground">{p.alasan}{p.catatan_admin && ` · ${p.catatan_admin}`}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <StatusPengajuanBadge status={p.status} />
                      <form action={hapusPengajuan}>
                        <input type="hidden" name="id" value={p.id} />
                        <Button type="submit" variant="ghost" size="icon-lg" aria-label={`Hapus libur ${p.profil?.nama ?? "karyawan"}`}>
                          <Trash2 className="size-4" aria-hidden="true" />
                        </Button>
                      </form>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
