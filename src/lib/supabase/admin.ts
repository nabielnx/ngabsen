import "server-only";
import { buatClientSecret } from "./secret";

/**
 * Client dengan SECRET key — melewati RLS. HANYA untuk kode server
 * (insert absensi tervalidasi, kelola akun karyawan, akses storage privat).
 */
export const createAdminClient = buatClientSecret;
