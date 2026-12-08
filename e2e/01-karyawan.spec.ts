import { expect, test } from "@playwright/test";
import { BUCKET_SELFIE } from "../src/lib/foto";
import { AKUN, adminDb, alertApp, login } from "./helpers";

test.describe.configure({ mode: "serial" });

test("login gagal dengan password salah", async ({ page }) => {
  await login(page, AKUN.budi.username, "salah-password");
  await expect(alertApp(page)).toContainText("salah");
});

test("halaman butuh login", async ({ page }) => {
  await page.goto("/riwayat");
  await expect(page).toHaveURL(/\/login$/);
});

test("absen masuk lalu pulang dengan selfie kamera langsung", async ({ page }) => {
  await login(page, "0899 0000 0001", AKUN.budi.password);
  await expect(page.getByRole("heading", { name: /Halo, Budi/ })).toBeVisible();
  await page.getByRole("button", { name: "Absen Masuk" }).click();
  await page.getByRole("button", { name: "Ambil Foto" }).click();
  await expect(page.getByAltText("Pratinjau selfie")).toBeVisible();
  await page.getByRole("button", { name: "Kirim" }).click();
  await expect(page.getByText(/Absen masuk \d\d:\d\d tercatat/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Absen Pulang" })).toBeVisible();

  const db = adminDb();
  const { data: profil } = await db.from("profiles").select("id").eq("username", AKUN.budi.username).single();
  const { data: absen } = await db.from("attendance").select("*").eq("user_id", profil!.id).single();
  expect(absen!.foto_masuk).toMatch(new RegExp(`^${profil!.id}/`));
  expect(Math.abs(new Date(absen!.jam_masuk!).getTime() - Date.now())).toBeLessThan(60_000);
  const foto = await db.storage.from(BUCKET_SELFIE).download(absen!.foto_masuk!);
  expect(foto.data!.size).toBeGreaterThan(1000);
  expect(foto.data!.size).toBeLessThanOrEqual(110 * 1024);

  await page.getByRole("button", { name: "Absen Pulang" }).click();
  await page.getByRole("button", { name: "Ambil Foto" }).click();
  await page.getByRole("button", { name: "Kirim" }).click();
  await expect(page.getByText(/Absen pulang \d\d:\d\d tercatat/)).toBeVisible();
  await expect(page.getByText("Selesai hari ini")).toBeVisible();
});

test("absen ganda & tanpa foto lewat API langsung ditolak", async ({ page }) => {
  await login(page, AKUN.budi.username, AKUN.budi.password);
  await expect(page.getByText("Selesai hari ini")).toBeVisible();
  const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, ...new Array(2000).fill(0)]);
  const res = await page.request.post("/api/absen", {
    multipart: {
      jenis: "masuk",
      foto: { name: "x.jpg", mimeType: "image/jpeg", buffer: jpeg },
    },
  });
  expect(res.status()).toBe(409);

  const tanpaFoto = await page.request.post("/api/absen", {
    multipart: { jenis: "masuk" },
  });
  expect(tanpaFoto.status()).toBe(400);
});

test("API menolak request tanpa login", async ({ request }) => {
  const res = await request.post("/api/absen", { multipart: { jenis: "masuk" } });
  expect(res.status()).toBe(401);
});

test("riwayat & pengajuan libur", async ({ page }) => {
  await login(page, AKUN.budi.username, AKUN.budi.password);
  await page.getByRole("link", { name: "Riwayat" }).click();
  await expect(page.getByRole("heading", { name: "Riwayat Absen" })).toBeVisible();
  await expect(page.getByText("Tepat waktu").or(page.getByText(/Telat \d+ mnt/)).first()).toBeVisible();

  await page.getByRole("link", { name: "Libur" }).click();
  await page.getByLabel("Alasan").fill("Acara keluarga");
  await page.getByRole("button", { name: "Kirim pengajuan" }).click();
  await expect(page.getByText("Pengajuan terkirim")).toBeVisible();
  await expect(page.getByText("Menunggu").first()).toBeVisible();
});

test("karyawan tidak bisa membuka panel admin", async ({ page }) => {
  await login(page, AKUN.sari.username, AKUN.sari.password);
  await expect(page.getByRole("heading", { name: /Halo, Sari/ })).toBeVisible();
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/$/);
});
