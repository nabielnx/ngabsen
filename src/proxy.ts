import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    // Lewati API (route handler mengecek sesi sendiri), aset statis, ikon, manifest, service worker.
    "/((?!api/|_next/static|_next/image|favicon.ico|icon.png|icons/|manifest.webmanifest|sw.js|offline.html|.*\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
