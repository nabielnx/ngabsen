-- Foto profil / logo toko (ditampilkan di halaman login, diatur admin di Pengaturan).
alter table public.store_settings
  add column foto_toko text;
