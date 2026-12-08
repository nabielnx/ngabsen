"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

type Props = {
  path: string | null;
  label: string;
  nama?: string;
  jam?: string | null;
  viaTablet?: boolean;
};

/** Thumbnail selfie 56x56 (dimuat lewat /api/foto dengan RLS); klik untuk memeriksa wajah & latar toko. */
export function FotoAbsen({ path, label, nama, jam, viaTablet }: Props) {
  const [open, setOpen] = useState(false);
  if (!path) return null;
  const src = `/api/foto?path=${encodeURIComponent(path)}`;
  const detail = [jam ? `${jam} WIB` : null, viaTablet ? "via tablet" : "via HP"].filter(Boolean).join(" · ");
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="relative size-14 shrink-0 overflow-hidden rounded-lg border-[1.5px] border-border transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-ring md:size-16"
        aria-label={nama ? `Foto ${label} ${nama}` : `Foto ${label}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={`Foto ${label}`} width={64} height={64} loading="lazy" className="size-full object-cover" />
        <span className="absolute inset-x-0 bottom-0 bg-primary text-xs font-semibold text-white">{label}</span>
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogTitle>{nama ? `${nama} · Foto ${label}` : `Foto ${label}`}</DialogTitle>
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
