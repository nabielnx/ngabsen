import { NextResponse, type NextRequest } from "next/server";
import { getProfil } from "@/lib/auth";
import { sedangModeAbsen } from "@/lib/mode-absen";
import { ambilRekap, getPengaturan } from "@/lib/data";
import { keRekapEkspor } from "@/lib/rekap-ekspor";
import { isBulan, tanggalDalamBulan } from "@/lib/waktu";

/** GET /api/admin/rekap?bulan=YYYY-MM — data rekap bulanan (JSON) untuk ekspor Excel. Admin saja. */
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const profil = await getProfil();
  if (!profil?.aktif || profil.role !== "admin" || (await sedangModeAbsen())) {
    return NextResponse.json({ pesan: "Hanya admin" }, { status: 403 });
  }
  const bulan = request.nextUrl.searchParams.get("bulan") ?? "";
  if (!isBulan(bulan)) return NextResponse.json({ pesan: "Bulan tidak valid" }, { status: 400 });

  const [baris, pengaturan] = await Promise.all([
    ambilRekap({ tanggalList: tanggalDalamBulan(bulan) }),
    getPengaturan(),
  ]);
  return NextResponse.json(keRekapEkspor(bulan, pengaturan.nama_toko, baris), {
    headers: { "Cache-Control": "private, no-store" },
  });
}
