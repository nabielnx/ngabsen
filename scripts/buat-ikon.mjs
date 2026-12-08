/**
 * Membuat ikon PWA dari SVG (sekali jalan; hasil di-commit ke public/icons).
 *   node scripts/buat-ikon.mjs
 * Ganti warna/ikon di SVG di bawah lalu jalankan ulang bila ingin logo toko sendiri.
 */
import sharp from "sharp";

const BG = "#171717";
// Etalase toko + tanda centang (lucide "store" disederhanakan)
const glyph = (scale, offset) => `
  <g transform="translate(${offset} ${offset}) scale(${scale})" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
    <path d="M2 7l1.6-3.6A2 2 0 0 1 5.4 2.2h13.2a2 2 0 0 1 1.8 1.2L22 7"/>
    <path d="M4 10v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-9"/>
    <path d="M2 7h20v1a3 3 0 0 1-5 2.2A3 3 0 0 1 12 10a3 3 0 0 1-5 .2A3 3 0 0 1 2 8z"/>
    <path d="M9 15.5l2 2 4-4" stroke-width="2"/>
  </g>`;

const svg = (size, { maskable = false, rounded = true } = {}) => {
  const pad = maskable ? size * 0.22 : size * 0.16;
  const scale = (size - pad * 2) / 24;
  const r = rounded && !maskable ? size * 0.22 : 0;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <rect width="${size}" height="${size}" rx="${r}" fill="${BG}"/>${glyph(scale, pad)}</svg>`);
};

await sharp(svg(192)).png().toFile("public/icons/icon-192.png");
await sharp(svg(512)).png().toFile("public/icons/icon-512.png");
await sharp(svg(512, { maskable: true })).png().toFile("public/icons/maskable-512.png");
await sharp(svg(180, { rounded: false })).png().toFile("public/icons/apple-touch-icon.png");
await sharp(svg(32)).png().toFile("src/app/icon.png");
console.log("Ikon dibuat di public/icons/ dan src/app/icon.png");
