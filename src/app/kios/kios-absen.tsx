"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CheckCircle2, LogIn, LogOut, Search, TriangleAlert } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { Input } from "@/components/ui/input";
import { KameraSelfie } from "@/components/kamera-selfie";
import { pesanDari } from "@/lib/form";
import { formatJam, tanggalJakarta } from "@/lib/waktu";
import { cn } from "@/lib/utils";

type Karyawan = { id: string; nama: string; fotoProfil: string | null; jamMasuk: string | null; jamPulang: string | null };
type Pilihan = { k: Karyawan; jenis: "masuk" | "pulang" };

const normal = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

export function KiosAbsen({ hariIni, karyawan }: { hariIni: string; karyawan: Karyawan[] }) {
  const router = useRouter();
  const [cari, setCari] = useState("");
  const [pilih, setPilih] = useState<Pilihan | null>(null);
  const [kirim, setKirim] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Segarkan otomatis bila tanggal WIB berganti (tablet menyala semalaman) atau tab kembali aktif.
  useEffect(() => {
    const cekHari = () => {
      if (!pilih && tanggalJakarta() !== hariIni) router.refresh();
    };
    const onVisible = () => {
      if (document.visibilityState === "visible" && !pilih) router.refresh();
    };
    const id = setInterval(cekHari, 30_000);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [hariIni, pilih, router]);

  const tampil = useMemo(() => {
    const q = normal(cari);
    return q ? karyawan.filter((k) => normal(k.nama).includes(q)) : karyawan;
  }, [cari, karyawan]);

  function mulai(k: Karyawan) {
    if (k.jamPulang) return;
    setError(null);
    setPilih({ k, jenis: k.jamMasuk ? "pulang" : "masuk" });
  }

  async function onKirim(foto: Blob) {
    if (!pilih) return;
    setKirim(true);
    try {
      const fd = new FormData();
      fd.set("user_id", pilih.k.id);
      fd.set("jenis", pilih.jenis);
      fd.set("foto", foto, "selfie.jpg");
      const res = await fetch("/api/kios/absen", { method: "POST", body: fd });
      const data = (await res.json().catch(() => null)) as
        | { ok: true; jam: string; status: string; telat_menit: number }
        | { ok: false; pesan: string }
        | null;
      if (!data) throw new Error("Server tidak merespons. Periksa koneksi internet.");
      if (!data.ok) throw new Error(data.pesan);

      const nama = pilih.k.nama.split(" ")[0];
      const jam = formatJam(data.jam);
      toast.success(
        pilih.jenis === "pulang"
          ? `${nama}: absen pulang ${jam} tercatat`
          : data.status === "telat"
            ? `${nama}: absen masuk ${jam} (telat ${data.telat_menit} menit)`
            : `${nama}: absen masuk ${jam} (tepat waktu)`,
      );
      setCari("");
      router.refresh();
    } catch (e) {
      setError(`${pilih.k.nama}: ${pesanDari(e, "Gagal mengirim absen.")}`);
    } finally {
      setPilih(null);
      setKirim(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {error && (
        <div role="alert" className="flex gap-2 text-alpa">
          <TriangleAlert className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <p>{error}</p>
        </div>
      )}

      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Input
          type="search"
          value={cari}
          onChange={(e) => setCari(e.target.value)}
          placeholder="Cari nama…"
          aria-label="Cari nama"
          className="pl-10"
        />
      </div>

      <ul className="grid grid-cols-1 gap-x-6 divide-y-[1.5px] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-3">
        {tampil.length === 0 && (
          <li className="py-3 text-sm text-muted-foreground">
            {karyawan.length === 0 ? "Belum ada karyawan aktif. Tambahkan dari panel admin." : "Nama tidak ditemukan."}
          </li>
        )}
        {tampil.map((k) => {
          const selesai = Boolean(k.jamPulang);
          return (
            <li key={k.id} className="sm:border-b-[1.5px]">
              <button
                type="button"
                disabled={selesai}
                onClick={() => mulai(k)}
                className="flex min-h-16 w-full items-center justify-between gap-3 py-4 text-left hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring disabled:hover:bg-transparent"
              >
                <span className="flex min-w-0 items-center gap-3">
                  <Avatar nama={k.nama} foto={k.fotoProfil} size="md" />
                  <span className="min-w-0">
                    <span className="block truncate text-lg font-semibold">{k.nama}</span>
                    <span className="block text-sm text-muted-foreground tabular-nums">
                      {selesai
                        ? `${formatJam(k.jamMasuk)} – ${formatJam(k.jamPulang)}`
                        : k.jamMasuk
                          ? `Masuk ${formatJam(k.jamMasuk)}`
                          : "Belum absen"}
                    </span>
                  </span>
                </span>
                <AksiLabel k={k} />
              </button>
            </li>
          );
        })}
      </ul>

      {pilih && (
        <KameraSelfie
          judul={`${pilih.k.nama} · Absen ${pilih.jenis === "masuk" ? "Masuk" : "Pulang"}`}
          sedangKirim={kirim}
          onKirim={onKirim}
          onBatal={() => setPilih(null)}
        />
      )}
    </div>
  );
}

function AksiLabel({ k }: { k: Karyawan }) {
  if (k.jamPulang) return <CheckCircle2 aria-label="Sudah lengkap" className="size-6 shrink-0 text-masuk" />;
  const masuk = !k.jamMasuk;
  const Icon = masuk ? LogIn : LogOut;
  return (
    <span className={cn("flex shrink-0 items-center gap-1.5 font-bold", masuk ? "text-masuk" : "text-pulang")}>
      <Icon className="size-5" aria-hidden="true" /> {masuk ? "Masuk" : "Pulang"}
    </span>
  );
}
