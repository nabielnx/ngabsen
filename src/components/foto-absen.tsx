"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

type Props = {
  path: string | null;
  label: string;
  judul?: string;
  nama?: string;
  jam?: string | null;
  viaTablet?: boolean;
};

/** Thumbnail selfie 56x56 (dimuat lewat /api/foto dengan RLS); klik untuk memeriksa wajah & latar toko. */
export function FotoAbsen({ path, label, judul, nama, jam, viaTablet }: Props) {
  const [open, setOpen] = useState(false);
  if (!path) return null;
  const src = `/api/foto?path=${encodeURIComponent(path)}`;
  const detail = [jam ? `${jam} WIB` : null, viaTablet ? "via tablet" : "via HP"].filter(Boolean).join(" · ");
  const teksJudul = judul ?? label;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="relative size-14 shrink-0 overflow-hidden rounded-lg border-[1.5px] border-border transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-ring md:size-16"
        aria-label={nama ? `Foto ${teksJudul} ${nama}` : `Foto ${teksJudul}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={`Foto ${teksJudul}`} width={64} height={64} loading="lazy" className="size-full object-cover" />
        <span className="absolute inset-x-0 bottom-0 truncate bg-primary px-1 text-xs font-semibold text-white">{label}</span>
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogTitle>{nama ? `${nama} · Foto ${teksJudul}` : `Foto ${teksJudul}`}</DialogTitle>
          {detail && <DialogDescription className="tabular-nums">{detail}</DialogDescription>}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={nama ? `Foto ${label} ${nama}` : `Foto ${label}`}
            width={640}
            height={480}
            className="w-full rounded-lg border-[1.5px] border-border"
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
