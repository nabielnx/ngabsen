# Absen Aktivitas Tengah Hari (Istirahat, Mandi, Isoma) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Menambahkan absen aktivitas tengah hari wajib selfie (Istirahat Shift 1, Istirahat Shift 2, Mandi, Isoma) untuk HP karyawan dan Mode Absen tablet, lengkap dengan pengaturan admin, pantauan harian, riwayat, dan ekspor Excel.

**Architecture:** Menambah tabel `activity_types` (konfigurasi aktivitas) dan `attendance_activities` (log sesi mulai/kembali beserta path foto selfie) tanpa mengubah struktur inti `jam_masuk`/`jam_pulang` di `attendance`. Validasi urutan dan penghitungan durasi/telat kembali dilakukan atomik di RPC PostgreSQL `catat_aktivitas` memakai `now()` server.

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript, Supabase (PostgreSQL + RLS + Private Storage), Zod, ExcelJS, Vitest.

**Spec:** [2026-12-18-absen-aktivitas-design.md](file:///d:/Project/real/web_app/absensi-toko/docs/superpowers/specs/2026-12-18-absen-aktivitas-design.md)

## Global Constraints

- Semua absen mulai aktivitas dan kembali kerja **wajib selfie langsung dari kamera** (`image/jpeg`, disimpan di bucket privat `selfie`, tanpa upload file dari galeri).
- Karyawan memilih sendiri aktivitas di hari itu (termasuk memilih `Istirahat Shift 1` atau `Istirahat Shift 2`); tidak ada penugasan shift istirahat permanen per karyawan.
- Hanya boleh ada 1 aktivitas berjalan per karyawan per hari; karyawan harus sudah `Absen Masuk`, belum `Absen Pulang`, dan wajib `Kembali Kerja` sebelum memulai aktivitas lain atau `Absen Pulang`.
- Semua waktu dihitung dari `now()` database pada zona `Asia/Jakarta`.
- Bahasa UI Bahasa Indonesia, ringkas, tanpa em dash (`—`).

## Review Focus

- Karyawan mencoba mulai aktivitas sebelum `Absen Masuk` atau setelah `Absen Pulang` -> ditolak `409` dengan pesan jelas.
- Karyawan mencoba mulai aktivitas kedua atau `Absen Pulang` saat masih ada aktivitas belum selesai -> ditolak `409` (`MASIH_DALAM_AKTIVITAS`).
- Upload foto gagal atau RPC gagal setelah upload -> foto yang baru diunggah langsung dihapus dari storage (tidak ada file yatim).
- Kembali kerja melebihi `batas_menit` -> `telat_kembali_menit` dihitung tepat (`durasi_menit - batas_menit`) dan ditandai merah di Admin & Excel.
- Pembersihan foto lama (`scripts/hapus-foto-lama.ts`) juga menghapus `foto_mulai` dan `foto_selesai` pada `attendance_activities` yang lebih tua dari 30 hari.

---

### Task 1: Migrasi Database, RLS, RPC, dan Tipe Data

**Files:**
- Create: `supabase/migrations/20261218000010_aktivitas.sql`
- Modify: `src/lib/database.types.ts`
- Modify: `src/lib/pesan-error.ts`
- Test: `src/lib/pesan-error.test.ts` (or existing test file)

- [ ] **Step 1:** Buat migrasi `supabase/migrations/20261218000010_aktivitas.sql` berisi:
  - Tabel `public.activity_types` (`id`, `nama`, `jam_anjuran`, `batas_menit`, `urutan`, `aktif`, `created_at`, `updated_at`) + seed 4 aktivitas bawaan:
    1. `Istirahat Shift 1` (`12:00 - 13:00`, `60`, urutan `1`)
    2. `Istirahat Shift 2` (`13:00 - 14:00`, `60`, urutan `2`)
    3. `Mandi` (`15:00 - 15:20`, `20`, urutan `3`)
    4. `Isoma` (`17:40 - 18:05`, `25`, urutan `4`)
  - Tabel `public.attendance_activities` (`id`, `attendance_id` FK `attendance(id) on delete cascade`, `user_id` FK `profiles(id) on delete cascade`, `activity_type_id` FK `activity_types(id)`, `nama_aktivitas` text snapshot, `batas_menit` integer snapshot, `tanggal` date, `jam_mulai` timestamptz not null, `foto_mulai` text, `via_tablet_mulai` boolean default false, `jam_selesai` timestamptz, `foto_selesai` text, `via_tablet_selesai` boolean default false, `durasi_menit` integer, `telat_kembali_menit` integer not null default 0, `foto_dihapus_at` timestamptz, `created_at` timestamptz default now()).
  - Unique partial index `attendance_activities_aktif_unik` pada `(user_id, tanggal) where jam_selesai is null` untuk menjamin hanya 1 aktivitas berjalan per karyawan per hari.
  - RLS untuk `activity_types` (authenticated baca yang aktif, admin baca/ubah semua) dan `attendance_activities` (karyawan baca miliknya, admin baca semua; tulis hanya lewat RPC `security definer`).
  - Fungsi `public.catat_aktivitas(p_user_id uuid, p_aksi text, p_activity_type_id bigint default null, p_foto text default '', p_dry_run boolean default false) returns public.attendance_activities`.
  - Perbarui `public.catat_absen` agar saat `p_jenis = 'pulang'` menolak dengan `RAISE EXCEPTION 'MASIH_DALAM_AKTIVITAS'` bila masih ada `attendance_activities` dengan `jam_selesai is null` pada tanggal hari ini.
- [ ] **Step 2:** Update `src/lib/pesan-error.ts` menambahkan kode `MASIH_DALAM_AKTIVITAS`, `TIDAK_ADA_AKTIVITAS_AKTIF`, `AKTIVITAS_TIDAK_VALID`.
- [ ] **Step 3:** Update `src/lib/database.types.ts` untuk `activity_types`, `attendance_activities`, dan fungsi `catat_aktivitas`.
- [ ] **Step 4:** Tulis unit test pemetaan kode error baru dan jalankan `npm test`.

### Task 2: Backend Proses Aktivitas, API Routes, dan Retensi Foto

**Files:**
- Create: `src/lib/proses-aktivitas.ts`
- Create: `src/app/api/aktivitas/route.ts`
- Create: `src/app/api/kios/aktivitas/route.ts`
- Modify: `scripts/hapus-foto-lama.ts`

- [ ] **Step 1:** Buat `src/lib/proses-aktivitas.ts` (`prosesAktivitas(userId, form, { viaTablet })`) yang memvalidasi `aksi` (`mulai` | `selesai`), `activityTypeId` (wajib saat `mulai`), JPEG magic bytes, dry-run `catat_aktivitas`, upload ke `BUCKET_SELFIE` (`<userId>/<tanggal>_aktivitas_<aksi>_<uuid>.jpg`), commit `catat_aktivitas` (rollback hapus foto jika gagal), dan set `via_tablet_mulai` / `via_tablet_selesai`.
- [ ] **Step 2:** Buat `src/app/api/aktivitas/route.ts` (cek sesi karyawan aktif, bukan mode absen) dan `src/app/api/kios/aktivitas/route.ts` (cek `sedangModeAbsen()`, `userId` dari form).
- [ ] **Step 3:** Update `scripts/hapus-foto-lama.ts` agar juga membersihkan `foto_mulai` dan `foto_selesai` pada `attendance_activities` dengan `tanggal < batas`.

### Task 3: UI Absen Karyawan, Mode Absen Tablet, dan Riwayat

**Files:**
- Modify: `src/lib/data.ts`
- Modify: `src/app/(karyawan)/page.tsx`
- Modify: `src/app/(karyawan)/absen-panel.tsx`
- Modify: `src/app/(karyawan)/riwayat/page.tsx`
- Modify: `src/app/kios/page.tsx`
- Modify: `src/app/kios/actions.ts`
- Modify: `src/app/kios/kios-absen.tsx`

- [ ] **Step 1:** Tambah helper di `src/lib/data.ts` untuk mengambil `activity_types` aktif dan `attendance_activities` hari ini / per rentang tanggal.
- [ ] **Step 2:** Perbarui `src/app/(karyawan)/absen-panel.tsx` & `src/app/(karyawan)/page.tsx`:
  - Setelah `Absen Masuk` (dan sebelum `Absen Pulang`), tampilkan kartu aktivitas:
    - Jika tidak ada aktivitas berjalan: daftar tombol aktivitas (`Istirahat Shift 1`, `Istirahat Shift 2`, `Mandi`, `Isoma`) beserta jam anjuran / batas menit. Klik salah satu membuka `KameraSelfie` untuk foto mulai.
    - Jika ada aktivitas berjalan: tampilkan banner status (*Sedang <Nama> sejak HH:MM · batas X mnt*) dan tombol utama **Kembali Kerja** (membuka `KameraSelfie`), sementara tombol **Absen Pulang** dinonaktifkan dengan keterangan selesaikan aktivitas dulu.
  - Tampilkan ringkasan aktivitas yang sudah selesai hari ini di bawahnya.
- [ ] **Step 3:** Perbarui `src/app/kios/page.tsx`, `src/app/kios/actions.ts`, dan `src/app/kios/kios-absen.tsx` dengan alur aktivitas wajib selfie yang sama lewat `/api/kios/aktivitas`.
- [ ] **Step 4:** Perbarui `src/app/(karyawan)/riwayat/page.tsx` agar menampilkan daftar aktivitas di tiap tanggal.

### Task 4: Panel Admin (Hari Ini, Pengaturan Aktivitas, Rekap & Ekspor Excel)

**Files:**
- Modify: `src/app/admin/page.tsx`
- Modify: `src/app/admin/pengaturan/page.tsx`
- Modify: `src/app/admin/pengaturan/actions.ts`
- Modify: `src/app/admin/pengaturan/form-pengaturan.tsx`
- Modify: `src/lib/rekap.ts`
- Modify: `src/lib/rekap-ekspor.ts`
- Modify: `src/lib/excel.ts`
- Modify: `src/app/admin/rekap/[id]/rekap-detail-list.tsx`

- [ ] **Step 1:** Di `src/app/admin/page.tsx` (Hari ini), tampilkan badge status aktivitas per karyawan (mis. *Sedang Mandi · 15:02*, *Istirahat Shift 1 · 12:03–12:55*, badge merah *Telat kembali +5 mnt*) beserta thumbnail foto selfie aktivitas yang bisa diklik untuk diperbesar.
- [ ] **Step 2:** Di `src/app/admin/pengaturan/` tambahkan seksi **Aktivitas Tengah Hari** agar admin bisa mengubah nama, jam anjuran, batas menit, dan status aktif, atau menambah aktivitas baru.
- [ ] **Step 3:** Perbarui `src/lib/rekap.ts`, `src/lib/rekap-ekspor.ts`, `src/lib/excel.ts`, dan `src/app/admin/rekap/[id]/rekap-detail-list.tsx` agar detail harian & ekspor Excel mencatat aktivitas tengah hari dan total telat kembali.

### Task 5: Verifikasi Menyeluruh

- [ ] **Step 1:** Jalankan `npx next typegen` dan `npx tsc --noEmit`.
- [ ] **Step 2:** Jalankan `npm test` dan `npm run lint`.
- [ ] **Step 3:** Jalankan `npm run build` untuk memastikan produksi Next.js kompilasi bersih tanpa error.
