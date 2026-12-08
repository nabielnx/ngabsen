import type { MetadataRoute } from "next";

const NAMA = process.env.NEXT_PUBLIC_NAMA_APP || "Absensi Toko";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: NAMA,
    short_name: NAMA.length > 12 ? "Absensi" : NAMA,
    description: "Absen masuk & pulang karyawan toko",
    lang: "id",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#ffffff",
    theme_color: "#171717",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
