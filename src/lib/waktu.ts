/**
 * Helper waktu. SEMUA tanggal/jam aplikasi memakai zona Asia/Jakarta (WIB, UTC+7, tanpa DST).
 * Sumber kebenaran jam absen tetap now() di database; helper ini untuk tampilan & rekap.
 */
export const TZ = "Asia/Jakarta";

const fmtTanggal = new Intl.DateTimeFormat("en-CA", {
  timeZone: TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const fmtJam = new Intl.DateTimeFormat("id-ID", {
  timeZone: TZ,
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});
const fmtJamDetik = new Intl.DateTimeFormat("id-ID", {
  timeZone: TZ,
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

/** "YYYY-MM-DD" untuk saat tertentu menurut WIB. */
export function tanggalJakarta(d: Date = new Date()): string {
  return fmtTanggal.format(d);
}

/** "HH.MM" WIB dari ISO timestamp / Date. */
export function formatJam(v: string | Date | null | undefined): string {
  if (!v) return "–";
  return fmtJam.format(typeof v === "string" ? new Date(v) : v).replace(/\./g, ":");
}

export function formatJamDetik(v: Date): string {
  return fmtJamDetik.format(v).replace(/\./g, ":");
}

/** "HH:MM" dari kolom time Postgres ("07:15:00"). */
export function formatTime(t: string | null | undefined): string {
  return t ? t.slice(0, 5) : "–";
}

export const NAMA_HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
export const NAMA_BULAN = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

/** Parse "YYYY-MM-DD" sebagai tanggal kalender (tanpa zona). */
function parts(tanggal: string): [number, number, number] {
  const [y, m, d] = tanggal.split("-").map(Number);
  return [y, m, d];
}

/** Tanggal kalender sebagai Date pukul 00:00 UTC (untuk aritmetika tanggal & sel Excel). */
export function tanggalKeDateUTC(tanggal: string): Date {
  const [y, m, d] = parts(tanggal);
  return new Date(Date.UTC(y, m - 1, d));
}

/** Indeks hari (0 = Minggu) untuk tanggal kalender "YYYY-MM-DD". */
export function hariKe(tanggal: string): number {
  return tanggalKeDateUTC(tanggal).getUTCDay();
}

/** "Senin, 7 Desember 2026" */
export function formatTanggalPanjang(tanggal: string): string {
  const [y, m, d] = parts(tanggal);
  return `${NAMA_HARI[hariKe(tanggal)]}, ${d} ${NAMA_BULAN[m - 1]} ${y}`;
}

/** "7 Des" */
export function formatTanggalPendek(tanggal: string): string {
  const [, m, d] = parts(tanggal);
  return `${d} ${NAMA_BULAN[m - 1].slice(0, 3)}`;
}

export function namaHari(tanggal: string): string {
  return NAMA_HARI[hariKe(tanggal)];
}

/** "Senin, 7 Des" untuk satu hari, "7 Des – 9 Des" untuk rentang. */
export function formatRentangTanggal(mulai: string, selesai: string): string {
  return mulai === selesai
    ? `${namaHari(mulai)}, ${formatTanggalPendek(mulai)}`
    : `${formatTanggalPendek(mulai)} – ${formatTanggalPendek(selesai)}`;
}

/** "Desember 2026" dari "YYYY-MM" */
export function formatBulan(bulan: string): string {
  const [y, m] = bulan.split("-").map(Number);
  return `${NAMA_BULAN[m - 1]} ${y}`;
}

/** Tambah n hari ke tanggal kalender. */
export function tambahHari(tanggal: string, n: number): string {
  const [y, m, d] = parts(tanggal);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/** Semua tanggal dalam bulan "YYYY-MM". */
export function tanggalDalamBulan(bulan: string): string[] {
  const [y, m] = bulan.split("-").map(Number);
  const jumlah = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return Array.from({ length: jumlah }, (_, i) => `${bulan}-${String(i + 1).padStart(2, "0")}`);
}

export function isTanggal(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = parts(s);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function isBulan(s: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(s);
}

type Param = string | string[] | undefined;

/** Bulan dari query `?bulan=YYYY-MM`, maksimal bulan ini (default bulan ini). */
export function bulanDariParam(q: Param): { bulan: string; bulanIni: string } {
  const bulanIni = tanggalJakarta().slice(0, 7);
  const bulan = typeof q === "string" && isBulan(q) && q <= bulanIni ? q : bulanIni;
  return { bulan, bulanIni };
}

/** Tanggal dari query `?tanggal=YYYY-MM-DD`, maksimal hari ini (default hari ini). */
export function tanggalDariParam(q: Param): { tanggal: string; hariIni: string } {
  const hariIni = tanggalJakarta();
  const tanggal = typeof q === "string" && isTanggal(q) && q <= hariIni ? q : hariIni;
  return { tanggal, hariIni };
}

/** Konversi "YYYY-MM-DD" + "HH:MM[:SS]" WIB menjadi Date (instan). */
export function wibKeDate(tanggal: string, jam: string): Date {
  const j = jam.length === 5 ? `${jam}:00` : jam;
  return new Date(`${tanggal}T${j}+07:00`);
}

/** Waktu server saat render (ms). Dibungkus agar jelas ini sengaja dibaca per request. */
export function waktuServerMs(): number {
  return Date.now();
}
