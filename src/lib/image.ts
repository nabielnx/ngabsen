import { TARGET_FOTO_BYTES } from "./foto";

/**
 * Ambil frame dari <video> dan kompres ke JPEG ±100 KB (di browser).
 * Sisi terpanjang maksimal 640 px; kualitas diturunkan bertahap sampai <= target.
 */
export async function ambilFotoTerkompres(
  video: HTMLVideoElement,
  opsi: { targetBytes?: number; cermin?: boolean } = {},
): Promise<Blob> {
  const { targetBytes = TARGET_FOTO_BYTES, cermin = false } = opsi;
  const w0 = video.videoWidth;
  const h0 = video.videoHeight;
  if (!w0 || !h0) throw new Error("Kamera belum siap");

  for (const maks of [640, 480, 360]) {
    const skala = Math.min(1, maks / Math.max(w0, h0));
    const w = Math.round(w0 * skala);
    const h = Math.round(h0 * skala);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas tidak didukung");
    if (cermin) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, w, h);

    for (const q of [0.8, 0.7, 0.6, 0.5, 0.4]) {
      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", q));
      if (!blob) throw new Error("Gagal membuat JPEG");
      if (blob.size <= targetBytes) return blob;
      if (maks === 360 && q === 0.4) return blob; // batas bawah: kirim apa adanya
    }
  }
  throw new Error("Gagal mengompres foto");
}

export type AreaCrop = {
  offsetX: number;
  offsetY: number;
  zoom: number;
  viewSize: number;
};

/** Potong gambar sesuai posisi geser & zoom di viewport persegi ke JPEG 256x256. */
export async function potongFotoProfil(
  img: HTMLImageElement,
  { offsetX, offsetY, zoom, viewSize }: AreaCrop,
  ukuran = 256,
): Promise<Blob> {
  const nw = img.naturalWidth;
  const nh = img.naturalHeight;
  if (!nw || !nh) throw new Error("Gambar tidak valid.");

  const baseScale = Math.max(viewSize / nw, viewSize / nh);
  const scale = baseScale * zoom;
  const dispW = nw * scale;
  const dispH = nh * scale;
  const imgLeft = viewSize / 2 - dispW / 2 + offsetX;
  const imgTop = viewSize / 2 - dispH / 2 + offsetY;

  const sx = -imgLeft / scale;
  const sy = -imgTop / scale;
  const sw = viewSize / scale;
  const sh = viewSize / scale;

  const canvas = document.createElement("canvas");
  canvas.width = ukuran;
  canvas.height = ukuran;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas tidak didukung.");
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, ukuran, ukuran);

  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", 0.8));
  if (!blob) throw new Error("Gagal memproses gambar.");
  return blob;
}
