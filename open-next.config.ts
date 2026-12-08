import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Tanpa incremental cache (R2): semua halaman aplikasi absensi dinamis per user.
export default defineCloudflareConfig({});
