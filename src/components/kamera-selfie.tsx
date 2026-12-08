"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, RotateCcw, Send, SwitchCamera, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { pesanDari } from "@/lib/form";
import { ambilFotoTerkompres } from "@/lib/image";

type Props = {
  judul: string;
  sedangKirim: boolean;
  onKirim: (foto: Blob) => void;
  onBatal: () => void;
};

const PESAN_KAMERA: Record<string, string> = {
  NotAllowedError: "Izin kamera ditolak. Aktifkan izin kamera untuk situs ini di pengaturan browser.",
  NotFoundError: "Kamera tidak ditemukan.",
  NotReadableError: "Kamera sedang dipakai aplikasi lain. Tutup aplikasi kamera atau panggilan video, lalu coba lagi.",
};

function pesanKamera(e: unknown): string {
  if (e instanceof DOMException && PESAN_KAMERA[e.name]) return PESAN_KAMERA[e.name];
  return pesanDari(e, "Kamera tidak bisa dibuka.");
}

function hentikan(stream: MediaStream | null) {
  stream?.getTracks().forEach((t) => t.stop());
}

/** Layar penuh live kamera (tanpa upload galeri): buka kamera, ambil foto, pratinjau, kirim. */
export function KameraSelfie({ judul, sedangKirim, onKirim, onBatal }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [siap, setSiap] = useState(false);
  const [foto, setFoto] = useState<{ blob: Blob; url: string } | null>(null);
  const [kamera, setKamera] = useState<"user" | "environment">("user");
  const [percobaan, setPercobaan] = useState(0);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && !sedangKirim) onBatal();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onBatal, sedangKirim]);

  // Setiap putaran efek punya stream dan flag batal sendiri agar cleanup selalu mematikan kamera.
  useEffect(() => {
    if (foto) return;
    let batal = false;
    let stream: MediaStream | null = null;
    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Browser tidak mendukung kamera. Gunakan Chrome atau Safari terbaru (HTTPS).");
      }
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: kamera }, width: { ideal: 720 }, height: { ideal: 960 } },
        audio: false,
      });
      if (batal) return hentikan(s);
      stream = s;
      const video = videoRef.current;
      if (!video) return;
      video.srcObject = s;
      try {
        await video.play();
      } catch (e) {
        if (!(e instanceof DOMException && e.name === "AbortError")) throw e;
      }
      if (!batal) setSiap(true);
    })().catch((e) => {
      if (!batal) setError(pesanKamera(e));
    });
    return () => {
      batal = true;
      hentikan(stream);
    };
  }, [foto, kamera, percobaan]);

  useEffect(() => () => {
    if (foto) URL.revokeObjectURL(foto.url);
  }, [foto]);

  function bukaUlang() {
    setError(null);
    setSiap(false);
    setPercobaan((n) => n + 1);
  }

  function gantiKamera() {
    setError(null);
    setSiap(false);
    setKamera((k) => (k === "user" ? "environment" : "user"));
  }

  async function jepret() {
    if (!videoRef.current) return;
    try {
      const blob = await ambilFotoTerkompres(videoRef.current, { cermin: kamera === "user" });
      setFoto({ blob, url: URL.createObjectURL(blob) });
    } catch (e) {
      setError(pesanDari(e, "Gagal mengambil foto."));
    }
  }

  function ulangi() {
    setSiap(false);
    setError(null);
    setFoto(null);
  }

  return (
    <div role="dialog" aria-modal="true" aria-label={judul} className="fixed inset-0 z-50 flex flex-col bg-black text-white">
      <div className="flex items-center justify-between gap-2 p-4">
        <h2 className="truncate font-bold">{judul}</h2>
        <div className="flex shrink-0 items-center gap-1">
          {!foto && (
            <Button
              variant="ghost"
              size="icon-lg"
              onClick={gantiKamera}
              disabled={sedangKirim}
              aria-label={kamera === "user" ? "Ganti ke kamera belakang" : "Ganti ke kamera depan"}
              className="text-white hover:bg-zinc-800 hover:text-white"
            >
              <SwitchCamera className="size-6" aria-hidden="true" />
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon-lg"
            onClick={onBatal}
            disabled={sedangKirim}
            aria-label="Batal"
            className="text-white hover:bg-zinc-800 hover:text-white"
          >
            <X className="size-6" aria-hidden="true" />
          </Button>
        </div>
      </div>

      <div className="relative flex flex-1 items-center justify-center overflow-hidden">
        {foto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={foto.url}
            alt="Pratinjau selfie"
            width={640}
            height={480}
            className="max-h-full max-w-full object-contain"
          />
        ) : (
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            className={kamera === "user" ? "max-h-full max-w-full -scale-x-100 object-contain" : "max-h-full max-w-full object-contain"}
          />
        )}
        {!foto && !siap && !error && <p className="absolute text-zinc-300">Membuka kamera…</p>}
        {error && (
          <div className="absolute inset-x-6 mx-auto max-w-md rounded-xl bg-alpa p-4 text-center">
            <p>{error}</p>
            <Button variant="secondary" className="mt-3" onClick={bukaUlang}>Coba lagi</Button>
          </div>
        )}
      </div>

      <div className="mx-auto flex w-full max-w-md flex-col gap-3 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <p className="text-center text-sm text-zinc-300">
          {foto ? "Pastikan wajah dan area toko terlihat jelas sebelum kirim." : "Ambil foto langsung di area toko."}
        </p>
        {foto ? (
          <div className="grid grid-cols-2 gap-3">
            <Button variant="outline" size="lg" className="border-zinc-600 bg-black text-white hover:bg-zinc-800 hover:text-white" onClick={ulangi} disabled={sedangKirim}>
              <RotateCcw aria-hidden="true" /> Ulangi
            </Button>
            <Button size="lg" className="bg-white text-primary hover:bg-muted" onClick={() => onKirim(foto.blob)} disabled={sedangKirim}>
              <Send aria-hidden="true" /> {sedangKirim ? "Mengirim…" : "Kirim"}
            </Button>
          </div>
        ) : (
          <Button size="lg" className="bg-white text-primary hover:bg-muted" onClick={jepret} disabled={!siap}>
            <Camera aria-hidden="true" /> Ambil Foto
          </Button>
        )}
      </div>
    </div>
  );
}
