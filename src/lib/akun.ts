/** Normalisasi identitas login: username atau nomor HP. */

/** "+62 812-3456-789" / "62812..." / "0812..." -> "0812..."; null bila bukan nomor HP. */
export function normalisasiNoHp(input: string): string | null {
  const digits = input.replace(/[\s\-().]/g, "");
  let n = digits;
  if (n.startsWith("+62")) n = "0" + n.slice(3);
  else if (n.startsWith("62")) n = "0" + n.slice(2);
  else if (n.startsWith("8")) n = "0" + n;
  return /^0[0-9]{8,14}$/.test(n) ? n : null;
}

export function normalisasiUsername(input: string): string {
  return input.trim().toLowerCase();
}

export const USERNAME_REGEX = /^[a-z0-9._-]{3,32}$/;
export const PASSWORD_MIN = 8;

export function emailSintetis(username: string): string {
  const domain = process.env.AUTH_EMAIL_DOMAIN || "absensi.local";
  return `${username}@${domain}`;
}
