import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { UploadFotoProfil } from "@/components/upload-foto-profil";
import { requireAdmin } from "@/lib/auth";
import { logout } from "@/app/(auth)/login/actions";
import { getPengaturan } from "@/lib/data";
import { formatTime } from "@/lib/waktu";
import { FormPengaturan } from "./form-pengaturan";

export const metadata = { title: "Pengaturan · Admin" };

export default async function PengaturanPage() {
  const [, p] = await Promise.all([requireAdmin(), getPengaturan()]);
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <h1 className="text-xl font-bold">Pengaturan</h1>

      <section className="flex flex-col gap-3 border-b-[1.5px] border-border pb-6">
        <div>
          <h2 className="font-bold">Foto profil toko</h2>
          <p className="text-sm text-muted-foreground">Ditampilkan di tengah halaman login.</p>
        </div>
        <UploadFotoProfil target="toko" nama={p.nama_toko} foto={p.foto_toko} />
      </section>

      <FormPengaturan
        nama_toko={p.nama_toko}
        jam_masuk={formatTime(p.shift.jam_masuk)}
        jam_pulang={formatTime(p.shift.jam_pulang)}
        toleransi_menit={p.shift.toleransi_menit}
      />

      <form action={logout} className="border-t-[1.5px] border-border pt-6">
        <Button type="submit" variant="outline" className="w-full"><LogOut aria-hidden="true" /> Keluar</Button>
      </form>
    </div>
  );
}
