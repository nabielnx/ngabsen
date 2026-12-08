import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { NavBawah } from "@/components/nav-bawah";

export default async function KaryawanLayout({ children }: LayoutProps<"/">) {
  const profil = await requireUser();
  // Admin memakai panel admin; rekap & absen hanya untuk peran karyawan.
  if (profil.role === "admin") redirect("/admin");

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col pb-20">
      {children}
      <NavBawah peran="karyawan" />
    </div>
  );
}
