import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormGantiPassword } from "@/components/form-ganti-password";
import { UploadFotoProfil } from "@/components/upload-foto-profil";
import { requireUser } from "@/lib/auth";
import { logout } from "@/app/(auth)/login/actions";

export const metadata = { title: "Akun · Absensi Toko" };

export default async function AkunPage() {
  const profil = await requireUser();
  return (
    <main className="flex flex-col gap-6 p-4">
      <h1 className="pt-2 text-xl font-bold">Akun</h1>
      <section className="flex flex-col gap-3">
        <div>
          <p className="text-lg font-semibold">{profil.nama}</p>
          <p className="text-sm text-muted-foreground">@{profil.username}{profil.no_hp && ` · ${profil.no_hp}`}</p>
        </div>
        <UploadFotoProfil nama={profil.nama} foto={profil.foto_profil} />
      </section>
      <FormGantiPassword />
      <form action={logout}>
        <Button type="submit" variant="outline" className="w-full">
          <LogOut aria-hidden="true" /> Keluar
        </Button>
      </form>
    </main>
  );
}
