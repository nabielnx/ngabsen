-- Batasi istirahat Shift 1 / Shift 2 maksimal 1x per hari per karyawan.
create or replace function public.catat_aktivitas(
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

    if v_type.nama ~* 'shift\s*[12]' and exists (
      select 1 from public.attendance_activities aa
      where aa.user_id = p_user_id and aa.tanggal = v_tanggal and aa.nama_aktivitas ~* 'shift\s*[12]'
    ) then
      raise exception 'SUDAH_ISTIRAHAT_SHIFT';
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
