import { z } from "zod";
import { PASSWORD_MIN } from "./akun";

/** Hasil server action form: pesan error atau pesan sukses. */
export type FormState = { error?: string; ok?: string };
export type AksiForm = (prev: FormState, fd: FormData) => Promise<FormState>;

/** Validasi FormData dengan zod; kembalikan data atau pesan error pertama. */
export function parseForm<T extends z.ZodType>(
  skema: T,
  fd: FormData,
): { success: true; data: z.infer<T> } | { success: false; error: string } {
  const r = skema.safeParse(Object.fromEntries(fd));
  return r.success
    ? { success: true, data: r.data }
    : { success: false, error: r.error.issues[0]?.message ?? "Data tidak valid." };
}

export const jamSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Format jam HH:MM");

export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN, `Password minimal ${PASSWORD_MIN} karakter`)
  .max(72);

/** Pesan dari error tak dikenal. */
export function pesanDari(e: unknown, cadangan = "Terjadi kesalahan."): string {
  return e instanceof Error ? e.message : cadangan;
}
