import { redirect } from "next/navigation";
import { getProfil } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { LoginForm } from "./login-form";

export const metadata = { title: "Masuk · Absensi Toko" };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const [profil, { data: toko }, sp] = await Promise.all([
    getProfil(),
    createAdminClient().from("store_settings").select("nama_toko, foto_toko").eq("id", true).maybeSingle(),
    searchParams,
  ]);
  if (profil?.aktif) redirect(profil.role === "admin" ? "/admin" : "/");

  const pesanAwal = sp.error === "nonaktif" ? "Akun Anda dinonaktifkan. Hubungi admin." : undefined;
  const namaToko = toko?.nama_toko || process.env.NEXT_PUBLIC_NAMA_APP || "Absensi Toko";

  return (
    <main className="flex flex-1 flex-col items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          {toko?.foto_toko && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`/api/foto-profil?path=${encodeURIComponent(toko.foto_toko)}`}
              alt={namaToko}
              width={88}
              height={88}
              fetchPriority="high"
              className="mb-3 size-[88px] rounded-full border-[1.5px] border-border object-cover"
            />
          )}
          <h1 className="text-2xl font-extrabold tracking-tight">{namaToko}</h1>
          <p className="mt-1 text-sm text-muted-foreground">Masuk dengan username atau nomor HP.</p>
        </div>
        <LoginForm pesanAwal={pesanAwal} />
      </div>
    </main>
  );
}
