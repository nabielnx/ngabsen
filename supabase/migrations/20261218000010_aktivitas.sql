-- =====================================================================
-- Aktivitas tengah hari (Istirahat Shift 1/2, Mandi, Isoma)
-- Wajib selfie saat mulai dan kembali kerja.
-- =====================================================================

-- ---------- Jenis aktivitas yang bisa diatur admin ----------
create table public.activity_types (
  id           bigint generated always as identity primary key,
  nama         text not null check (length(trim(nama)) between 1 and 50),
  jam_anjuran  text check (jam_anjuran is null or length(trim(jam_anjuran)) <= 40),
  batas_menit  integer not null default 30 check (batas_menit between 1 and 240),
  urutan       integer not null default 0,
  aktif        boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

insert into public.activity_types (nama, jam_anjuran, batas_menit, urutan) values
  ('Istirahat Shift 1', '12:00 - 13:00', 60, 1),
  ('Istirahat Shift 2', '13:00 - 14:00', 60, 2),
  ('Mandi', '15:00 - 15:20', 20, 3),
  ('Isoma', '17:40 - 18:05', 25, 4);

-- ---------- Log aktivitas harian ----------
create table public.attendance_activities (
  id                  bigint generated always as identity primary key,
  attendance_id       bigint not null references public.attendance (id) on delete cascade,
  user_id             uuid not null references public.profiles (id) on delete cascade,
  activity_type_id    bigint references public.activity_types (id) on delete set null,
  nama_aktivitas      text not null,
  batas_menit         integer not null check (batas_menit >= 1),
  tanggal             date not null,
  jam_mulai           timestamptz not null,
  foto_mulai          text,
  via_tablet_mulai    boolean not null default false,
  jam_selesai         timestamptz,
  foto_selesai        text,
  via_tablet_selesai  boolean not null default false,
  durasi_menit        integer check (durasi_menit is null or durasi_menit >= 0),
  telat_kembali_menit integer not null default 0 check (telat_kembali_menit >= 0),
  foto_dihapus_at     timestamptz,
  created_at          timestamptz not null default now(),
  check (jam_selesai is null or jam_selesai >= jam_mulai)
);

create index attendance_activities_tanggal_idx on public.attendance_activities (tanggal);
create index attendance_activities_user_tanggal_idx on public.attendance_activities (user_id, tanggal);
create unique index attendance_activities_aktif_unik
  on public.attendance_activities (user_id, tanggal)
  where jam_selesai is null;

-- ---------- RLS & Hak Akses ----------
revoke all on public.activity_types, public.attendance_activities from anon, authenticated;
grant select, insert, update, delete on public.activity_types to authenticated;
grant select on public.attendance_activities to authenticated;

alter table public.activity_types enable row level security;
alter table public.attendance_activities enable row level security;

create policy "activity_types_select_auth" on public.activity_types
  for select to authenticated
  using (aktif or private.is_admin());

create policy "activity_types_admin_all" on public.activity_types
  for all to authenticated
  using (private.is_admin())
  with check (private.is_admin());

create policy "attendance_activities_select" on public.attendance_activities
  for select to authenticated
  using (user_id = auth.uid() or private.is_admin());

-- ---------- RPC catat_aktivitas (dipanggil server dengan service_role) ----------
create function public.catat_aktivitas(
  p_user_id uuid,
  p_aksi text,
  p_activity_type_id bigint default null,
  p_foto text default '',
  p_dry_run boolean default false)
returns public.attendance_activities
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_now     timestamptz := now();
  v_tanggal date := (v_now at time zone 'Asia/Jakarta')::date;
  v_profile public.profiles;
  v_att     public.attendance;
  v_type    public.activity_types;
  v_act     public.attendance_activities;
  v_durasi  integer;
  v_telat   integer;
begin
  if p_aksi not in ('mulai', 'selesai') then
    raise exception 'JENIS_TIDAK_VALID';
  end if;
  if not p_dry_run and (p_foto is null or p_foto = '') then
    raise exception 'FOTO_WAJIB';
  end if;

  select * into v_profile from public.profiles where id = p_user_id;
  if not found or not v_profile.aktif then
    raise exception 'AKUN_NONAKTIF';
  end if;
  if v_profile.role <> 'karyawan' then
    raise exception 'BUKAN_KARYAWAN';
  end if;

  select * into v_att from public.attendance a
    where a.user_id = p_user_id and a.tanggal = v_tanggal
    for update;
  if not found or v_att.jam_masuk is null then
    raise exception 'BELUM_ABSEN_MASUK';
  end if;
  if v_att.jam_pulang is not null then
    raise exception 'SUDAH_ABSEN_PULANG';
  end if;

  if p_aksi = 'mulai' then
    if exists (
      select 1 from public.attendance_activities aa
      where aa.user_id = p_user_id and aa.tanggal = v_tanggal and aa.jam_selesai is null
    ) then
      raise exception 'MASIH_DALAM_AKTIVITAS';
    end if;

    select * into v_type from public.activity_types
      where id = p_activity_type_id and aktif;
    if not found then
      raise exception 'AKTIVITAS_TIDAK_VALID';
    end if;

    if p_dry_run then return null; end if;

    insert into public.attendance_activities (
      attendance_id, user_id, activity_type_id, nama_aktivitas, batas_menit,
      tanggal, jam_mulai, foto_mulai)
    values (
      v_att.id, p_user_id, v_type.id, v_type.nama, v_type.batas_menit,
      v_tanggal, v_now, p_foto)
    returning * into v_act;
  else
    select * into v_act from public.attendance_activities aa
      where aa.user_id = p_user_id and aa.tanggal = v_tanggal and aa.jam_selesai is null
      for update;
    if not found then
      raise exception 'TIDAK_ADA_AKTIVITAS_AKTIF';
    end if;

    if p_dry_run then return null; end if;

    v_durasi := greatest(0, floor(extract(epoch from (v_now - v_act.jam_mulai)) / 60)::integer);
    v_telat := greatest(0, v_durasi - v_act.batas_menit);

    update public.attendance_activities set
      jam_selesai = v_now,
      foto_selesai = p_foto,
      durasi_menit = v_durasi,
      telat_kembali_menit = v_telat
    where id = v_act.id
    returning * into v_act;
  end if;

  return v_act;
end $$;

revoke all on function public.catat_aktivitas(uuid, text, bigint, text, boolean)
  from public, anon, authenticated;
grant execute on function public.catat_aktivitas(uuid, text, bigint, text, boolean)
  to service_role;

-- ---------- Perbarui catat_absen agar tidak bisa pulang saat aktivitas masih berjalan ----------
create or replace function public.catat_absen(
  p_user_id uuid,
  p_jenis text,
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
  v_row      public.attendance;
  v_status   public.status_absen;
  v_telat    integer;
begin
  if p_jenis not in ('masuk', 'pulang') then
    raise exception 'JENIS_TIDAK_VALID';
  end if;
  if not p_dry_run and (p_foto is null or p_foto = '') then
    raise exception 'FOTO_WAJIB';
  end if;

  select * into v_profile from public.profiles where id = p_user_id;
  if not found or not v_profile.aktif then
    raise exception 'AKUN_NONAKTIF';
  end if;
  if v_profile.role <> 'karyawan' then
    raise exception 'BUKAN_KARYAWAN';
  end if;

  select * into v_set from public.store_settings where id;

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
      jam_masuk, foto_masuk, status, telat_menit)
    values (
      p_user_id, v_tanggal, v_shift.id, v_shift.jam_masuk, v_shift.jam_pulang, v_shift.toleransi_menit,
      v_now, p_foto, v_status, v_telat)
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
    if exists (
      select 1 from public.attendance_activities aa
      where aa.user_id = p_user_id and aa.tanggal = v_tanggal and aa.jam_selesai is null
    ) then
      raise exception 'MASIH_DALAM_AKTIVITAS';
    end if;
    if p_dry_run then return null; end if;

    update public.attendance set
      jam_pulang = v_now, foto_pulang = p_foto
    where id = v_row.id
    returning * into v_row;
  end if;

  return v_row;
end $$;
