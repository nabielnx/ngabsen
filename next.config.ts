import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const isDev = process.env.NODE_ENV === "development";

// Tunnel HTTPS untuk tes di HP sungguhan (GPS & kamera butuh HTTPS). Hanya berlaku saat `next dev`.
const TUNNEL = ["*.trycloudflare.com", "*.ngrok-free.app", "*.ngrok-free.dev", "*.ngrok.app"];

const nextConfig: NextConfig = {
  reactCompiler: true,
  allowedDevOrigins: TUNNEL,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  experimental: {
    serverActions: {
      // selfie terkompres ±100 KB; beri ruang aman
      bodySizeLimit: "2mb",
      // Di produksi tidak ada origin tambahan (proteksi CSRF bawaan tetap ketat).
      ...(isDev ? { allowedOrigins: TUNNEL } : {}),
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(self), geolocation=(), microphone=()" },
        ],
      },
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
        ],
      },
    ];
  },
};

export default nextConfig;

initOpenNextCloudflareForDev();
