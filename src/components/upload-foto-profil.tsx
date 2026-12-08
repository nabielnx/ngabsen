"use client";

import { useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent, type PointerEvent } from "react";
import { useRouter } from "next/navigation";
import { Camera, Trash2, ZoomIn, ZoomOut } from "lucide-react";
import { toast } from "sonner";
import { Avatar } from "@/components/avatar";
import { Button } from "@/components/ui/button";
import { pesanDari } from "@/lib/form";
import { potongFotoProfil } from "@/lib/image";

const VIEW = 240;
const MIN_ZOOM = 1;
const MAX_ZOOM = 3;

type Sumber = { url: string; nw: number; nh: number };

function batasGeser(sumber: Sumber, zoom: number) {
  const baseScale = Math.max(VIEW / sumber.nw, VIEW / sumber.nh);
  const dispW = sumber.nw * baseScale * zoom;
  const dispH = sumber.nh * baseScale * zoom;
  return {
    dispW,
    dispH,
    maxX: Math.max(0, (dispW - VIEW) / 2),
    maxY: Math.max(0, (dispH - VIEW) / 2),
  };
}

function jepit(v: number, maks: number) {
  return Math.max(-maks, Math.min(maks, v));
}

/** Kontrol unggah, potong/geser/zoom, dan hapus foto profil (256x256 JPEG). */
export function UploadFotoProfil({
  nama,
  foto,
  userId,
  target,
}: {
  nama: string;
  foto: string | null;
  userId?: string;
  target?: "toko";
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const dragRef = useRef<{ startX: number; startY: number; ox: number; oy: number } | null>(null);

  const [path, setPath] = useState<string | null>(foto);
  const [sumber, setSumber] = useState<Sumber | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [proses, setProses] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => () => {
    if (sumber) URL.revokeObjectURL(sumber.url);
  }, [sumber]);

  function tutupCrop() {
    setSumber(null);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  }

  function onPilih(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);

    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      if (!img.naturalWidth || !img.naturalHeight) {
        URL.revokeObjectURL(url);
        setError("Gambar tidak valid.");
        return;
      }
      setZoom(1);
      setOffset({ x: 0, y: 0 });
      setSumber({ url, nw: img.naturalWidth, nh: img.naturalHeight });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setError("File bukan gambar yang valid.");
    };
    img.src = url;
  }

  function aturZoom(zBaru: number) {
    if (!sumber) return;
    const z = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round(zBaru * 100) / 100));
    const { maxX, maxY } = batasGeser(sumber, z);
    setZoom(z);
    setOffset((o) => ({ x: jepit(o.x, maxX), y: jepit(o.y, maxY) }));
  }

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { startX: e.clientX, startY: e.clientY, ox: offset.x, oy: offset.y };
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    if (!dragRef.current || !sumber) return;
    const { maxX, maxY } = batasGeser(sumber, zoom);
    const nx = dragRef.current.ox + (e.clientX - dragRef.current.startX);
    const ny = dragRef.current.oy + (e.clientY - dragRef.current.startY);
    setOffset({ x: jepit(nx, maxX), y: jepit(ny, maxY) });
  }

  function onPointerUp() {
    dragRef.current = null;
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (!sumber) return;
    const langkah = 8;
    const { maxX, maxY } = batasGeser(sumber, zoom);
    if (e.key === "ArrowLeft") { e.preventDefault(); setOffset((o) => ({ ...o, x: jepit(o.x - langkah, maxX) })); }
    if (e.key === "ArrowRight") { e.preventDefault(); setOffset((o) => ({ ...o, x: jepit(o.x + langkah, maxX) })); }
    if (e.key === "ArrowUp") { e.preventDefault(); setOffset((o) => ({ ...o, y: jepit(o.y - langkah, maxY) })); }
    if (e.key === "ArrowDown") { e.preventDefault(); setOffset((o) => ({ ...o, y: jepit(o.y + langkah, maxY) })); }
  }

  async function simpanCrop() {
    if (!sumber || !imgRef.current) return;
    setError(null);
    setProses(true);
    try {
      const blob = await potongFotoProfil(imgRef.current, {
        offsetX: offset.x,
        offsetY: offset.y,
        zoom,
        viewSize: VIEW,
      });
      const fd = new FormData();
      fd.set("foto", blob, "profil.jpg");
      if (target) fd.set("target", target);
      else if (userId) fd.set("user_id", userId);

      const res = await fetch("/api/foto-profil", { method: "POST", body: fd });
      const data = (await res.json().catch(() => null)) as
        | { ok: true; path: string }
        | { ok: false; pesan: string }
        | null;
      if (!data) throw new Error("Server tidak merespons.");
      if (!data.ok) throw new Error(data.pesan);

      setPath(data.path);
      tutupCrop();
      toast.success("Foto profil tersimpan.");
      router.refresh();
    } catch (err) {
      setError(pesanDari(err, "Gagal mengunggah foto profil."));
    } finally {
      setProses(false);
    }
  }

  async function onHapus() {
    setError(null);
    setProses(true);
    try {
      const url = target
        ? `/api/foto-profil?target=${encodeURIComponent(target)}`
        : userId
          ? `/api/foto-profil?user_id=${encodeURIComponent(userId)}`
          : "/api/foto-profil";
      const res = await fetch(url, { method: "DELETE" });
      const data = (await res.json().catch(() => null)) as { ok: boolean; pesan?: string } | null;
      if (!data?.ok) throw new Error(data?.pesan ?? "Gagal menghapus foto profil.");

      setPath(null);
      toast.success("Foto profil dihapus.");
      router.refresh();
    } catch (err) {
      setError(pesanDari(err, "Gagal menghapus foto profil."));
    } finally {
      setProses(false);
    }
  }

  if (sumber) {
    const { dispW, dispH } = batasGeser(sumber, zoom);
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border-[1.5px] border-border bg-secondary p-3">
        <p className="text-xs font-medium text-muted-foreground">Geser dan perbesar untuk memposisikan wajah</p>

        <div
          role="application"
          tabIndex={0}
          aria-label="Area geser foto profil. Gunakan mouse, sentuhan, atau tombol panah."
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onKeyDown={onKeyDown}
          style={{ width: VIEW, height: VIEW }}
          className="relative cursor-grab overflow-hidden rounded-xl border-[1.5px] border-primary bg-black touch-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:cursor-grabbing"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={imgRef}
            src={sumber.url}
            alt="Pratinjau potong foto profil"
            width={Math.round(dispW)}
            height={Math.round(dispH)}
            draggable={false}
            style={{
              width: dispW,
              height: dispH,
              maxWidth: "none",
              transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
            }}
            className="pointer-events-none absolute top-1/2 left-1/2"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full border-2 border-white shadow-[0_0_0_999px_rgba(0,0,0,0.45)]"
          />
        </div>

        <div className="flex w-full max-w-[240px] items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={proses || zoom <= MIN_ZOOM}
            onClick={() => aturZoom(zoom - 0.2)}
            aria-label="Perkecil"
          >
            <ZoomOut className="size-4" aria-hidden="true" />
          </Button>
          <input
            type="range"
            min={MIN_ZOOM}
            max={MAX_ZOOM}
            step={0.05}
            value={zoom}
            onChange={(e) => aturZoom(Number(e.target.value))}
            disabled={proses}
            aria-label="Perbesar foto"
            className="h-2 flex-1 cursor-pointer accent-primary"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={proses || zoom >= MAX_ZOOM}
            onClick={() => aturZoom(zoom + 0.2)}
            aria-label="Perbesar"
          >
            <ZoomIn className="size-4" aria-hidden="true" />
          </Button>
        </div>

        {error && <p role="alert" className="text-sm text-alpa">{error}</p>}

        <div className="grid w-full max-w-[240px] grid-cols-2 gap-2">
          <Button type="button" variant="outline" onClick={tutupCrop} disabled={proses}>
            Batal
          </Button>
          <Button type="button" onClick={simpanCrop} disabled={proses}>
            {proses ? "Menyimpan…" : "Simpan foto"}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-3">
        <Avatar nama={nama} foto={path} size="lg" />
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            onChange={onPilih}
            disabled={proses}
            aria-label={`Pilih foto profil ${nama}`}
            className="sr-only"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-11"
            disabled={proses}
            onClick={() => inputRef.current?.click()}
          >
            <Camera className="size-4" aria-hidden="true" />
            {proses ? "Menyimpan…" : path ? "Ganti foto" : "Pasang foto"}
          </Button>
          {path && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="min-h-11 text-muted-foreground hover:text-alpa"
              disabled={proses}
              onClick={onHapus}
              aria-label={`Hapus foto profil ${nama}`}
            >
              <Trash2 className="size-4" aria-hidden="true" /> Hapus
            </Button>
          )}
        </div>
      </div>
      {error && <p role="alert" className="text-sm text-alpa">{error}</p>}
    </div>
  );
}
