"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CheckCircle2, LogIn, LogOut, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { KameraSelfie } from "@/components/kamera-selfie";
import { pesanDari } from "@/lib/form";
import { formatJam } from "@/lib/waktu";

type Jenis = "masuk" | "pulang";

type Props = {
  jamMasuk: string | null;
  jamPulang: string | null;
};

export function AbsenPanel({ jamMasuk, jamPulang }: Props) {
  const router = useRouter();
  const [jenis, setJenis] = useState<Jenis | null>(null);
  const [kirim, setKirim] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function mulai(j: Jenis) {
    setError(null);
    setJenis(j);
  }

  async function onKirim(foto: Blob) {
    if (!jenis) return;
    setKirim(true);
    try {
      const fd = new FormData();
      fd.set("jenis", jenis);
      fd.set("foto", foto, "selfie.jpg");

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
      if (jenis === "masuk") {
        toast.success(
          data.status === "telat"
            ? `Absen masuk ${jam} tercatat (telat ${data.telat_menit} menit)`
            : `Absen masuk ${jam} tercatat (tepat waktu)`,
        );
      } else {
        toast.success(`Absen pulang ${jam} tercatat. Hati-hati di jalan.`);
      }
      setJenis(null);
      router.refresh();
    } catch (e) {
      setError(pesanDari(e, "Gagal mengirim absen."));
      setJenis(null);
    } finally {
      setKirim(false);
    }
  }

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
          onClick={() => mulai("masuk")}
          className="h-16 gap-3 rounded-xl bg-masuk text-xl font-extrabold text-white hover:bg-masuk-hover"
        >
          <LogIn className="size-6" aria-hidden="true" />
          Absen Masuk
        </Button>
      ) : !jamPulang ? (
        <Button
          onClick={() => mulai("pulang")}
          className="h-16 gap-3 rounded-xl bg-pulang text-xl font-extrabold text-white hover:bg-pulang-hover"
        >
          <LogOut className="size-6" aria-hidden="true" />
          Absen Pulang
        </Button>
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

      {jenis && (
        <KameraSelfie
          judul={jenis === "masuk" ? "Selfie Absen Masuk" : "Selfie Absen Pulang"}
          sedangKirim={kirim}
          onKirim={onKirim}
          onBatal={() => setJenis(null)}
        />
      )}
    </div>
  );
}
