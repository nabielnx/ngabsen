import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";

/**
 * Client dengan SECRET key — melewati RLS. Dipakai lewat `createAdminClient()` (server Next.js),
 * skrip CLI, dan tes e2e. File ini sengaja tanpa "server-only" agar bisa diimpor tsx/Playwright.
 */
export function buatClientSecret() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error("NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SECRET_KEY belum diset");
  return createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
