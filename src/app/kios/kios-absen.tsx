"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CheckCircle2, Clock, LogIn, LogOut, RotateCcw, Search, TriangleAlert } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { KameraSelfie } from "@/components/kamera-selfie";
import { pesanDari } from "@/lib/form";
import { formatJam, tanggalJakarta } from "@/lib/waktu";
import { cn } from "@/lib/utils";

type JenisAktivitas = { id: number; nama: string; jam_anjuran: string | null; batas_menit: number };
type AktivitasAktif = { id: number; nama_aktivitas: string; batas_menit: number; jam_mulai: string };
type Karyawan = {
  id: string;
  nama: string;
  fotoProfil: string | null;
  jamMasuk: string | null;
  jamPulang: string | null;
  aktivitasAktif: AktivitasAktif | null;
  shiftTerpilih: string | null;
};

type Pilihan =
  | { k: Karyawan; mode: "absen"; jenis: "masuk" | "pulang" }
  | { k: Karyawan; mode: "mulai"; item: JenisAktivitas }
  | { k: Karyawan; mode: "selesai"; item: AktivitasAktif };

const normal = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

export function KiosAbsen({
  hariIni,
  karyawan,
  jenisAktivitas,
}: {
  hariIni: string;
  karyawan: Karyawan[];
  jenisAktivitas: JenisAktivitas[];
}) {
  const router = useRouter();
  const [cari, setCari] = useState("");
  const [menuKaryawan, setMenuKaryawan] = useState<Karyawan | null>(null);
  const [pilih, setPilih] = useState<Pilihan | null>(null);
  const [kirim, setKirim] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const cekHari = () => {
      if (!pilih && !menuKaryawan && tanggalJakarta() !== hariIni) router.refresh();
    };
    const onVisible = () => {
      if (document.visibilityState === "visible" && !pilih && !menuKaryawan) router.refresh();
    };
    const id = setInterval(cekHari, 30_000);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [hariIni, menuKaryawan, pilih, router]);

  const tampil = useMemo(() => {
    const q = normal(cari);
    return q ? karyawan.filter((k) => normal(k.nama).includes(q)) : karyawan;
  }, [cari, karyawan]);

  function mulai(k: Karyawan) {
    if (k.jamPulang) return;
    setError(null);
    if (!k.jamMasuk) {
      setPilih({ k, mode: "absen", jenis: "masuk" });
      return;
    }
    if (k.aktivitasAktif) {
      setPilih({ k, mode: "selesai", item: k.aktivitasAktif });
      return;
    }
    setMenuKaryawan(k);
  }

  async function onKirim(foto: Blob) {
    if (!pilih) return;
    setKirim(true);
    try {
      const fd = new FormData();
      fd.set("user_id", pilih.k.id);
      fd.set("foto", foto, "selfie.jpg");
      const nama = pilih.k.nama.split(" ")[0];

      if (pilih.mode === "absen") {
        fd.set("jenis", pilih.jenis);
        const res = await fetch("/api/kios/absen", { method: "POST", body: fd });
        const data = (await res.json().catch(() => null)) as
          | { ok: true; jam: string; status: string; telat_menit: number }
          | { ok: false; pesan: string }
          | null;
        if (!data) throw new Error("Server tidak merespons. Periksa koneksi internet.");
        if (!data.ok) throw new Error(data.pesan);
        const jam = formatJam(data.jam);
        toast.success(
          pilih.jenis === "pulang"
            ? `${nama}: absen pulang ${jam} tercatat`
            : data.status === "telat"
              ? `${nama}: absen masuk ${jam} (telat ${data.telat_menit} menit)`
              : `${nama}: absen masuk ${jam} (tepat waktu)`,
        );
      } else {
        fd.set("aksi", pilih.mode);
        if (pilih.mode === "mulai") fd.set("activity_type_id", String(pilih.item.id));
        const res = await fetch("/api/kios/aktivitas", { method: "POST", body: fd });
        const data = (await res.json().catch(() => null)) as
          | {
              ok: true;
              aktivitas: { jam_mulai: string; jam_selesai: string | null; telat_kembali_menit: number };
            }
          | { ok: false; pesan: string }
          | null;
        if (!data) throw new Error("Server tidak merespons. Periksa koneksi internet.");
        if (!data.ok) throw new Error(data.pesan);

        if (pilih.mode === "mulai") {
          toast.success(`${nama}: ${pilih.item.nama} (${formatJam(data.aktivitas.jam_mulai)})`);
        } else {
          const telat = data.aktivitas.telat_kembali_menit;
          toast.success(
            telat > 0
              ? `${nama}: kembali kerja ${formatJam(data.aktivitas.jam_selesai)} (lewat ${telat} mnt)`
              : `${nama}: kembali kerja ${formatJam(data.aktivitas.jam_selesai)}`,
          );
        }
      }

      setCari("");
      router.refresh();
    } catch (e) {
      setError(`${pilih.k.nama}: ${pesanDari(e, "Gagal mengirim absen.")}`);
    } finally {
      setPilih(null);
      setKirim(false);
    }
  }

  const judulKamera = !pilih
    ? ""
    : pilih.mode === "absen"
      ? `${pilih.k.nama} · Absen ${pilih.jenis === "masuk" ? "Masuk" : "Pulang"}`
      : pilih.mode === "mulai"
        ? `${pilih.k.nama} · Mulai ${pilih.item.nama}`
        : `${pilih.k.nama} · Kembali (${pilih.item.nama_aktivitas})`;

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
                    <span className="block truncate text-sm text-muted-foreground tabular-nums">
                      {selesai
                        ? `${formatJam(k.jamMasuk)} - ${formatJam(k.jamPulang)}`
                        : k.aktivitasAktif
                          ? `Sedang ${k.aktivitasAktif.nama_aktivitas} (${formatJam(k.aktivitasAktif.jam_mulai)})`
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

      <Dialog open={Boolean(menuKaryawan)} onOpenChange={(o) => !o && setMenuKaryawan(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{menuKaryawan?.nama}</DialogTitle>
          </DialogHeader>
          {menuKaryawan && (
            <div className="flex flex-col gap-3">
              {jenisAktivitas.length > 0 && (
                <ul className="divide-y divide-border">
                  {jenisAktivitas.map((item) => {
                    const adalahShift = /shift\s*[12]/i.test(item.nama);
                    const nonaktif = Boolean(menuKaryawan.shiftTerpilih && adalahShift);
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          disabled={nonaktif}
                          onClick={() => {
                            const k = menuKaryawan;
                            setMenuKaryawan(null);
                            setPilih({ k, mode: "mulai", item });
                          }}
                          className="flex min-h-14 w-full items-center justify-between gap-3 py-2.5 text-left hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-transparent"
                        >
                          <span className="font-semibold">{item.nama}</span>
                          <span className="text-right text-xs tabular-nums text-muted-foreground">
                            {nonaktif
                              ? `Sudah pilih ${menuKaryawan.shiftTerpilih}`
                              : `${item.jam_anjuran ? `${item.jam_anjuran} · ` : ""}maks ${item.batas_menit} mnt`}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
              <Button
                onClick={() => {
                  const k = menuKaryawan;
                  setMenuKaryawan(null);
                  setPilih({ k, mode: "absen", jenis: "pulang" });
                }}
                className="h-14 gap-2 rounded-xl bg-pulang text-base font-bold text-white hover:bg-pulang-hover"
              >
                <LogOut className="size-5" aria-hidden="true" />
                Absen Pulang
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {pilih && (
        <KameraSelfie
          judul={judulKamera}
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
  if (k.aktivitasAktif) {
    return (
      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-900">
        <RotateCcw className="size-4" aria-hidden="true" />
        Kembali
      </span>
    );
  }
  const masuk = !k.jamMasuk;
  const Icon = masuk ? LogIn : Clock;
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold", masuk ? "text-masuk" : "text-pulang")}>
      <Icon className="size-4" aria-hidden="true" />
      {masuk ? "Masuk" : "Pilih"}
    </span>
  );
}
