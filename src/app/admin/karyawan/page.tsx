import { Avatar } from "@/components/avatar";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AturAkunDialog, TambahKaryawanDialog } from "./dialogs";

export const metadata = { title: "Karyawan · Admin" };

export default async function KaryawanPage() {
  const supabase = await createClient();
  const [admin, { data: profil }] = await Promise.all([
    requireAdmin(),
    supabase
      .from("profiles")
      .select("id, nama, username, no_hp, role, aktif, tanggal_mulai, foto_profil")
      .order("aktif", { ascending: false })
      .order("role", { ascending: false })
      .order("nama"),
  ]);

  const daftar = profil ?? [];
  const karyawan = daftar.filter((p) => p.role === "karyawan");
  const admins = daftar.filter((p) => p.role === "admin");
  const jumlahAktif = karyawan.filter((p) => p.aktif).length;

  const baris = (p: (typeof daftar)[number]) => (
    <li key={p.id} className={`flex items-center justify-between gap-3 py-3.5 md:gap-4 md:py-4 ${p.aktif ? "" : "text-muted-foreground"}`}>
      <div className="flex min-w-0 items-center gap-3 md:gap-4">
        <Avatar nama={p.nama} foto={p.foto_profil} size="sm" className="md:size-12 md:text-sm" />
        <div className="min-w-0">
          <p className="truncate text-base font-semibold md:text-lg">
            {p.nama}
            {!p.aktif && <span className="ml-1.5 text-sm font-semibold text-alpa">Nonaktif</span>}
          </p>
          <p className="truncate text-sm text-muted-foreground md:text-base">@{p.username}{p.no_hp && ` · ${p.no_hp}`}</p>
        </div>
      </div>
      <AturAkunDialog p={p} bisaNonaktif={p.id !== admin.id} />
    </li>
  );

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-bold">Karyawan <span className="font-normal text-muted-foreground">({jumlahAktif})</span></h1>
        <TambahKaryawanDialog />
      </div>
      <ul className="flex flex-col divide-y-[1.5px]">
        {karyawan.length === 0 && <li className="py-3 text-sm text-muted-foreground">Belum ada karyawan.</li>}
        {karyawan.map(baris)}
      </ul>

      <h2 className="pt-2 font-bold">Akun admin</h2>
      <ul className="flex flex-col divide-y-[1.5px]">{admins.map(baris)}</ul>
    </>
  );
}
