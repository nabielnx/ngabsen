import { redirect } from "next/navigation";
import { getProfil } from "@/lib/auth";
import { LoginForm } from "./login-form";

export const metadata = { title: "Masuk · Absensi Toko" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const profil = await getProfil();
  if (profil?.aktif) redirect(profil.role === "admin" ? "/admin" : "/");

  const { error } = await searchParams;
  const pesanAwal = error === "nonaktif" ? "Akun Anda dinonaktifkan. Hubungi admin." : undefined;

  return (
    <main className="flex flex-1 flex-col items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <div className="mb-6">
          <h1 className="text-2xl font-extrabold tracking-tight">Absensi Toko</h1>
          <p className="mt-1 text-sm text-muted-foreground">Masuk dengan username atau nomor HP.</p>
        </div>
        <LoginForm pesanAwal={pesanAwal} />
      </div>
    </main>
  );
}
