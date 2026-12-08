import { cn } from "@/lib/utils";
import type { Database } from "@/lib/database.types";
import { LABEL_STATUS, type StatusHari } from "@/lib/rekap";

/** Status ditulis sebagai teks berwarna (tanpa kotak/pill). */
const DASAR = "text-sm font-semibold whitespace-nowrap";

const WARNA: Record<StatusHari, string> = {
  tepat_waktu: "text-masuk",
  telat: "text-telat",
  alpa: "text-alpa",
  libur_toko: "text-libur",
  libur: "text-libur",
  belum_absen: "text-muted-foreground",
  belum_mulai: "text-muted-foreground",
  nonaktif: "text-muted-foreground",
  mendatang: "text-muted-foreground",
};

export function StatusBadge({ status, telatMenit, className }: { status: StatusHari; telatMenit?: number; className?: string }) {
  return (
    <span className={cn(DASAR, WARNA[status], className)}>
      {status === "telat" && telatMenit ? `Telat ${telatMenit} mnt` : LABEL_STATUS[status]}
    </span>
  );
}

type StatusPengajuan = Database["public"]["Enums"]["status_pengajuan"];

const PENGAJUAN: Record<StatusPengajuan, [label: string, warna: string]> = {
  menunggu: ["Menunggu", "text-telat"],
  disetujui: ["Disetujui", "text-masuk"],
  ditolak: ["Ditolak", "text-alpa"],
};

export function StatusPengajuanBadge({ status }: { status: StatusPengajuan }) {
  const [label, warna] = PENGAJUAN[status];
  return <span className={cn(DASAR, warna)}>{label}</span>;
}
