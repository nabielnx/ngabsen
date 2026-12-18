"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CheckCircle2, Clock, LogIn, LogOut, RotateCcw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { KameraSelfie } from "@/components/kamera-selfie";
import { pesanDari } from "@/lib/form";
import { formatJam } from "@/lib/waktu";

type JenisAktivitasItem = {
  id: number;
  nama: string;
  jam_anjuran: string | null;
  batas_menit: number;
};

type AktivitasHariIniItem = {
  id: number;
  activity_type_id: number | null;
  nama_aktivitas: string;
  batas_menit: number;
  jam_mulai: string;
  jam_selesai: string | null;
  durasi_menit: number | null;
  telat_kembali_menit: number;
};

type TargetKamera =
  | { mode: "absen"; jenis: "masuk" | "pulang" }
  | { mode: "mulai"; item: JenisAktivitasItem }
  | { mode: "selesai"; item: AktivitasHariIniItem };

type Props = {
  jamMasuk: string | null;
  jamPulang: string | null;
  jenisAktivitas: JenisAktivitasItem[];
  aktivitasHariIni: AktivitasHariIniItem[];
};

export function AbsenPanel({ jamMasuk, jamPulang, jenisAktivitas, aktivitasHariIni }: Props) {
  const router = useRouter();
  const [target, setTarget] = useState<TargetKamera | null>(null);
  const [kirim, setKirim] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sedangAktif = aktivitasHariIni.find((a) => !a.jam_selesai) ?? null;
  const sudahSelesai = aktivitasHariIni.filter((a) => a.jam_selesai !== null);
  const shiftTerpilih = aktivitasHariIni.find((a) => /shift\s*[12]/i.test(a.nama_aktivitas)) ?? null;

  function bukaKamera(t: TargetKamera) {
    setError(null);
    setTarget(t);
  }

  async function onKirim(foto: Blob) {
    if (!target) return;
    setKirim(true);
    try {
      const fd = new FormData();
      fd.set("foto", foto, "selfie.jpg");

      if (target.mode === "absen") {
        fd.set("jenis", target.jenis);
        const res = await fetch("/api/absen", { method: "POST", body: fd });
        const data = (await res.json().catch(() => null)) as
          | { ok: true; jam: string; status: string; telat_menit: number }
          | { ok: false; pesan: string }
          | null;
        if (!data) throw new Error("Server tidak merespons. Periksa koneksi internet.");
        if (!data.ok) {
          if (res.status === 401) router.push("/login");
          throw new Error(data.pesan);
        }
        const jam = formatJam(data.jam);
        if (target.jenis === "masuk") {
          toast.success(
            data.status === "telat"
              ? `Absen masuk ${jam} tercatat (telat ${data.telat_menit} menit)`
              : `Absen masuk ${jam} tercatat (tepat waktu)`,
          );
        } else {
          toast.success(`Absen pulang ${jam} tercatat. Hati-hati di jalan.`);
        }
      } else {
        fd.set("aksi", target.mode);
        if (target.mode === "mulai") fd.set("activity_type_id", String(target.item.id));
        const res = await fetch("/api/aktivitas", { method: "POST", body: fd });
        const data = (await res.json().catch(() => null)) as
          | { ok: true; aksi: "mulai" | "selesai"; aktivitas: AktivitasHariIniItem }
          | { ok: false; pesan: string }
          | null;
        if (!data) throw new Error("Server tidak merespons. Periksa koneksi internet.");
        if (!data.ok) {
          if (res.status === 401) router.push("/login");
          throw new Error(data.pesan);
        }
        if (target.mode === "mulai") {
          toast.success(`${target.item.nama} dimulai pukul ${formatJam(data.aktivitas.jam_mulai)}`);
        } else {
          const telat = data.aktivitas.telat_kembali_menit;
          toast.success(
            telat > 0
              ? `Kembali kerja ${formatJam(data.aktivitas.jam_selesai)} (lewat ${telat} menit)`
              : `Kembali kerja ${formatJam(data.aktivitas.jam_selesai)} tercatat`,
          );
        }
      }

      setTarget(null);
      router.refresh();
    } catch (e) {
      setError(pesanDari(e, "Gagal mengirim absen."));
      setTarget(null);
    } finally {
      setKirim(false);
    }
  }

  const judulKamera = !target
    ? ""
    : target.mode === "absen"
      ? target.jenis === "masuk"
        ? "Selfie Absen Masuk"
        : "Selfie Absen Pulang"
      : target.mode === "mulai"
        ? `Selfie Mulai ${target.item.nama}`
        : `Selfie Kembali (${target.item.nama_aktivitas})`;

  return (
    <div className="flex flex-col gap-4">
      {error && (
        <div role="alert" className="flex gap-2 text-alpa">
          <TriangleAlert className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <p className="text-sm">{error}</p>
        </div>
      )}

      {!jamMasuk ? (
        <Button
          onClick={() => bukaKamera({ mode: "absen", jenis: "masuk" })}
          className="h-16 gap-3 rounded-xl bg-masuk text-xl font-extrabold text-white hover:bg-masuk-hover"
        >
          <LogIn className="size-6" aria-hidden="true" />
          Absen Masuk
        </Button>
      ) : !jamPulang ? (
        <>
          {sedangAktif ? (
            <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-bold text-amber-950">Sedang {sedangAktif.nama_aktivitas}</p>
                  <p className="text-sm tabular-nums text-amber-800">
                    Mulai {formatJam(sedangAktif.jam_mulai)} · batas {sedangAktif.batas_menit} mnt
                  </p>
                </div>
                <Clock className="size-5 shrink-0 text-amber-700" aria-hidden="true" />
              </div>
              <Button
                onClick={() => bukaKamera({ mode: "selesai", item: sedangAktif })}
                className="h-14 gap-2 rounded-xl bg-masuk text-base font-bold text-white hover:bg-masuk-hover"
              >
                <RotateCcw className="size-5" aria-hidden="true" />
                Kembali Kerja
              </Button>
            </div>
          ) : (
            jenisAktivitas.length > 0 && (
              <section className="flex flex-col gap-2">
                <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  Aktivitas Tengah Hari
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {jenisAktivitas.map((item) => {
                    const adalahShift = /shift\s*[12]/i.test(item.nama);
                    const nonaktif = Boolean(shiftTerpilih && adalahShift);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={nonaktif}
                        onClick={() => bukaKamera({ mode: "mulai", item })}
                        className="flex min-h-14 flex-col items-start justify-center rounded-xl border px-3 py-2.5 text-left transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:bg-muted/50 disabled:opacity-55 disabled:hover:bg-muted/50"
                      >
                        <span className="text-sm font-semibold">{item.nama}</span>
                        <span className="text-xs tabular-nums text-muted-foreground">
                          {nonaktif
                            ? `Sudah pilih ${shiftTerpilih?.nama_aktivitas}`
                            : `${item.jam_anjuran ? `${item.jam_anjuran} · ` : ""}maks ${item.batas_menit} mnt`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            )
          )}

          <Button
            disabled={Boolean(sedangAktif)}
            onClick={() => bukaKamera({ mode: "absen", jenis: "pulang" })}
            className="h-16 gap-3 rounded-xl bg-pulang text-xl font-extrabold text-white hover:bg-pulang-hover disabled:opacity-50"
          >
            <LogOut className="size-6" aria-hidden="true" />
            Absen Pulang
          </Button>
          {sedangAktif && (
            <p className="text-center text-xs text-muted-foreground">
              Klik Kembali Kerja dulu sebelum Absen Pulang.
            </p>
          )}
        </>
      ) : (
        <div className="flex items-center justify-center gap-2 py-2 text-masuk">
          <CheckCircle2 className="size-6" aria-hidden="true" />
          <p className="text-lg font-bold">Selesai hari ini</p>
        </div>
      )}

      {!jamPulang && (
        <p className="text-center text-sm text-muted-foreground">
          Selfie diambil langsung di area toko.
        </p>
      )}

      {sudahSelesai.length > 0 && (
        <section className="mt-2 border-t pt-3">
          <p className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Aktivitas Hari Ini
          </p>
          <ul className="flex flex-col divide-y text-sm">
            {sudahSelesai.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-2 py-2">
                <span className="font-medium">{a.nama_aktivitas}</span>
                <span className="tabular-nums text-muted-foreground">
                  {formatJam(a.jam_mulai)} - {formatJam(a.jam_selesai)}
                  {a.telat_kembali_menit > 0 && (
                    <span className="ml-1.5 font-semibold text-alpa">+{a.telat_kembali_menit} mnt</span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {target && (
        <KameraSelfie
          judul={judulKamera}
          sedangKirim={kirim}
          onKirim={onKirim}
          onBatal={() => setTarget(null)}
        />
      )}
    </div>
  );
}
