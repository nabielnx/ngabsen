"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, CalendarOff, ClipboardList, Fingerprint, Settings, UserRound, Users } from "lucide-react";
import { cn } from "@/lib/utils";

const MENU = {
  karyawan: [
    { href: "/", label: "Absen", icon: Fingerprint },
    { href: "/riwayat", label: "Riwayat", icon: CalendarDays },
    { href: "/libur", label: "Libur", icon: CalendarOff },
    { href: "/akun", label: "Akun", icon: UserRound },
  ],
  admin: [
    { href: "/admin", label: "Hari ini", icon: ClipboardList },
    { href: "/admin/rekap", label: "Rekap", icon: CalendarDays },
    { href: "/admin/libur", label: "Libur", icon: CalendarOff },
    { href: "/admin/karyawan", label: "Karyawan", icon: Users },
    { href: "/admin/pengaturan", label: "Pengaturan", icon: Settings },
  ],
};
const AKAR = new Set(["/", "/admin"]);

/** Menu bawah ala aplikasi HP. `badge` = angka merah di menu Libur (pengajuan menunggu). */
export function NavBawah({ peran, badge = 0 }: { peran: keyof typeof MENU; badge?: number }) {
  const pathname = usePathname();
  const items = MENU[peran];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t-[1.5px] bg-background pb-[env(safe-area-inset-bottom)]">
      <ul className={cn("mx-auto grid", peran === "admin" ? "max-w-xl grid-cols-5" : "max-w-md grid-cols-4")}>
        {items.map(({ href, label, icon: Icon }) => {
          const aktif = AKAR.has(href) ? pathname === href : pathname.startsWith(href);
          const angka = href.endsWith("/libur") ? badge : 0;
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={aktif ? "page" : undefined}
                className={cn(
                  "relative flex flex-col items-center gap-1 py-2 text-xs font-medium",
                  aktif ? "font-bold text-primary" : "text-muted-foreground",
                )}
              >
                <span className={cn("flex h-7 w-12 items-center justify-center rounded-full", aktif && "bg-primary text-primary-foreground")}>
                  <Icon className="size-5" />
                </span>
                {label}
                {angka > 0 && (
                  <span className="absolute top-0.5 left-1/2 ml-2.5 min-w-5 rounded-full border-2 border-background bg-alpa px-1 text-center text-xs leading-4 font-bold text-white">
                    {angka}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
