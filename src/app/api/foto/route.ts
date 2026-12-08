import { NextResponse, type NextRequest } from "next/server";
import { BUCKET_SELFIE } from "@/lib/foto";
import { createClient } from "@/lib/supabase/server";

/**
 * GET /api/foto?path=<user_id>/<file>.jpg
 * Proxy foto dari bucket privat. Hak akses ditegakkan oleh RLS storage
 * (pemilik atau admin) karena download memakai sesi user, bukan secret key.
 */
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const path = request.nextUrl.searchParams.get("path") ?? "";
  if (!/^[0-9a-f-]{36}\/[\w.-]+\.jpg$/.test(path)) {
    return new NextResponse("Path tidak valid", { status: 400 });
  }
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims?.sub) return new NextResponse("Unauthorized", { status: 401 });

  const { data, error } = await supabase.storage.from(BUCKET_SELFIE).download(path);
  if (error || !data) return new NextResponse("Foto tidak ditemukan", { status: 404 });

  return new NextResponse(data, {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
