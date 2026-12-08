"use client";

import { useEffect } from "react";

/** Mendaftarkan service worker (hanya di produksi agar tidak mengganggu dev/HMR). */
export function DaftarServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
  }, []);
  return null;
}
