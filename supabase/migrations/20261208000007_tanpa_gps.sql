-- Hapus validasi GPS & koordinat lokasi.
-- Bukti kehadiran di toko mengandalkan foto selfie langsung dari kamera + jam server Asia/Jakarta.

drop function public.catat_absen(uuid, text, double precision, double precision, double precision, text, boolean);
drop function public.jarak_meter(double precision, double precision, double precision, double precision);

alter table public.store_settings
  drop column lat,
  drop column lng,
  drop column radius_m;

alter table public.attendance
  drop column lat_masuk,
  drop column lng_masuk,
  drop column akurasi_masuk_m,
  drop column jarak_masuk_m,
  drop column lat_pulang,
  drop column lng_pulang,
  drop column akurasi_pulang_m,
  drop column jarak_pulang_m;

-- Pencatatan absen: satu-satunya jalur insert absensi (dipanggil server dengan service_role).
-- Waktu = now() database; tanggal = Asia/Jakarta; foto selfie wajib.
create function public.catat_absen(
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
    if p_dry_run then return null; end if;

    update public.attendance set
      jam_pulang = v_now, foto_pulang = p_foto
    where id = v_row.id
    returning * into v_row;
  end if;

  return v_row;
end $$;

revoke all on function public.catat_absen(uuid, text, text, boolean)
  from public, anon, authenticated;
grant execute on function public.catat_absen(uuid, text, text, boolean)
  to service_role;
