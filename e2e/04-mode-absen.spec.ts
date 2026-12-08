import { expect, test, type Page } from "@playwright/test";
import { AKUN, adminDb, alertApp, login } from "./helpers";

test.describe.configure({ mode: "serial" });
test.use({ viewport: { width: 1024, height: 768 }, isMobile: false, hasTouch: true });

const PIN = "246810";

async function bukaModeAbsen(page: Page) {
  await login(page, AKUN.admin.username, AKUN.admin.password);
  await page.getByRole("link", { name: "Mode Absen" }).click();
  await page.getByRole("button", { name: "Buka mode absen" }).click();
  await expect(page).toHaveURL(/\/kios$/);
}

test("admin membuat PIN lalu tablet terkunci di layar absen", async ({ page }) => {
  await login(page, AKUN.admin.username, AKUN.admin.password);
  await page.getByRole("link", { name: "Mode Absen" }).click();
  await page.getByLabel("PIN (6 angka)").fill(PIN);
  await page.getByLabel("Ulangi PIN").fill("111111");
  await page.getByRole("button", { name: "Simpan PIN & buka mode absen" }).click();
  await expect(alertApp(page)).toContainText("Ulangi PIN tidak sama");
  await page.getByLabel("PIN (6 angka)").fill(PIN);
  await page.getByLabel("Ulangi PIN").fill(PIN);
  await page.getByRole("button", { name: "Simpan PIN & buka mode absen" }).click();
  await expect(page).toHaveURL(/\/kios$/);

  await page.goto("/admin/karyawan");
  await expect(page).toHaveURL(/\/kios$/);
  expect((await page.request.get("/api/admin/rekap?bulan=2026-01")).status()).toBe(403);
  const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, ...new Array(2000).fill(0)]);
  const absenRes = await page.request.post("/api/absen", {
    multipart: { jenis: "masuk", foto: { name: "x.jpg", mimeType: "image/jpeg", buffer: jpeg } },
  });
  expect(absenRes.status()).toBe(403);
});

test("karyawan absen lewat tablet (cari nama)", async ({ page }) => {
  await bukaModeAbsen(page);
  await page.getByLabel("Cari nama").fill("dewi");
  await expect(page.getByRole("button", { name: /Budi E2E/ })).toHaveCount(0);
  await page.getByRole("button", { name: /Dewi Kios E2E/ }).click();
  await page.getByRole("button", { name: "Ambil Foto" }).click();
  await page.getByRole("button", { name: "Kirim" }).click();
  await expect(page.getByText(/Dewi: absen masuk \d\d:\d\d/)).toBeVisible();
  await expect(page.getByLabel("Cari nama")).toHaveValue("");
  await expect(page.getByRole("button", { name: /Dewi Kios E2E.*Pulang/ })).toBeVisible();

  const db = adminDb();
  const { data: p } = await db.from("profiles").select("id").eq("username", AKUN.dewi.username).single();
  const { data: a } = await db.from("attendance").select("via_tablet_masuk, foto_masuk").eq("user_id", p!.id).single();
  expect(a!.via_tablet_masuk).toBe(true);
  expect(a!.foto_masuk).toMatch(new RegExp(`^${p!.id}/`));
});

test("kembali ke panel admin hanya dengan PIN yang benar", async ({ page }) => {
  await bukaModeAbsen(page);
  await page.getByRole("button", { name: "Admin" }).click();
  await page.getByLabel("PIN (6 angka)").fill("000000");
  await page.getByRole("button", { name: "Buka panel admin" }).click();
  await expect(alertApp(page)).toContainText("PIN salah");
  await page.getByLabel("PIN (6 angka)").fill(PIN);
  await page.getByRole("button", { name: "Buka panel admin" }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await page.goto("/admin/karyawan");
  await expect(page).toHaveURL(/\/admin\/karyawan$/);
});

test("lupa PIN: keluar akun, harus login ulang", async ({ page }) => {
  await bukaModeAbsen(page);
  await page.getByRole("button", { name: "Admin" }).click();
  await page.getByRole("button", { name: /Lupa PIN/ }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/kios");
  await expect(page).toHaveURL(/\/login$/);
});
