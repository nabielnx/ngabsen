-- =====================================================================
-- Tahap 2: Skema inti aplikasi absensi
-- Semua tanggal/jam "hari kerja" dihitung di zona Asia/Jakarta dari now()
-- database (BUKAN jam HP).
-- =====================================================================

create schema if not exists private;

-- ---------- Tipe ----------
create type public.peran as enum ('admin', 'karyawan');
create type public.status_absen as enum ('tepat_waktu', 'telat');
create type public.status_pengajuan as enum ('menunggu', 'disetujui', 'ditolak');

-- ---------- Shift (MVP: satu shift; siap untuk shift tambahan) ----------
create table public.shifts (
  id               bigint generated always as identity primary key,
  nama             text not null check (length(trim(nama)) between 1 and 50),
  jam_masuk        time not null,
  jam_pulang       time not null,
  toleransi_menit  integer not null default 5 check (toleransi_menit between 0 and 240),
  aktif            boolean not null default true,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- ---------- Pengaturan toko (satu baris) ----------
create table public.store_settings (
  id                boolean primary key default true check (id),
  nama_toko         text not null default 'Toko' check (length(trim(nama_toko)) between 1 and 80),
  lat               double precision check (lat between -90 and 90),
  lng               double precision check (lng between -180 and 180),
  radius_m          integer not null default 100 check (radius_m between 10 and 5000),
  default_shift_id  bigint not null references public.shifts (id),
  updated_at        timestamptz not null default now()
);

-- ---------- Profil (1:1 dengan auth.users) ----------
create table public.profiles (
  id              uuid primary key references auth.users (id) on delete cascade,
  nama            text not null check (length(trim(nama)) between 1 and 100),
  username        text not null unique check (username ~ '^[a-z0-9._-]{3,32}$'),
  no_hp           text unique check (no_hp is null or no_hp ~ '^0[0-9]{8,14}$'),
  role            public.peran not null default 'karyawan',
  aktif           boolean not null default true,
  shift_id        bigint references public.shifts (id),  -- null = pakai shift default toko
  tanggal_mulai   date not null default ((now() at time zone 'Asia/Jakarta')::date),
  nonaktif_sejak  date,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- ---------- Absensi ----------
create table public.attendance (
  id               bigint generated always as identity primary key,
  user_id          uuid not null references public.profiles (id) on delete cascade,
  tanggal          date not null,
  -- jadwal di-snapshot saat absen supaya rekap lama tidak berubah bila jam kerja diubah
  shift_id         bigint references public.shifts (id),
  jadwal_masuk     time not null,
  jadwal_pulang    time not null,
  toleransi_menit  integer not null,
  jam_masuk        timestamptz,
  jam_pulang       timestamptz,
  lat_masuk        double precision,
  lng_masuk        double precision,
  akurasi_masuk_m  double precision,
  jarak_masuk_m    double precision,
  lat_pulang       double precision,
  lng_pulang       double precision,
  akurasi_pulang_m double precision,
  jarak_pulang_m   double precision,
  foto_masuk       text,
  foto_pulang      text,
  foto_dihapus_at  timestamptz,
  status           public.status_absen,
  telat_menit      integer not null default 0 check (telat_menit >= 0),
  catatan_admin    text,
  diubah_oleh      uuid references public.profiles (id) on delete set null,
  diubah_at        timestamptz,
  created_at       timestamptz not null default now(),
  unique (user_id, tanggal),
  check (jam_pulang is null or jam_masuk is null or jam_pulang >= jam_masuk)
);
create index attendance_tanggal_idx on public.attendance (tanggal);

-- ---------- Libur toko (toko tutup, berlaku untuk semua) ----------
create table public.libur_toko (
  tanggal     date primary key,
  keterangan  text not null default 'Libur' check (length(keterangan) <= 200),
  dibuat_oleh uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now()
);

-- ---------- Pengajuan libur karyawan ----------
create table public.pengajuan_libur (
  id               bigint generated always as identity primary key,
  user_id          uuid not null references public.profiles (id) on delete cascade,
  tanggal_mulai    date not null,
  tanggal_selesai  date not null,
  alasan           text not null check (length(trim(alasan)) between 1 and 500),
  status           public.status_pengajuan not null default 'menunggu',
  catatan_admin    text check (catatan_admin is null or length(catatan_admin) <= 500),
  diputuskan_oleh  uuid references public.profiles (id) on delete set null,
  diputuskan_at    timestamptz,
  created_at       timestamptz not null default now(),
  check (tanggal_selesai >= tanggal_mulai),
  check (tanggal_selesai - tanggal_mulai < 31)
);
create index pengajuan_libur_user_idx on public.pengajuan_libur (user_id, tanggal_mulai);
create index pengajuan_libur_status_idx on public.pengajuan_libur (status);

-- Cegah pengajuan yang tumpang tindih (kecuali yang ditolak)
create function private.cek_pengajuan_tumpang_tindih()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.status <> 'ditolak' and exists (
    select 1 from public.pengajuan_libur p
    where p.user_id = new.user_id
      and p.id is distinct from new.id
      and p.status <> 'ditolak'
      and daterange(p.tanggal_mulai, p.tanggal_selesai, '[]')
          && daterange(new.tanggal_mulai, new.tanggal_selesai, '[]')
  ) then
    raise exception 'PENGAJUAN_TUMPANG_TINDIH';
  end if;
  return new;
end $$;

create trigger pengajuan_libur_tumpang_tindih
  before insert or update on public.pengajuan_libur
  for each row execute function private.cek_pengajuan_tumpang_tindih();

-- updated_at otomatis
create function private.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;

create trigger shifts_updated_at before update on public.shifts
  for each row execute function private.set_updated_at();
create trigger store_settings_updated_at before update on public.store_settings
  for each row execute function private.set_updated_at();
create trigger profiles_updated_at before update on public.profiles
  for each row execute function private.set_updated_at();

-- ---------- Data awal (berlaku lokal & produksi) ----------
insert into public.shifts (nama, jam_masuk, jam_pulang, toleransi_menit)
values ('Reguler', '07:15', '19:20', 5);

insert into public.store_settings (id, nama_toko, radius_m, default_shift_id)
values (true, 'Toko', 100, (select id from public.shifts order by id limit 1));

-- =====================================================================
-- Fungsi waktu & jarak
-- =====================================================================

-- Tanggal hari ini menurut Asia/Jakarta (dari jam server database)
create function public.hari_ini_jakarta()
returns date language sql stable set search_path = '' as $$
  select (now() at time zone 'Asia/Jakarta')::date
$$;

-- Jarak dua titik (meter), rumus haversine
create function public.jarak_meter(
  lat1 double precision, lng1 double precision,
  lat2 double precision, lng2 double precision)
returns double precision language sql immutable strict set search_path = '' as $$
  select 2 * 6371008.8 * asin(sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2)
    + cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2)
  ))
$$;

-- Status masuk: telat bila (jam masuk dibulatkan ke menit) > jadwal + toleransi.
-- telat_menit dihitung dari jadwal masuk (tanpa toleransi).
create function public.hitung_status_masuk(
  p_jam timestamptz, p_tanggal date, p_jadwal time, p_toleransi integer,
  out status public.status_absen, out telat_menit integer)
language plpgsql stable set search_path = '' as $$
declare
  v_jadwal timestamptz := (p_tanggal + p_jadwal) at time zone 'Asia/Jakarta';
  v_jam timestamptz := date_trunc('minute', p_jam);
begin
  if v_jam > v_jadwal + make_interval(mins => p_toleransi) then
    status := 'telat';
    telat_menit := floor(extract(epoch from (v_jam - v_jadwal)) / 60)::integer;
  else
    status := 'tepat_waktu';
    telat_menit := 0;
  end if;
end $$;

-- =====================================================================
-- Pencatatan absen — SATU-SATUNYA jalur insert absensi.
-- Dipanggil server (service_role) setelah memverifikasi sesi user.
-- Waktu = now() database; tanggal = Asia/Jakarta; radius dicek di sini.
-- p_dry_run = true: hanya validasi (dipakai sebelum upload foto).
-- =====================================================================
create function public.catat_absen(
  p_user_id uuid,
  p_jenis text,
  p_lat double precision,
  p_lng double precision,
  p_akurasi double precision,
  p_foto text,
  p_dry_run boolean default false)
returns public.attendance
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_now      timestamptz := now();
  v_tanggal  date := (v_now at time zone 'Asia/Jakarta')::date;
  v_profile  public.profiles;
  v_set      public.store_settings;
  v_shift    public.shifts;
  v_jarak    double precision;
  v_row      public.attendance;
  v_status   public.status_absen;
  v_telat    integer;
begin
  if p_jenis not in ('masuk', 'pulang') then
    raise exception 'JENIS_TIDAK_VALID';
  end if;
  if p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180 then
    raise exception 'LOKASI_TIDAK_VALID';
  end if;
  if not p_dry_run and (p_foto is null or p_foto = '') then
    raise exception 'FOTO_WAJIB';
  end if;

  select * into v_profile from public.profiles where id = p_user_id;
  if not found or not v_profile.aktif then
    raise exception 'AKUN_NONAKTIF';
  end if;

  select * into v_set from public.store_settings where id;
  if v_set.lat is null or v_set.lng is null then
    raise exception 'LOKASI_TOKO_BELUM_DIATUR';
  end if;

  v_jarak := public.jarak_meter(v_set.lat, v_set.lng, p_lat, p_lng);
  if v_jarak > v_set.radius_m then
    raise exception 'DILUAR_RADIUS'
      using detail = json_build_object('jarak_m', round(v_jarak), 'radius_m', v_set.radius_m)::text;
  end if;

  if p_jenis = 'masuk' then
    if exists (select 1 from public.attendance a where a.user_id = p_user_id and a.tanggal = v_tanggal) then
      raise exception 'SUDAH_ABSEN_MASUK';
    end if;
    if p_dry_run then return null; end if;

    select * into v_shift from public.shifts
      where id = coalesce(v_profile.shift_id, v_set.default_shift_id);

    select s.status, s.telat_menit into v_status, v_telat
      from public.hitung_status_masuk(v_now, v_tanggal, v_shift.jam_masuk, v_shift.toleransi_menit) s;

    insert into public.attendance (
      user_id, tanggal, shift_id, jadwal_masuk, jadwal_pulang, toleransi_menit,
      jam_masuk, lat_masuk, lng_masuk, akurasi_masuk_m, jarak_masuk_m, foto_masuk,
      status, telat_menit)
    values (
      p_user_id, v_tanggal, v_shift.id, v_shift.jam_masuk, v_shift.jam_pulang, v_shift.toleransi_menit,
      v_now, p_lat, p_lng, p_akurasi, v_jarak, p_foto,
      v_status, v_telat)
    on conflict (user_id, tanggal) do nothing
    returning * into v_row;

    if v_row.id is null then
      raise exception 'SUDAH_ABSEN_MASUK';
    end if;
  else
    select * into v_row from public.attendance a
      where a.user_id = p_user_id and a.tanggal = v_tanggal
      for update;
    if not found or v_row.jam_masuk is null then
      raise exception 'BELUM_ABSEN_MASUK';
    end if;
    if v_row.jam_pulang is not null then
      raise exception 'SUDAH_ABSEN_PULANG';
    end if;
    if p_dry_run then return null; end if;

    update public.attendance set
      jam_pulang = v_now, lat_pulang = p_lat, lng_pulang = p_lng,
      akurasi_pulang_m = p_akurasi, jarak_pulang_m = v_jarak, foto_pulang = p_foto
    where id = v_row.id
    returning * into v_row;
  end if;

  return v_row;
end $$;

-- =====================================================================
-- Koreksi absensi oleh admin (lupa absen, HP rusak, dll).
-- Status dihitung ulang dengan aturan yang sama. Jam dalam WIB.
-- =====================================================================
create function public.koreksi_absen(
  p_user_id uuid,
  p_tanggal date,
  p_jam_masuk time,
  p_jam_pulang time,
  p_catatan text)
returns public.attendance
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_admin   uuid := auth.uid();
  v_profile public.profiles;
  v_set     public.store_settings;
  v_shift   public.shifts;
  v_row     public.attendance;
  v_masuk   timestamptz;
  v_pulang  timestamptz;
  v_status  public.status_absen;
  v_telat   integer := 0;
begin
  if not private.is_admin() then
    raise exception 'BUKAN_ADMIN';
  end if;
  if p_catatan is null or length(trim(p_catatan)) = 0 then
    raise exception 'CATATAN_WAJIB';
  end if;
  if p_jam_masuk is null then
    raise exception 'JAM_MASUK_WAJIB';
  end if;
  if p_tanggal > public.hari_ini_jakarta() then
    raise exception 'TANGGAL_DI_MASA_DEPAN';
  end if;

  select * into v_profile from public.profiles where id = p_user_id;
  if not found then raise exception 'KARYAWAN_TIDAK_DITEMUKAN'; end if;

  select * into v_row from public.attendance where user_id = p_user_id and tanggal = p_tanggal for update;

  if found then
    -- pakai jadwal yang di-snapshot saat absen
    v_shift := null;
  else
    select * into v_set from public.store_settings where id;
    select * into v_shift from public.shifts where id = coalesce(v_profile.shift_id, v_set.default_shift_id);
  end if;

  v_masuk := (p_tanggal + p_jam_masuk) at time zone 'Asia/Jakarta';
  v_pulang := case when p_jam_pulang is null then null
                   else (p_tanggal + p_jam_pulang) at time zone 'Asia/Jakarta' end;
  if v_pulang is not null and v_pulang < v_masuk then
    raise exception 'JAM_PULANG_SEBELUM_MASUK';
  end if;

  if v_row.id is null then
    select s.status, s.telat_menit into v_status, v_telat
      from public.hitung_status_masuk(v_masuk, p_tanggal, v_shift.jam_masuk, v_shift.toleransi_menit) s;
    insert into public.attendance (
      user_id, tanggal, shift_id, jadwal_masuk, jadwal_pulang, toleransi_menit,
      jam_masuk, jam_pulang, status, telat_menit, catatan_admin, diubah_oleh, diubah_at)
    values (
      p_user_id, p_tanggal, v_shift.id, v_shift.jam_masuk, v_shift.jam_pulang, v_shift.toleransi_menit,
      v_masuk, v_pulang, v_status, v_telat, trim(p_catatan), v_admin, now())
    returning * into v_row;
  else
    select s.status, s.telat_menit into v_status, v_telat
      from public.hitung_status_masuk(v_masuk, p_tanggal, v_row.jadwal_masuk, v_row.toleransi_menit) s;
    update public.attendance set
      jam_masuk = v_masuk, jam_pulang = v_pulang, status = v_status, telat_menit = v_telat,
      catatan_admin = trim(p_catatan), diubah_oleh = v_admin, diubah_at = now()
    where id = v_row.id
    returning * into v_row;
  end if;

  return v_row;
end $$;
