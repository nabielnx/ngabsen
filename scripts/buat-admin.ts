/**
 * Membuat akun admin pertama.
 *   npm run admin:buat -- --username pemilik --nama "Pak Budi" --password "rahasia123" [--hp 0812...]
 * Membaca NEXT_PUBLIC_SUPABASE_URL & SUPABASE_SECRET_KEY dari .env.local
 * (untuk produksi: isi env dengan nilai proyek Supabase remote).
 */
import { parseArgs } from "node:util";
import { buatClientSecret } from "../src/lib/supabase/secret";
import { buatAkun } from "../src/lib/kelola-akun";

const { values } = parseArgs({
  options: {
    username: { type: "string" },
    nama: { type: "string" },
    password: { type: "string" },
    hp: { type: "string" },
    role: { type: "string", default: "admin" },
  },
});

async function main() {
  const { username, nama, password, hp, role } = values;
  if (!username || !nama || !password) {
    console.error('Pakai: npm run admin:buat -- --username <u> --nama "<nama>" --password <pw> [--hp 08..]');
    process.exit(1);
  }
  const { id } = await buatAkun(buatClientSecret(), {
    username,
    nama,
    password,
    noHp: hp,
    role: role === "karyawan" ? "karyawan" : "admin",
  });
  console.log(`OK: akun ${role} "${username}" dibuat (${id})`);
}

main().catch((e) => {
  console.error("GAGAL:", e instanceof Error ? e.message : e);
  process.exit(1);
});
