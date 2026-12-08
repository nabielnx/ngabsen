import { test } from "@playwright/test";
import { tanggalJakarta } from "../src/lib/waktu";
import { AKUN, adminDb, login } from "./helpers";

// Hanya berjalan bila SCREENSHOT_DIR diset: SCREENSHOT_DIR=./shots npx playwright test 99-screenshot
const DIR = process.env.SCREENSHOT_DIR;
test.skip(!DIR, "screenshot dinonaktifkan");

test("screenshot karyawan", async ({ page }) => {
  await page.goto("/login");
  await page.screenshot({ path: `${DIR}/k0-login.png`, fullPage: true });
  await login(page, AKUN.sari.username, AKUN.sari.password);
  await page.getByRole("heading", { name: /Halo/ }).waitFor();
  await page.screenshot({ path: `${DIR}/k1-absen.png`, fullPage: true });
  await page.getByRole("button", { name: /Absen/ }).first().click();
  await page.getByRole("button", { name: "Ambil Foto" }).waitFor();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${DIR}/k2-kamera.png` });
  await page.keyboard.press("Escape");
  await page.goto("/riwayat");
  await page.screenshot({ path: `${DIR}/k3-riwayat.png`, fullPage: true });
  await page.goto("/libur");
  await page.screenshot({ path: `${DIR}/k4-libur.png`, fullPage: true });
  await page.goto("/akun");
  await page.screenshot({ path: `${DIR}/k5-akun.png`, fullPage: true });
});

test("screenshot karyawan sudah absen", async ({ page }) => {
  // Data contoh: masuk 07:30 (telat 15 mnt), pulang 19:25 hari ini.
  const db = adminDb();
  const { data: p } = await db.from("profiles").select("id").eq("username", AKUN.budi.username).single();
  const tgl = tanggalJakarta();
  const { error } = await db.from("attendance").upsert(
    {
      user_id: p!.id, tanggal: tgl, jam_masuk: `${tgl}T07:30:00+07:00`, jam_pulang: `${tgl}T19:25:00+07:00`,
      jadwal_masuk: "07:15", jadwal_pulang: "19:20", toleransi_menit: 5, status: "telat", telat_menit: 15,
    },
    { onConflict: "user_id,tanggal" },
  );
  if (error) throw error;
  await login(page, AKUN.budi.username, AKUN.budi.password);
  await page.getByRole("heading", { name: /Halo/ }).waitFor();
  await page.screenshot({ path: `${DIR}/k6-sudah-absen.png`, fullPage: true });
});

test("screenshot admin", async ({ page }) => {
  await login(page, AKUN.admin.username, AKUN.admin.password);
  await page.waitForURL(/\/admin$/);
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${DIR}/a1-harian.png`, fullPage: true });
  await page.goto("/admin/rekap");
  await page.screenshot({ path: `${DIR}/a2-rekap.png`, fullPage: true });
  await page.goto("/admin/karyawan");
  await page.screenshot({ path: `${DIR}/a3-karyawan.png`, fullPage: true });
  await page.goto("/admin/libur");
  await page.screenshot({ path: `${DIR}/a4-libur.png`, fullPage: true });
  await page.getByRole("button", { name: "Libur toko", exact: true }).click();
  await page.getByRole("dialog").waitFor();
  await page.screenshot({ path: `${DIR}/a4b-dialog.png` });
  await page.keyboard.press("Escape");
  await page.goto("/admin/pengaturan");
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${DIR}/a5-pengaturan.png`, fullPage: true });
});
