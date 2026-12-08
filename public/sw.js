/*
 * Service worker Absensi Toko — sengaja minimal.
 * - Absen WAJIB online (waktu server + unggah selfie), jadi halaman & API TIDAK di-cache.
 * - Aset statis ber-hash (/_next/static) di-cache agar aplikasi cepat dibuka.
 * - Bila offline saat membuka halaman, tampilkan /offline.html.
 */
const VERSI = "v2";
const CACHE_STATIS = `statis-${VERSI}`;
const CACHE_OFFLINE = `offline-${VERSI}`;
const HALAMAN_OFFLINE = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_OFFLINE);
      for (const url of [HALAMAN_OFFLINE, "/icons/icon-192.png"]) {
        const res = await fetch(url, { cache: "reload" });
        if (!res.ok) throw new Error(`Gagal cache ${url}`);
        // Simpan salinan "bersih": response hasil redirect tidak boleh dipakai untuk navigasi.
        await cache.put(url, new Response(await res.blob(), { headers: res.headers }));
      }
    })(),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((k) => k !== CACHE_STATIS && k !== CACHE_OFFLINE).map((k) => caches.delete(k)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Navigasi halaman: selalu jaringan; fallback halaman offline.
  if (req.mode === "navigate") {
    event.respondWith(fetch(req).catch(() => caches.match(HALAMAN_OFFLINE)));
    return;
  }

  // Aset statis ber-hash: cache-first.
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(
      caches.open(CACHE_STATIS).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) cache.put(req, res.clone());
        return res;
      }),
    );
  }
  // Selain itu (API, foto, data RSC): langsung ke jaringan, tidak di-cache.
});
