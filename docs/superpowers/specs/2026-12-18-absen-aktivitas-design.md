# Desain Fitur Absen Aktivitas Tengah Hari (Istirahat, Mandi, Isoma)

**Tanggal:** 2026-12-18  
**Status:** Menunggu persetujuan

## 1. Tujuan & Latar Belakang

Selain absen **Masuk** (07.00 WIB) dan **Pulang**, owner toko perlu memantau aktivitas karyawan di tengah jam kerja:
- **Istirahat Shift 1** (anjuran 12.00–13.00, batas 60 menit)
- **Istirahat Shift 2** (anjuran 13.00–14.00, batas 60 menit)
- **Mandi** (anjuran 15.00–15.20, batas 20 menit)
- **Isoma** (anjuran 5 menit sebelum magrib, sekitar 17.40–18.05, batas 25 menit)

Karyawan **tidak** di-plot permanen ke Shift 1 atau Shift 2. Karyawan memilih sendiri saat hari itu, sehingga owner langsung tahu siapa yang mengambil istirahat di Shift 1 vs Shift 2, siapa yang sedang keluar, dan apakah ada yang kembali melewati batas durasi.

## 2. Batasan & Aturan Utama

1. **Wajib selfie langsung:** Setiap mulai aktivitas dan kembali kerja wajib ambil foto selfie langsung dari kamera (HP karyawan maupun Mode Absen tablet), tanpa upload galeri.
2. **Urutan absen:**
   - Aktivitas hanya bisa dimulai jika karyawan sudah **Absen Masuk** hari itu dan belum **Absen Pulang**.
   - Hanya boleh ada **1 aktivitas berjalan** pada satu waktu; karyawan harus **Kembali Kerja** (selfie) sebelum memulai aktivitas lain atau **Absen Pulang**.
3. **Penanda lewat durasi:** Jika durasi aktual melebihi batas menit yang ditentukan, sistem menghitung selisihnya (`telat_kembali_menit`) dan menandainya merah di Panel Admin dan Ekspor Excel.
4. **Retensi foto:** Foto selfie aktivitas disimpan di bucket privat `selfie` dan ikut terhapus otomatis oleh kebijakan retensi 30 hari.

## 3. Pendekatan yang Dipilih

Dipilih **Pendekatan A: Tabel Log Aktivitas Terpisah + Pengaturan Jenis Aktivitas** (dibanding menambah kolom kaku di tabel `attendance`):
- `attendance` tetap menyimpan `jam_masuk` dan `jam_pulang` utama agar logika rekap hadir, telat masuk, alpa, dan pulang cepat tetap utuh.
- Tabel `activity_types` menyimpan daftar jenis aktivitas (bawaan: Istirahat Shift 1, Istirahat Shift 2, Mandi, Isoma) yang bisa ditambah, diubah, atau dinonaktifkan dari Pengaturan Admin.
- Tabel `attendance_activities` menyimpan tiap sesi keluar-masuk (`jam_mulai`, `foto_mulai`, `via_tablet_mulai`, `jam_selesai`, `foto_selesai`, `via_tablet_selesai`, snapshot `batas_menit`, dan `telat_kembali_menit`).

## 4. Perubahan Tampilan & Alur

- **Layar Absen (HP & Mode Absen Tablet):**
  - Setelah Absen Masuk, tampil tombol pilihan aktivitas aktif di bawah kartu status masuk.
  - Saat sedang dalam aktivitas (mis. *Sedang Mandi sejak 15:02 · batas 20 mnt*), tombol aktivitas lain disembunyikan dan diganti tombol utama **Kembali Kerja (Selfie)**.
- **Riwayat Karyawan:** Menampilkan rincian aktivitas per tanggal (nama aktivitas, jam mulai–selesai, dan tanda jika lewat batas).
- **Panel Admin (Hari ini):** Menampilkan status terkini karyawan (mis. *Istirahat Shift 1 · 12:03–12:55* atau *Sedang Mandi · 15:02*), foto selfie mulai/selesai, serta badge merah jika telat kembali.
- **Panel Admin (Pengaturan):** Tambah pengaturan daftar aktivitas (nama, jam anjuran, batas durasi menit, aktif/nonaktif).
- **Ekspor Excel (.xlsx):** Sheet `Ringkasan` menambah kolom total telat kembali (menit), dan sheet `Detail harian` menampilkan ringkasan aktivitas harian karyawan.
