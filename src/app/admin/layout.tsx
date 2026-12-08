import Link from "next/link";
import { Tablet } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { NavBawah } from "@/components/nav-bawah";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getPengaturan } from "@/lib/data";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  await requireAdmin();
  const supabase = await createClient();
  const [pengaturan, { count }] = await Promise.all([
    getPengaturan(),
    supabase.from("pengajuan_libur").select("*", { count: "exact", head: true }).eq("status", "menunggu"),
  ]);

  return (
    <div className="flex flex-1 flex-col pb-20">
      <header className="border-b-[1.5px]">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-2">
          <p className="truncate font-semibold">{pengaturan.nama_toko}</p>
          <Link href="/admin/mode-absen" className={buttonVariants({ variant: "outline", size: "sm" })}>
            <Tablet aria-hidden="true" /> Mode Absen
          </Link>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-4 p-4">{children}</main>
      <NavBawah peran="admin" badge={count ?? 0} />
    </div>
  );
}
