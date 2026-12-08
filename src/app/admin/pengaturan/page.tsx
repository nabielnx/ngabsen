import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth";
import { logout } from "@/app/(auth)/login/actions";
import { getPengaturan } from "@/lib/data";
import { formatTime } from "@/lib/waktu";
import { FormPengaturan } from "./form-pengaturan";

export const metadata = { title: "Pengaturan · Admin" };

export default async function PengaturanPage() {
  await requireAdmin();
  const p = await getPengaturan();
  return (
    <div className="mx-auto w-full max-w-xl">
      <h1 className="mb-4 text-xl font-bold">Pengaturan</h1>
      <FormPengaturan
        nama_toko={p.nama_toko}
        jam_masuk={formatTime(p.shift.jam_masuk)}
        jam_pulang={formatTime(p.shift.jam_pulang)}
        toleransi_menit={p.shift.toleransi_menit}
      />
      <form action={logout} className="mt-6 border-t-[1.5px] pt-6">
        <Button type="submit" variant="outline" className="w-full"><LogOut aria-hidden="true" /> Keluar</Button>
      </form>
    </div>
  );
}
