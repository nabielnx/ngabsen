# Absensi Toko

Aplikasi absensi karyawan toko berbentuk PWA, dipakai sebagai dasar hitung gaji.

- Karyawan absen masuk dan pulang dengan **selfie kamera langsung** (tanpa upload galeri, tanpa validasi GPS).
- Owner punya **panel admin** di tablet sekaligus **Mode Absen** (dikunci PIN 6 angka) untuk karyawan yang tidak absen lewat HP sendiri.
- **Jam absen divalidasi di server** (zona **Asia/Jakarta**); kehadiran di toko diverifikasi owner langsung dari latar belakang foto selfie.
- Libur fleksibel (libur toko & pengajuan libur karyawan), rekap harian/bulanan, koreksi manual, dan ekspor Excel.

**Stack:** Next.js 16 (App Router), Supabase (Postgres, Auth, Storage, RLS), Tailwind + shadcn/ui, Cloudflare Workers via OpenNext, GitHub Actions (CI, backup, retensi foto, deploy). Semua layanan memakai paket gratis yang boleh untuk komersial.

---

## Daftar isi
1. [Cara kerja & keamanan](#cara-kerja--keamanan)
2. [Setup lokal](#setup-lokal)
3. [Variabel lingkungan](#variabel-lingkungan)
4. [Tes](#tes)
5. [Tes di HP sungguhan (tunnel HTTPS)](#tes-di-hp-sungguhan-tunnel-https)
6. [Deploy ke produksi](#deploy-ke-produksi)
7. [Backup & restore](#backup--restore)
8. [Retensi foto](#retensi-foto)
9. [Operasional sehari-hari](#operasional-sehari-hari)
10. [Struktur folder](#struktur-folder)

---

## Cara kerja & keamanan

| Aturan | Di mana ditegakkan |
|---|---|
| Jam absen = `now()` **database**, bukan jam HP | `public.catat_absen` (SQL) |
| Tanggal kerja = `now() at time zone 'Asia/Jakarta'` | `public.catat_absen`, `public.hari_ini_jakarta` |
| Selfie wajib diambil langsung dari kamera (`getUserMedia`), bukan upload file galeri | `src/components/kamera-selfie.tsx`, `src/lib/proses-absen.ts` |
| Satu kali masuk dan satu kali pulang per hari, pulang hanya setelah masuk | `UNIQUE(user_id, tanggal)` + logika `catat_absen` |
| Tepat waktu/telat: telat bila jam masuk (dibulatkan ke menit) > jadwal + toleransi | `public.hitung_status_masuk` |
| Mode Absen di tablet admin terkunci sampai level database (cabut hak admin + PIN bcrypt, salah 5× terkunci 5 menit) | `public.mode_absen`, `private.is_admin()`, `cek_pin_admin` |
| Karyawan tidak bisa menulis absensi langsung | RLS: tidak ada izin insert/update `attendance`; `catat_absen` hanya bisa dipanggil `service_role` |
| Karyawan hanya melihat datanya sendiri, admin melihat semua | RLS di semua tabel + bucket `selfie` |
| Selfie disimpan di bucket **privat** dan dimuat lewat `/api/foto` (RLS) | `supabase/migrations/*_storage.sql`, `src/app/api/foto` |
| Registrasi publik dimatikan, akun dibuat admin | `supabase/config.jsonc` (`enable_signup: false`) |
| Akun nonaktif di-*ban* di Supabase Auth, dan absennya ditolak walau sesi lama masih hidup | `src/lib/kelola-akun.ts`, `catat_absen` |

**Alur absen** (`src/app/api/absen/route.ts` & `src/app/api/kios/absen/route.ts`):
1. Verifikasi sesi (karyawan aktif untuk HP, atau admin dalam Mode Absen untuk tablet).
2. Validasi urutan masuk/pulang (dry-run) **sebelum** foto di-upload.
3. Upload foto JPEG (±100 KB, dikompres di browser).
4. Panggil `catat_absen`. Fungsi ini memvalidasi ulang secara atomik dan memakai jam server.

**Status harian di rekap** (`src/lib/rekap.ts`): tepat waktu / telat / **alpa** (hari tanpa absen dan tanpa libur) / libur toko / libur (pengajuan disetujui). Jadwal masuk/pulang ikut disimpan di setiap baris absensi saat absen, jadi mengubah jam kerja tidak mengubah rekap lama.

---

## Setup lokal

Prasyarat: **Node.js 20+** dan **Docker Desktop** (untuk Supabase lokal).

```bash
npm install
npm run db:start          # Supabase lokal di Docker (pertama kali lama: download image)
npx supabase status       # tampilkan URL & key lokal
cp .env.example .env.local
# isi .env.local dari output `supabase status`:
#   API URL           -> NEXT_PUBLIC_SUPABASE_URL
#   Publishable key   -> NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
#   Secret key        -> SUPABASE_SECRET_KEY
npm run admin:buat -- --username admin --nama "Admin Toko" --password "gantiPassword123"
npm run dev               # http://localhost:3000
```

Login sebagai admin, lalu:
1. Buka **Pengaturan** untuk menyesuaikan nama toko & jam kerja (default 07:15–19:20, toleransi 5 menit).
2. Buka **Karyawan** dan tambahkan karyawan.
3. (Opsional) Buka **Mode Absen** di tablet toko dan buat PIN 6 angka agar karyawan bisa absen langsung di tablet.

Supabase Studio lokal: http://127.0.0.1:54323

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Server development |
| `npm run db:start` / `db:stop` | Nyalakan / matikan Supabase lokal |
| `npm run db:reset` | Hapus DB lokal, jalankan ulang semua migrasi |
| `npm run db:types` | Generate ulang tipe TypeScript dari skema |
| `npm run admin:buat -- ...` | Buat akun admin (atau `--role karyawan`) |
| `npm run foto:hapus-lama -- --dry-run` | Simulasi retensi foto |
| `npm run preview` | Build OpenNext dan jalankan di runtime Cloudflare Workers lokal (perlu `.dev.vars`, lihat `.dev.vars.example`) |
| `node scripts/buat-ikon.mjs` | Generate ulang ikon PWA (edit SVG di skrip untuk logo toko) |

---

## Variabel lingkungan

| Nama | Dipakai di | Keterangan |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | klien + server (di-inline saat build) | URL proyek Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | klien + server (di-inline saat build) | Publishable key (`sb_publishable_...`) |
| `SUPABASE_SECRET_KEY` | **server saja** | Secret key (`sb_secret_...`). Melewati RLS. **Jangan** beri prefix `NEXT_PUBLIC_`. |
| `AUTH_EMAIL_DOMAIN` | server (opsional) | Domain email sintetis untuk login (default `absensi.local`). **Jangan diubah** setelah ada akun. |
| `NEXT_PUBLIC_NAMA_APP` | build (opsional) | Nama aplikasi di ikon PWA (default "Absensi Toko") |

`.env.local` dan `.dev.vars` **tidak boleh di-commit** (sudah di `.gitignore`).

Karyawan tidak punya email. Login memakai **username atau no. HP**, yang di belakang layar dipetakan ke email sintetis `<username>@absensi.local` di Supabase Auth.

---

## Tes

```bash
npm run lint && npx tsc --noEmit   # kualitas kode
npm test                           # unit test (rekap, zona waktu, normalisasi no. HP)
npm run db:test                    # 46 tes database pgTAP: RLS, jam server, aturan absen, mode absen
npm run e2e                        # tes end-to-end Playwright (kamera palsu)
```

Catatan e2e:
- `npm run e2e` memakai Supabase **lokal** dan membuat akun uji `e2e-*`. Skrip menolak jalan bila URL Supabase bukan lokal.
- Secara default e2e memakai `npm run dev` di port 3000. Untuk menguji build produksi atau runtime Workers:
  - `E2E_URL=http://localhost:8787 E2E_PROD=1 npm run e2e` setelah `npm run preview`.

---

## Tes di HP sungguhan (tunnel HTTPS)

Kamera di browser **wajib HTTPS**. Cara termudah tanpa akun adalah Cloudflare Quick Tunnel:

1. Pasang `cloudflared`:
   ```bash
   winget install --id Cloudflare.cloudflared
   ```
2. Jalankan aplikasi dan tunnel di dua terminal:
   ```bash
   npm run dev
   cloudflared tunnel --url http://localhost:3000
   ```
3. Buka URL `https://xxxx.trycloudflare.com` yang muncul di HP/tablet, lalu izinkan **Kamera**.

Alternatif dengan ngrok (perlu akun gratis): `ngrok http 3000`.

- Domain `*.trycloudflare.com` dan `*.ngrok-free.app` sudah diizinkan di `next.config.ts`, khusus mode dev.
- Supabase lokal **tidak** perlu ikut di-tunnel. Semua akses database lewat server Next.js, termasuk foto lewat `/api/foto`.
- Untuk tes "install PWA" yang sebenarnya, pakai build produksi (`npm run build && npm start`, lalu tunnel ke port 3000), karena service worker hanya aktif di produksi.

---

## Deploy ke produksi

> Langkah ini membuat akun dan memakai kredensial, jadi dikerjakan **pemilik proyek**. Jangan commit secret.

### 1. Supabase (database, auth, storage)
1. Buat proyek di https://supabase.com: Free plan, region **Southeast Asia (Singapore)**. Simpan *database password*.
2. Hubungkan proyek dan terapkan migrasi:
   ```bash
   npx supabase login
   npx supabase link --project-ref <REF>
   npx supabase db push          # menerapkan supabase/migrations/* (tabel, RLS, bucket selfie)
   ```
3. Di Dashboard:
   - **Authentication → Sign In / Providers**: matikan *Allow new users to sign up*. Pastikan *Confirm email* juga mati.
   - **Authentication → Sign In / Providers → Email**: minimal password 8.
   - **Project Settings → API Keys**: salin *Publishable key* dan *Secret key*.
4. Buat admin pertama. Jalankan dari laptop dengan env yang menunjuk ke proyek remote (sekali saja):
   ```bash
   NEXT_PUBLIC_SUPABASE_URL=https://<REF>.supabase.co SUPABASE_SECRET_KEY=sb_secret_... \
     npx tsx scripts/buat-admin.ts --username pemilik --nama "Nama Pemilik" --password "PasswordKuat123"
   ```

### 2. Cloudflare Workers (hosting)
1. Buat akun gratis di https://dash.cloudflare.com dan catat **Account ID**.
2. Buat API token: *My Profile → API Tokens → Create Token → template "Edit Cloudflare Workers"*.
3. Simpan secret server di Worker (sekali saja):
   ```bash
   npx wrangler login
   npx wrangler secret put SUPABASE_SECRET_KEY
   ```
4. Deploy lewat GitHub Actions (disarankan, karena OpenNext tidak menjamin dukungan Windows):
   - Isi secrets repo (lihat tabel di bawah).
   - Buka **Actions → Deploy → Run workflow**.
   - Untuk deploy otomatis setiap push ke `main`, tambahkan `push: branches: [main]` di `.github/workflows/deploy.yml`.
5. Aplikasi tersedia di `https://absensi-toko.<subdomain>.workers.dev`. Bisa juga dipasang custom domain di Cloudflare.
6. Di Supabase **Authentication → URL Configuration**, isi *Site URL* dengan URL produksi.

### 3. GitHub repository secrets

*Settings → Secrets and variables → Actions*:

| Secret | Untuk |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | deploy, retensi foto |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | deploy |
| `SUPABASE_SECRET_KEY` | retensi foto |
| `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` | deploy |
| `SUPABASE_DB_URL` | backup. Isi dengan connection string **Session pooler** dari tombol *Connect* di Supabase (IPv4). Direct connection di paket gratis hanya IPv6 dan tidak bisa dipakai dari GitHub Actions. |
| `BACKUP_PASSPHRASE` | backup. Kata sandi enkripsi file backup. **Simpan juga di tempat aman**, karena tanpa ini backup tidak bisa dibuka. |

Optional repository variable: `NEXT_PUBLIC_NAMA_APP`.

> Gunakan **repository privat**. Isi backup memuat data karyawan dan hash password.

---

## Backup & restore

**Otomatis:** `.github/workflows/backup.yml` berjalan setiap hari pukul 01:00 WIB. Langkahnya:
1. `supabase db dump` (memakai `pg_dump`): `roles.sql`, `schema.sql`, `data.sql`.
2. **Uji restore** ke Postgres sementara di runner. Kalau gagal, workflow merah dan kamu dapat email dari GitHub.
3. Enkripsi AES-256 (`gpg`), lalu simpan sebagai artifact selama **30 hari**.

Backup juga bisa dijalankan manual dari **Actions → Backup database → Run workflow**.

**Restore:**
1. Unduh artifact `backup-YYYY-MM-DD` dari halaman run di GitHub Actions, lalu buka:
   ```bash
   gpg --decrypt backup-2026-12-06.tar.gz.gpg > backup.tar.gz   # minta BACKUP_PASSPHRASE
   mkdir backup && tar -xzf backup.tar.gz -C backup && cd backup
   ```
2. Siapkan proyek Supabase **baru/kosong**, lalu ambil connection string-nya (*Connect → Session pooler*).
3. Restore. Perlu `psql`; PostgreSQL 16 di laptop sudah cukup:
   ```bash
   psql --single-transaction --variable ON_ERROR_STOP=1 \
     --file roles.sql --file schema.sql \
     --command 'SET session_replication_role = replica' \
     --file data.sql --dbname "<CONNECTION_STRING>"
   ```
   Kalau muncul error kepemilikan `supabase_admin`, beri komentar pada baris `ALTER ... OWNER TO "supabase_admin"` di `schema.sql`. Lihat https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore
4. Arahkan env aplikasi (secrets GitHub dan `wrangler secret`) ke proyek baru, lalu deploy ulang.

Catatan:
- **Foto selfie tidak ikut backup.** Foto adalah bukti sementara dan otomatis dihapus setelah 30 hari. Data jam absen untuk gaji ada di database.
- Prosedur di atas sudah diuji: dump dari Supabase lokal di-restore ke Supabase kosong, dan jumlah baris semua tabel (termasuk `auth.users`) cocok.

---

## Retensi foto

`.github/workflows/retensi-foto.yml` berjalan setiap hari pukul 02:30 WIB dan menjalankan `scripts/hapus-foto-lama.ts`:
- Menghapus selfie yang **lebih dari 30 hari (1 bulan)** lewat Storage API. Kolom foto dikosongkan dan `foto_dihapus_at` diisi, sedangkan **data jam tetap tersimpan**.
- Ikut menyapu foto "yatim" (upload yang gagal dicatat) berdasarkan tanggal di nama file.
- Bisa disimulasikan: **Run workflow → dry run**, atau `npm run foto:hapus-lama -- --dry-run`.

Perkiraan pemakaian storage: 10 karyawan × 2 foto × ±100 KB × 30 hari ≈ **±60 MB**, jauh di bawah batas gratis 1 GB.

---

## Operasional sehari-hari

- **Rekap gaji:** Admin → Rekap → pilih bulan → **Ekspor Excel**. Isinya sheet *Ringkasan* per karyawan dan *Detail harian*.
- **Lupa absen / HP rusak:** Admin → Hari ini (atau detail rekap) → **Koreksi / Isi manual**. Wajib diisi alasannya, dan status dihitung ulang otomatis.
- **Libur:**
  - Karyawan mengajukan dari menu Libur, admin menyetujui di Admin → Libur.
  - *Libur toko* berlaku untuk semua karyawan.
  - *Catat libur karyawan* dipakai untuk libur yang disampaikan langsung.
- **Karyawan keluar:** Nonaktifkan, jangan dihapus. Datanya tetap ada untuk rekap, dan tidak dihitung alpa sejak tanggal nonaktif.
- **Karyawan baru:** Atur "Mulai bekerja" supaya hari sebelumnya tidak dihitung alpa.
- **Admin** tidak ikut dihitung di rekap. Orang yang harus absen (termasuk kepala toko) dibuat dengan peran *karyawan*.

---

## Struktur folder

```
src/
  app/
    (auth)/login/          login (username / no. HP) + logout
    (karyawan)/            halaman absen, riwayat, libur, akun
    admin/                 hari ini, rekap (+detail), libur, karyawan, mode-absen, pengaturan
    kios/                  layar Mode Absen di tablet admin (terkunci PIN)
    api/absen/             endpoint absen HP karyawan (validasi + upload + catat)
    api/kios/absen/        endpoint absen tablet toko (Mode Absen)
    api/foto/              proxy foto privat (RLS)
    api/admin/rekap/       data rekap untuk ekspor Excel
    manifest.ts            manifest PWA
  components/              UI bersama (kamera selfie, jam server, foto absen, badge, nav)
  lib/
    supabase/              client browser / server / admin (secret) / proxy
    rekap.ts               logika status harian & ringkasan (murni, diuji)
    data.ts                pengambilan data rekap
    waktu.ts               helper zona Asia/Jakarta
    image.ts               kompres selfie di browser
  proxy.ts                 penyegaran sesi + proteksi rute
supabase/
  migrations/              skema, RLS, bucket storage (SQL)
  tests/database/          tes pgTAP
scripts/                   buat-admin, hapus-foto-lama, buat-ikon
e2e/                       tes Playwright
.github/workflows/         ci, backup, retensi-foto, deploy
```
