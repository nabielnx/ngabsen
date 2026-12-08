-- Perapian setelah review kode (belum ada data produksi).

-- 1) koreksi_absen: p_jam_pulang opsional (NULL = belum pulang) supaya tipe hasil generate
--    menandainya opsional. Dipanggil lewat PostgREST dengan argumen bernama, jadi urutan
--    parameter tidak memengaruhi pemanggil. Isi fungsi tidak berubah.
drop function public.koreksi_absen(uuid, date, time, time, text);

create function public.koreksi_absen(
  p_user_id uuid,
  p_tanggal date,
  p_jam_masuk time,
  p_catatan text,
  p_jam_pulang time default null)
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

revoke all on function public.koreksi_absen(uuid, date, time, text, time) from public, anon;
grant execute on function public.koreksi_absen(uuid, date, time, text, time) to authenticated;  -- cek admin di dalam

-- 2) Pengajuan libur oleh karyawan: tanggal lampau maksimal 7 hari, ditegakkan juga di database
--    (sebelumnya hanya di server action). Admin tidak dibatasi.
drop policy "pengajuan: tambah" on public.pengajuan_libur;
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
      and tanggal_mulai >= (select public.hari_ini_jakarta()) - 7
    )
  );
