import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { emailSintetis, normalisasiNoHp, normalisasiUsername, PASSWORD_MIN, USERNAME_REGEX } from "@/lib/akun";

/**
 * Operasi akun yang butuh secret key. Dipakai server action admin dan skrip CLI.
 * (Tidak memakai "server-only" agar bisa diimpor skrip tsx.)
 */
type Admin = SupabaseClient<Database>;

export type DataAkunBaru = {
  nama: string;
  username: string;
  noHp?: string | null;
  password: string;
  role: "admin" | "karyawan";
};

export const BAN_SELAMANYA = "876000h"; // ±100 tahun

function cekPassword(password: string) {
  if (password.length < PASSWORD_MIN) throw new Error(`Password minimal ${PASSWORD_MIN} karakter.`);
}

export async function buatAkun(admin: Admin, input: DataAkunBaru): Promise<{ id: string }> {
  const username = normalisasiUsername(input.username);
  if (!USERNAME_REGEX.test(username)) {
    throw new Error("Username 3–32 karakter: huruf kecil, angka, titik, minus, atau garis bawah.");
  }
  const noHp = input.noHp ? normalisasiNoHp(input.noHp) : null;
  if (input.noHp && !noHp) throw new Error("Format nomor HP tidak valid.");
  cekPassword(input.password);

  const { data: bentrok } = await admin
    .from("profiles")
    .select("username, no_hp")
    .or(noHp ? `username.eq.${username},no_hp.eq.${noHp}` : `username.eq.${username}`);
  if (bentrok?.some((p) => p.username === username)) throw new Error("Username sudah dipakai.");
  if (bentrok?.some((p) => noHp && p.no_hp === noHp)) throw new Error("Nomor HP sudah dipakai.");

  const { data, error } = await admin.auth.admin.createUser({
    email: emailSintetis(username),
    password: input.password,
    email_confirm: true,
    user_metadata: { nama: input.nama },
  });
  if (error || !data.user) {
    if (error?.code === "email_exists") throw new Error("Username sudah dipakai.");
    if (error?.code === "weak_password") throw new Error("Password terlalu lemah.");
    throw new Error(`Gagal membuat akun: ${error?.message ?? "tidak diketahui"}`);
  }

  const { error: errProfil } = await admin.from("profiles").insert({
    id: data.user.id,
    nama: input.nama.trim(),
    username,
    no_hp: noHp,
    role: input.role,
  });
  if (errProfil) {
    await admin.auth.admin.deleteUser(data.user.id); // rollback
    throw new Error(`Gagal menyimpan profil: ${errProfil.message}`);
  }
  return { id: data.user.id };
}

export async function setPassword(admin: Admin, userId: string, password: string) {
  cekPassword(password);
  const { error } = await admin.auth.admin.updateUserById(userId, { password });
  if (error) throw new Error(error.code === "weak_password" ? "Password terlalu lemah." : error.message);
}

export async function setAktif(admin: Admin, userId: string, aktif: boolean, hariIni: string) {
  const { error } = await admin.auth.admin.updateUserById(userId, {
    ban_duration: aktif ? "none" : BAN_SELAMANYA,
  });
  if (error) throw new Error(error.message);
  const { error: e2 } = await admin
    .from("profiles")
    .update({ aktif, nonaktif_sejak: aktif ? null : hariIni })
    .eq("id", userId);
  if (e2) throw new Error(e2.message);
}
