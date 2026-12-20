import { Avatar } from "@/components/avatar";
import { FotoAbsen } from "@/components/foto-absen";
import { StatusBadge } from "@/components/status-badge";
import type { BarisRekap } from "@/lib/data";
import { formatRentangJam } from "@/lib/rekap";
import { formatJam } from "@/lib/waktu";
import { KoreksiDialog } from "./koreksi-dialog";

type Props = {
  profil: BarisRekap["profil"];
  h: BarisRekap["hari"][number];
  tanggal: string;
};

/** Satu karyawan di daftar harian. Ringkas supaya muat di kolom sempit. */
export function BarisKaryawan({ profil, h, tanggal }: Props) {
  const a = h.absen;
  const aktivitas = h.aktivitas ?? [];
  return (
    <li className="flex flex-col gap-1.5 py-3.5">
      <div className="flex items-center gap-3">
        <Avatar nama={profil.nama} foto={profil.foto_profil} size="sm" />
        <p className="min-w-0 flex-1 truncate text-base font-semibold">{profil.nama}</p>
        <KoreksiDialog userId={profil.id} nama={profil.nama} tanggal={tanggal} jamMasuk={a?.jam_masuk} jamPulang={a?.jam_pulang} />
      </div>

      <div className="flex flex-col gap-1 pl-[3.25rem]">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <StatusBadge status={h.status} telatMenit={a?.telat_menit} />
          {a && <span className="text-sm tabular-nums text-muted-foreground">{formatRentangJam(h)}</span>}
          {h.pulangCepat && <span className="text-sm text-telat">pulang cepat</span>}
          {(a?.via_tablet_masuk || a?.via_tablet_pulang) && <span className="text-sm text-libur">via tablet</span>}
        </div>
        {a?.catatan_admin && <p className="text-sm text-muted-foreground">Dikoreksi: {a.catatan_admin}</p>}
        {h.keterangan && <p className="text-sm text-muted-foreground">{h.keterangan}</p>}

        {(a?.foto_masuk || a?.foto_pulang) && (
          <div className="flex gap-1.5">
            <FotoAbsen path={a?.foto_masuk ?? null} label="Masuk" nama={profil.nama} jam={a?.jam_masuk ? formatJam(a.jam_masuk) : null} viaTablet={a?.via_tablet_masuk} />
            <FotoAbsen path={a?.foto_pulang ?? null} label="Pulang" nama={profil.nama} jam={a?.jam_pulang ? formatJam(a.jam_pulang) : null} viaTablet={a?.via_tablet_pulang} />
          </div>
        )}

        {aktivitas.length > 0 && (
          <ul className="flex flex-col gap-0.5 text-sm text-muted-foreground">
            {aktivitas.map((act) => (
              <li key={act.id} className="flex flex-wrap items-center gap-x-2">
                <span className={act.jam_selesai ? "font-medium text-foreground" : "font-semibold text-telat"}>
                  {act.jam_selesai ? act.nama_aktivitas : `Sedang ${act.nama_aktivitas}`}
                </span>
                <span className="tabular-nums">
                  {formatJam(act.jam_mulai)} - {act.jam_selesai ? formatJam(act.jam_selesai) : "…"}
                </span>
                {act.telat_kembali_menit > 0 && (
                  <span className="font-semibold text-alpa">+{act.telat_kembali_menit} mnt</span>
                )}
                <FotoAbsen path={act.foto_mulai ?? null} label="Mulai" judul={`Mulai ${act.nama_aktivitas}`} nama={profil.nama} jam={formatJam(act.jam_mulai)} viaTablet={act.via_tablet_mulai} />
                {act.jam_selesai && (
                  <FotoAbsen path={act.foto_selesai ?? null} label="Kembali" judul={`Kembali ${act.nama_aktivitas}`} nama={profil.nama} jam={formatJam(act.jam_selesai)} viaTablet={act.via_tablet_selesai} />
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </li>
  );
}
