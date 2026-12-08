import { defineConfig, devices } from "@playwright/test";

/**
 * Tes end-to-end memakai Supabase lokal (`npm run db:start`) dan data uji.
 * Kamera memakai fake media stream Chromium.
 */
export default defineConfig({
  testDir: "e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  globalSetup: "./e2e/global-setup.ts",
  globalTeardown: "./e2e/global-teardown.ts",
  timeout: 60_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: process.env.E2E_URL ?? "http://localhost:3000",
    locale: "id-ID",
    timezoneId: "Asia/Jakarta",
    permissions: ["camera"],
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
    ...devices["Pixel 7"],
    launchOptions: {
      args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
    },
  },
  webServer: {
    command: "npm run dev",
    url: (process.env.E2E_URL ?? "http://localhost:3000") + "/login",
    reuseExistingServer: true,
    timeout: 180_000,
  },
});
