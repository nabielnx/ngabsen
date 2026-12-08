import { tambahHari, tanggalJakarta } from "../src/lib/waktu";
import { expect, test } from "@playwright/test";
import ExcelJS from "exceljs";
import { AKUN, adminDb, alertApp, login } from "./helpers";

test.describe.configure({ mode: "serial" });

async function idDari(username: string) {
  const { data } = await adminDb().from("profiles").select("id").eq("username", username).single();
  return data!.id;
}

test("admin melihat rekap harian lengkap dengan foto", async ({ page }) => {
  await login(page, AKUN.admin.username, AKUN.admin.password);
  await expect(page).toHaveURL(/\/admin$/);
  const kartuBudi = page.locator("li", { hasText: "Budi E2E" });
  await expect(kartuBudi.getByText(/Tepat waktu|Telat \d+ mnt/)).toBeVisible();
  const img = kartuBudi.getByRole("img", { name: "Foto Masuk" });
  await expect(img).toBeVisible();
  await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
  await expect(page.locator("li", { hasText: "Sari E2E" }).getByText(/Belum absen|Alpa/)).toBeVisible();
});

test("foto selfie hanya bisa dibuka pemilik atau admin", async ({ page }) => {
  const budiId = await idDari(AKUN.budi.username);
  const { data: absen } = await adminDb().from("attendance").select("foto_masuk").eq("user_id", budiId).single();
  const url = `/api/foto?path=${encodeURIComponent(absen!.foto_masuk!)}`;

  await login(page, AKUN.sari.username, AKUN.sari.password);
  await expect(page.getByRole("heading", { name: /Halo, Sari/ })).toBeVisible();
  expect((await page.request.get(url)).status()).toBe(404);

  await page.getByRole("link", { name: "Akun" }).click();
  await page.getByRole("button", { name: "Keluar" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await login(page, AKUN.budi.username, AKUN.budi.password);
  await expect(page.getByRole("heading", { name: /Halo, Budi/ })).toBeVisible();
  expect((await page.request.get(url)).status()).toBe(200);
});

test("admin menyetujui pengajuan libur & menambah libur toko", async ({ page }) => {
  await login(page, AKUN.admin.username, AKUN.admin.password);
  await page.getByRole("link", { name: /Libur/ }).click();
  const item = page.locator("li", { hasText: "Budi E2E" }).filter({ hasText: "Acara keluarga" });
  await item.getByRole("button", { name: "Setujui" }).click();
  await expect(item.getByRole("button", { name: "Setujui" })).toHaveCount(0);
  const { data } = await adminDb().from("pengajuan_libur").select("status, catatan_admin").eq("user_id", await idDari(AKUN.budi.username)).single();
  expect(data).toEqual({ status: "disetujui", catatan_admin: null });

  await page.getByRole("button", { name: "Libur toko", exact: true }).click();
  await page.getByLabel("Keterangan").fill("Libur uji");
  await page.locator("#toko-mulai").fill("2030-01-01");
  await page.locator("#toko-selesai").fill("2030-01-03");
  await page.getByRole("button", { name: "Tambah libur toko" }).click();
  await expect(page.getByText("3 hari libur toko tersimpan.")).toBeVisible();
});

test("admin mengisi absen manual (koreksi) dengan status dihitung ulang", async ({ page }) => {
  await login(page, AKUN.admin.username, AKUN.admin.password);
  const kartu = page.locator("li", { hasText: "Sari E2E" });
  await kartu.getByRole("button", { name: "Isi manual" }).click();
  await page.getByLabel("Jam masuk").fill("07:30");
  await page.getByLabel("Alasan koreksi").fill("HP rusak, dikonfirmasi pemilik");
  await page.getByRole("button", { name: "Simpan koreksi" }).click();
  await expect(page.getByText("Koreksi tersimpan.")).toBeVisible();
  await expect(kartu.getByText("Telat 15 mnt")).toBeVisible();
  await expect(kartu.getByText(/Dikoreksi: HP rusak/)).toBeVisible();
});

test("admin mengelola akun karyawan", async ({ page, browser }) => {
  await login(page, AKUN.admin.username, AKUN.admin.password);
  await page.getByRole("link", { name: "Karyawan" }).click();
  await page.getByRole("button", { name: "Tambah", exact: true }).click();
  await page.getByLabel("Nama lengkap").fill("Dodi E2E");
  await page.getByLabel("Username (untuk login)").fill("e2e-dodi");
  await page.getByLabel(/No\. HP/).fill("0899-0000-0003");
  await page.getByLabel(/Password awal/).fill("dodi-e2e-123");
  await page.getByRole("button", { name: "Buat akun" }).click();
  await expect(page.getByText("Akun e2e-dodi dibuat.")).toBeVisible();
  const kartu = page.locator("li", { hasText: "Dodi E2E" });
  await expect(kartu.getByText("089900000003")).toBeVisible();

  // username duplikat ditolak
  await page.getByRole("button", { name: "Tambah", exact: true }).click();
  await page.getByLabel("Nama lengkap").fill("Dodi Lagi");
  await page.getByLabel("Username (untuk login)").fill("e2e-dodi");
  await page.getByLabel(/Password awal/).fill("dodi-e2e-123");
  await page.getByRole("button", { name: "Buat akun" }).click();
  await expect(alertApp(page).filter({ hasText: "Username sudah dipakai." })).toBeVisible();
  await page.keyboard.press("Escape");

  // reset password (lewat dialog "Atur")
  await kartu.getByRole("button", { name: "Atur" }).click();
  await page.getByRole("button", { name: "Reset password" }).click();
  await page.getByLabel(/Password baru/).fill("dodi-baru-456");
  await page.getByRole("button", { name: "Simpan password baru" }).click();
  await expect(page.getByText(/Password baru tersimpan/)).toBeVisible();

  const ctx = await browser.newContext();
  const p2 = await ctx.newPage();
  await login(p2, "089900000003", "dodi-baru-456");
  await expect(p2.getByRole("heading", { name: /Halo, Dodi/ })).toBeVisible();

  // nonaktifkan -> tidak bisa login lagi
  await page.getByRole("button", { name: "Nonaktifkan akun" }).click();
  await expect(kartu.getByText("NONAKTIF")).toBeVisible();
  const p3 = await (await browser.newContext()).newPage();
  await login(p3, "e2e-dodi", "dodi-baru-456");
  await expect(alertApp(p3)).toContainText("dinonaktifkan");
  // sesi lama juga tertolak saat absen
  const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, ...new Array(2000).fill(0)]);
  const res = await p2.request.post("/api/absen", {
    multipart: { jenis: "masuk", foto: { name: "x.jpg", mimeType: "image/jpeg", buffer: jpeg } },
  });
  expect([401, 403]).toContain(res.status());
  await ctx.close();
});

test("admin mengubah pengaturan toko", async ({ page }) => {
  await login(page, AKUN.admin.username, AKUN.admin.password);
  await page.getByRole("link", { name: "Pengaturan" }).click();
  await page.getByLabel("Nama toko").fill("Toko Grosir Uji");
  await page.getByLabel("Toleransi telat (menit)").fill("10");
  await page.getByRole("button", { name: "Simpan pengaturan" }).click();
  await expect(page.getByText("Pengaturan tersimpan.")).toBeVisible();
  const db = adminDb();
  const { data: s } = await db.from("store_settings").select("nama_toko, shift:shifts!store_settings_default_shift_id_fkey(toleransi_menit)").single();
  expect(s!.nama_toko).toBe("Toko Grosir Uji");
  expect(s!.shift!.toleransi_menit).toBe(10);
});

test("pengaturan menolak jam pulang sebelum jam masuk", async ({ page }) => {
  await login(page, AKUN.admin.username, AKUN.admin.password);
  await page.getByRole("link", { name: "Pengaturan" }).click();
  await expect(page.getByLabel("Nama toko")).toHaveValue("Toko Grosir Uji");
  await page.getByLabel("Jam pulang").fill("06:00");
  await page.getByRole("button", { name: "Simpan pengaturan" }).click();
  await expect(alertApp(page)).toContainText("Jam pulang harus setelah jam masuk");
});

test("rekap bulanan & ekspor Excel", async ({ page }) => {
  await login(page, AKUN.admin.username, AKUN.admin.password);
  await page.getByRole("link", { name: "Rekap" }).click();
  await expect(page.getByRole("link", { name: "Budi E2E" })).toBeVisible();

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Ekspor Excel" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^rekap-absensi-\d{4}-\d{2}\.xlsx$/);

  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(await file.path());
  const ringkasan = wb.getWorksheet("Ringkasan")!;
  const namaKolom = ringkasan.getColumn(2).values.filter(Boolean).map(String);
  expect(namaKolom).toEqual(expect.arrayContaining(["Budi E2E", "Sari E2E"]));
  const detail = wb.getWorksheet("Detail harian")!;
  expect(detail.rowCount).toBeGreaterThan(1);

  await page.getByRole("link", { name: "Budi E2E" }).click();
  await expect(page.getByRole("heading", { name: "Budi E2E" })).toBeVisible();
});

test("kalender tanggal & pemilih bulan", async ({ page }) => {
  const hariIni = tanggalJakarta();
  const kemarin = tambahHari(hariIni, -1);
  await login(page, AKUN.admin.username, AKUN.admin.password);
  await page.getByRole("button", { name: "Pilih tanggal" }).click();
  await expect(page.getByRole("button", { name: tambahHari(hariIni, 1) })).toHaveCount(hariIni.slice(0, 7) === tambahHari(hariIni, 1).slice(0, 7) ? 1 : 0);
  if (kemarin.slice(0, 7) !== hariIni.slice(0, 7)) await page.getByRole("button", { name: "Bulan sebelumnya" }).click();
  await page.getByRole("button", { name: kemarin, exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`tanggal=${kemarin}$`));

  await page.getByRole("link", { name: "Rekap" }).click();
  await page.getByRole("button", { name: "Pilih bulan" }).click();
  await page.getByRole("button", { name: "Tahun sebelumnya" }).click();
  await page.getByRole("button", { name: "Jan", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`bulan=${Number(hariIni.slice(0, 4)) - 1}-01$`));
});
