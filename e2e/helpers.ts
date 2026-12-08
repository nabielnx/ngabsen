import type { Page } from "@playwright/test";
import { buatClientSecret } from "../src/lib/supabase/secret";

process.loadEnvFile?.(".env.local");

export const adminDb = buatClientSecret;

export async function login(page: Page, identitas: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("Username atau nomor HP").fill(identitas);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Masuk" }).click();
}

export const AKUN = {
  admin: { username: "e2e-admin", password: "admin-e2e-123", nama: "Admin E2E" },
  budi: { username: "e2e-budi", password: "budi-e2e-123", nama: "Budi E2E", hp: "089900000001" },
  sari: { username: "e2e-sari", password: "sari-e2e-123", nama: "Sari E2E", hp: "089900000002" },
  dewi: { username: "e2e-dewi", password: "dewi-e2e-123", nama: "Dewi Kios E2E" }, // khusus tes tablet
};

/** Pesan alert aplikasi (tanpa route announcer bawaan Next). */
export const alertApp = (page: Page) => page.locator('[role="alert"]:not(#__next-route-announcer__)');
