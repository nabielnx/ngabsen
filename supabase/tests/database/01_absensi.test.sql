-- Jalankan: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(46);

-- Data uji independen dari data yang sudah ada; semua di-rollback di akhir.
update public.shifts set jam_masuk = '07:15', jam_pulang = '19:20', toleransi_menit = 5
  where id = (select default_shift_id from public.store_settings);
create temp table uji_ids (id uuid) on commit drop;
insert into uji_ids values
  ('00000000-0000-0000-0000-00000000000a'), ('00000000-0000-0000-0000-00000000000b'),
  ('00000000-0000-0000-0000-00000000000c'), ('00000000-0000-0000-0000-00000000000d');
grant select on uji_ids to authenticated, anon;
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'uji-admin@test.local'),
  ('00000000-0000-0000-0000-00000000000b', 'uji-budi@test.local'),
  ('00000000-0000-0000-0000-00000000000c', 'uji-sari@test.local'),
  ('00000000-0000-0000-0000-00000000000d', 'uji-nonaktif@test.local');

insert into public.profiles (id, nama, username, role, aktif) values
  ('00000000-0000-0000-0000-00000000000a', 'Admin', 'uji-admin', 'admin', true),
  ('00000000-0000-0000-0000-00000000000b', 'Budi', 'uji-budi', 'karyawan', true),
  ('00000000-0000-0000-0000-00000000000c', 'Sari', 'uji-sari', 'karyawan', true),
  ('00000000-0000-0000-0000-00000000000d', 'Nonaktif', 'uji-nonaktif', 'karyawan', false);

-- Status masuk (jadwal 07:15, toleransi 5) [1-5]
select is((public.hitung_status_masuk('2026-12-07 07:20:59+07', '2026-12-07', '07:15', 5)).status,
  'tepat_waktu'::public.status_absen, '07:20:59 dengan toleransi 5 = tepat waktu (dibulatkan menit)');
select is((public.hitung_status_masuk('2026-12-07 07:21:00+07', '2026-12-07', '07:15', 5)).status,
  'telat'::public.status_absen, '07:21 = telat');
select is((public.hitung_status_masuk('2026-12-07 07:21:00+07', '2026-12-07', '07:15', 5)).telat_menit,
  6, 'telat dihitung dari jadwal masuk: 6 menit');
select is((public.hitung_status_masuk('2026-12-07 06:30:00+07', '2026-12-07', '07:15', 0)).status,
  'tepat_waktu'::public.status_absen, 'datang lebih awal = tepat waktu');
select is((public.hitung_status_masuk('2026-12-07 00:30:00+00', '2026-12-07', '07:15', 5)).status,
  'telat'::public.status_absen, '00:30 UTC = 07:30 WIB -> telat (zona waktu benar)');

-- catat_absen [6-20]
select throws_ok(
  $$ select public.catat_absen('00000000-0000-0000-0000-00000000000b', 'pulang', 'x.jpg') $$,
  'BELUM_ABSEN_MASUK', 'pulang sebelum masuk ditolak');
select throws_ok(
  $$ select public.catat_absen('00000000-0000-0000-0000-00000000000d', 'masuk', 'x.jpg') $$,
  'AKUN_NONAKTIF', 'akun nonaktif ditolak');
select throws_ok(
  $$ select public.catat_absen('00000000-0000-0000-0000-00000000000a', 'masuk', 'x.jpg') $$,
  'BUKAN_KARYAWAN', 'admin tidak bisa dicatat lewat catat_absen');
select throws_ok(
  $$ select public.catat_absen('00000000-0000-0000-0000-00000000000b', 'masuk', null) $$,
  'FOTO_WAJIB', 'foto wajib');
select throws_ok(
  $$ select public.catat_absen('00000000-0000-0000-0000-00000000000b', 'istirahat', 'x.jpg') $$,
  'JENIS_TIDAK_VALID', 'jenis tidak valid');
select is(
  public.catat_absen('00000000-0000-0000-0000-00000000000b', 'masuk', null, true),
  null, 'dry run masuk lolos tanpa menulis');
select is((select count(*) from public.attendance where user_id in (select id from uji_ids))::int, 0, 'dry run tidak menulis data');

select lives_ok(
  $$ select public.catat_absen('00000000-0000-0000-0000-00000000000b', 'masuk', 'b/1.jpg') $$,
  'absen masuk berhasil');
select is((select tanggal from public.attendance where user_id = '00000000-0000-0000-0000-00000000000b'),
  public.hari_ini_jakarta(), 'tanggal absen = hari ini Asia/Jakarta');
select is((select jam_masuk from public.attendance where user_id = '00000000-0000-0000-0000-00000000000b'),
  now(), 'jam masuk = waktu server (now())');
select is((select jadwal_masuk from public.attendance where user_id = '00000000-0000-0000-0000-00000000000b'),
  '07:15'::time, 'jadwal di-snapshot');
select throws_ok(
  $$ select public.catat_absen('00000000-0000-0000-0000-00000000000b', 'masuk', 'b/2.jpg') $$,
  'SUDAH_ABSEN_MASUK', 'masuk dua kali ditolak');
select lives_ok(
  $$ select public.catat_absen('00000000-0000-0000-0000-00000000000b', 'pulang', 'b/3.jpg') $$,
  'absen pulang berhasil');
select throws_ok(
  $$ select public.catat_absen('00000000-0000-0000-0000-00000000000b', 'pulang', 'b/4.jpg') $$,
  'SUDAH_ABSEN_PULANG', 'pulang dua kali ditolak');

-- Sari punya absen kemarin (untuk uji RLS)
insert into public.attendance (user_id, tanggal, jadwal_masuk, jadwal_pulang, toleransi_menit, jam_masuk, status)
values ('00000000-0000-0000-0000-00000000000c', public.hari_ini_jakarta() - 1, '07:15', '19:20', 5, now() - interval '1 day', 'tepat_waktu');

-- RLS sebagai karyawan Budi [21-33]
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}';

select is((select count(*) from public.attendance)::int, 1, 'karyawan hanya melihat absensinya sendiri');
select is((select count(*) from public.profiles)::int, 1, 'karyawan hanya melihat profilnya sendiri');
select throws_ok(
  $$ insert into public.attendance (user_id, tanggal, jadwal_masuk, jadwal_pulang, toleransi_menit)
     values ('00000000-0000-0000-0000-00000000000b', '2020-01-01', '07:15', '19:20', 5) $$,
  '42501', null, 'karyawan tidak bisa insert absensi langsung');
select throws_ok(
  $$ update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-00000000000b' $$,
  '42501', null, 'karyawan tidak bisa menaikkan perannya');
select throws_ok(
  $$ select public.catat_absen('00000000-0000-0000-0000-00000000000b', 'masuk', 'x.jpg') $$,
  '42501', null, 'karyawan tidak bisa memanggil catat_absen langsung');
select throws_ok(
  $$ select public.koreksi_absen(p_user_id => '00000000-0000-0000-0000-00000000000b', p_tanggal => public.hari_ini_jakarta(), p_jam_masuk => '07:00', p_jam_pulang => '19:30', p_catatan => 'curang') $$,
  'BUKAN_ADMIN', 'karyawan tidak bisa koreksi absen');

select lives_ok(
  $$ insert into public.pengajuan_libur (user_id, tanggal_mulai, tanggal_selesai, alasan)
     values ('00000000-0000-0000-0000-00000000000b', public.hari_ini_jakarta() + 7, public.hari_ini_jakarta() + 8, 'Acara keluarga') $$,
  'karyawan bisa mengajukan libur');
select throws_ok(
  $$ insert into public.pengajuan_libur (user_id, tanggal_mulai, tanggal_selesai, alasan)
     values ('00000000-0000-0000-0000-00000000000b', public.hari_ini_jakarta() + 8, public.hari_ini_jakarta() + 9, 'Lagi') $$,
  'PENGAJUAN_TUMPANG_TINDIH', 'pengajuan tumpang tindih ditolak');
select throws_ok(
  $$ insert into public.pengajuan_libur (user_id, tanggal_mulai, tanggal_selesai, alasan, status)
     values ('00000000-0000-0000-0000-00000000000b', public.hari_ini_jakarta() + 11, public.hari_ini_jakarta() + 11, 'Auto setuju', 'disetujui') $$,
  '42501', null, 'karyawan tidak bisa menyetujui pengajuannya sendiri');
select throws_ok(
  $$ insert into public.pengajuan_libur (user_id, tanggal_mulai, tanggal_selesai, alasan)
     values ('00000000-0000-0000-0000-00000000000c', public.hari_ini_jakarta() + 11, public.hari_ini_jakarta() + 11, 'Atas nama orang') $$,
  '42501', null, 'karyawan tidak bisa mengajukan atas nama orang lain');
select throws_ok(
  $$ insert into public.libur_toko (tanggal, keterangan) values (public.hari_ini_jakarta() + 14, 'Libur sendiri') $$,
  '42501', null, 'karyawan tidak bisa menambah libur toko');
select throws_ok(
  $$ insert into public.pengajuan_libur (user_id, tanggal_mulai, tanggal_selesai, alasan)
     values ('00000000-0000-0000-0000-00000000000b', public.hari_ini_jakarta() - 8, public.hari_ini_jakarta() - 8, 'Lama') $$,
  '42501', null, 'karyawan tidak bisa mengajukan libur lebih dari 7 hari ke belakang');
update public.pengajuan_libur set status = 'disetujui';
select is((select status from public.pengajuan_libur limit 1), 'menunggu'::public.status_pengajuan,
  'update status oleh karyawan tidak berpengaruh');

-- RLS sebagai admin [34-38]
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
select is((select count(*) from public.attendance where user_id in (select id from uji_ids))::int, 2, 'admin melihat semua absensi (pengguna uji)');
select lives_ok(
  $$ select public.koreksi_absen(p_user_id => '00000000-0000-0000-0000-00000000000c', p_tanggal => public.hari_ini_jakarta() - 2, p_jam_masuk => '07:40', p_jam_pulang => '19:30', p_catatan => 'Lupa absen, dikonfirmasi pemilik') $$,
  'admin bisa koreksi / tambah absen');
select is((select status from public.attendance where user_id = '00000000-0000-0000-0000-00000000000c' and tanggal = public.hari_ini_jakarta() - 2),
  'telat'::public.status_absen, 'koreksi menghitung ulang status (07:40 = telat)');
select lives_ok(
  $$ select public.koreksi_absen(p_user_id => '00000000-0000-0000-0000-00000000000c', p_tanggal => public.hari_ini_jakarta() - 3,
       p_jam_masuk => '07:10', p_catatan => 'Lupa absen') $$,
  'koreksi tanpa jam pulang (opsional)');
select is((select jam_pulang from public.attendance where user_id = '00000000-0000-0000-0000-00000000000c' and tanggal = public.hari_ini_jakarta() - 3),
  null, 'jam pulang kosong bila tidak diisi');

-- Mode absen (tablet admin) & PIN [39-45]
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated","session_id":"11111111-1111-1111-1111-111111111111"}';
select ok((select private.is_admin()), 'sesi admin biasa = admin');
reset role;
insert into public.mode_absen (session_id, user_id)
  values ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-00000000000a');
set local role authenticated;
select ok(not (select private.is_admin()), 'sesi yang dikunci mode absen kehilangan hak admin');
select is((select count(*) from public.attendance where user_id = '00000000-0000-0000-0000-00000000000c')::int, 0,
  'sesi terkunci tidak bisa membaca absensi karyawan lain');
select throws_ok($$ select count(*) from public.pin_admin $$, '42501', null, 'PIN tidak bisa dibaca dari sesi login');
reset role;
select public.atur_pin_admin('00000000-0000-0000-0000-00000000000a', '246810');
select ok((select pin_hash <> '246810' from public.pin_admin where user_id = '00000000-0000-0000-0000-00000000000a'), 'PIN disimpan sebagai hash');
select is(public.cek_pin_admin('00000000-0000-0000-0000-00000000000a', '246810'), 'ok', 'PIN benar diterima');
select is((select public.cek_pin_admin('00000000-0000-0000-0000-00000000000a', '000000') from generate_series(1, 4) offset 3), 'salah', '4x salah masih boleh mencoba');
select is(public.cek_pin_admin('00000000-0000-0000-0000-00000000000a', '000000') || '/' || public.cek_pin_admin('00000000-0000-0000-0000-00000000000a', '246810'),
  'terkunci/terkunci', 'salah ke-5 mengunci 5 menit, PIN benar pun ditolak');
set local role authenticated;

-- anon [46]
reset role;
set local role anon;
select throws_ok($$ select count(*) from public.attendance $$, '42501', null, 'anon tidak bisa membaca absensi');

select * from finish();
rollback;
