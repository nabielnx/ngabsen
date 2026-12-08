-- =====================================================================
-- Tahap 2: Row Level Security & hak akses
-- Prinsip:
--   * anon tidak punya akses apa pun.
--   * karyawan hanya melihat datanya sendiri.
--   * admin melihat semua.
--   * insert absensi HANYA lewat public.catat_absen (service_role, dipanggil server).
-- =====================================================================

-- Helper peran (security definer di schema non-exposed agar tidak rekursif dengan RLS profiles)
create function private.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and aktif
  )
$$;

grant usage on schema private to authenticated;
revoke all on function private.is_admin() from public;
grant execute on function private.is_admin() to authenticated;

-- ---------- Hak tabel dasar ----------
revoke all on public.shifts, public.store_settings, public.profiles, public.attendance,
              public.libur_toko, public.pengajuan_libur from anon, authenticated;

grant select on public.shifts, public.store_settings, public.profiles, public.attendance,
                public.libur_toko, public.pengajuan_libur to authenticated;
grant update on public.shifts, public.store_settings to authenticated;          -- dibatasi RLS: admin
grant insert, update, delete on public.libur_toko to authenticated;             -- dibatasi RLS: admin
grant insert, delete on public.pengajuan_libur to authenticated;                -- dibatasi RLS
grant update (status, catatan_admin, diputuskan_oleh, diputuskan_at)
  on public.pengajuan_libur to authenticated;                                   -- dibatasi RLS: admin
-- profiles & attendance: TIDAK ada insert/update/delete dari klien.
--   profiles dikelola server (secret key) setelah cek admin;
--   attendance lewat catat_absen / koreksi_absen.

alter table public.shifts          enable row level security;
alter table public.store_settings  enable row level security;
alter table public.profiles        enable row level security;
alter table public.attendance      enable row level security;
alter table public.libur_toko      enable row level security;
alter table public.pengajuan_libur enable row level security;

-- ---------- shifts & store_settings ----------
create policy "shifts: semua user login boleh baca" on public.shifts
  for select to authenticated using (true);
create policy "shifts: admin ubah" on public.shifts
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

create policy "store_settings: semua user login boleh baca" on public.store_settings
  for select to authenticated using (true);
create policy "store_settings: admin ubah" on public.store_settings
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

-- ---------- profiles ----------
create policy "profiles: baca milik sendiri atau admin" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()));

-- ---------- attendance ----------
create policy "attendance: baca milik sendiri atau admin" on public.attendance
  for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));

-- ---------- libur_toko ----------
create policy "libur_toko: semua user login boleh baca" on public.libur_toko
  for select to authenticated using (true);
create policy "libur_toko: admin tambah" on public.libur_toko
  for insert to authenticated with check ((select private.is_admin()));
create policy "libur_toko: admin ubah" on public.libur_toko
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "libur_toko: admin hapus" on public.libur_toko
  for delete to authenticated using ((select private.is_admin()));

-- ---------- pengajuan_libur ----------
create policy "pengajuan: baca milik sendiri atau admin" on public.pengajuan_libur
  for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));

-- karyawan mengajukan untuk dirinya sendiri (status harus 'menunggu');
-- admin boleh membuat pengajuan untuk siapa pun (mis. langsung disetujui)
create policy "pengajuan: tambah" on public.pengajuan_libur
  for insert to authenticated
  with check (
    (select private.is_admin())
    or (
      user_id = (select auth.uid())
      and status = 'menunggu'
      and diputuskan_oleh is null
      and diputuskan_at is null
      and catatan_admin is null
    )
  );

-- karyawan boleh membatalkan pengajuannya sendiri selama masih menunggu; admin boleh hapus
create policy "pengajuan: batalkan yang masih menunggu" on public.pengajuan_libur
  for delete to authenticated
  using ((user_id = (select auth.uid()) and status = 'menunggu') or (select private.is_admin()));

create policy "pengajuan: admin putuskan" on public.pengajuan_libur
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- ---------- Fungsi RPC ----------
-- Fungsi di schema public otomatis bisa dieksekusi PUBLIC; kunci ulang.
revoke all on function public.catat_absen(uuid, text, double precision, double precision, double precision, text, boolean)
  from public, anon, authenticated;
grant execute on function public.catat_absen(uuid, text, double precision, double precision, double precision, text, boolean)
  to service_role;

revoke all on function public.koreksi_absen(uuid, date, time, time, text) from public, anon;
grant execute on function public.koreksi_absen(uuid, date, time, time, text) to authenticated;  -- cek admin di dalam

revoke all on function public.hari_ini_jakarta() from public, anon;
grant execute on function public.hari_ini_jakarta() to authenticated, service_role;
revoke all on function public.jarak_meter(double precision, double precision, double precision, double precision) from public, anon;
grant execute on function public.jarak_meter(double precision, double precision, double precision, double precision) to authenticated, service_role;
revoke all on function public.hitung_status_masuk(timestamptz, date, time, integer) from public, anon;
grant execute on function public.hitung_status_masuk(timestamptz, date, time, integer) to authenticated, service_role;

revoke all on function private.cek_pengajuan_tumpang_tindih() from public;
revoke all on function private.set_updated_at() from public;
