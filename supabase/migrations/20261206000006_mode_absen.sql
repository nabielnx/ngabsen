-- Mode absen di tablet admin (menggantikan pendaftaran tablet terpisah dari migrasi 000005).
-- Alur: admin login di tablet -> "Buka mode absen" -> sesi itu TERKUNCI ke layar absen.
-- Kembali ke panel admin hanya dengan PIN 6 angka (hash bcrypt), salah 5x -> terkunci 5 menit.
-- Kunci berlaku sampai database: selama terkunci, private.is_admin() = false untuk sesi tsb.

drop table public.perangkat_kios cascade;  -- ikut menghapus FK attendance.kios_*
alter table public.attendance
  drop column kios_masuk,
  drop column kios_pulang,
  add column via_tablet_masuk  boolean not null default false,
  add column via_tablet_pulang boolean not null default false;

-- PIN admin (hanya server/service role yang boleh baca/tulis)
create table public.pin_admin (
  user_id      uuid primary key references public.profiles (id) on delete cascade,
  pin_hash     text not null,
  gagal        integer not null default 0 check (gagal between 0 and 5),
  kunci_sampai timestamptz,
  updated_at   timestamptz not null default now()
);

-- Sesi login yang sedang dikunci ke layar absen (session_id dari JWT Supabase)
create table public.mode_absen (
  session_id uuid primary key,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.pin_admin enable row level security;
alter table public.mode_absen enable row level security;
revoke all on public.pin_admin, public.mode_absen from anon, authenticated;

-- Admin yang sesinya sedang mode absen kehilangan hak admin di database.
create or replace function private.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and aktif
  )
  and not exists (
    select 1 from public.mode_absen
    where session_id = nullif(auth.jwt() ->> 'session_id', '')::uuid
  )
$$;

create function public.atur_pin_admin(p_user_id uuid, p_pin text)
returns void language plpgsql volatile security definer set search_path = '' as $$
begin
  if p_pin is null or p_pin !~ '^[0-9]{6}$' then
    raise exception 'PIN_TIDAK_VALID';
  end if;
  insert into public.pin_admin (user_id, pin_hash)
  values (p_user_id, extensions.crypt(p_pin, extensions.gen_salt('bf', 10)))
  on conflict (user_id) do update
    set pin_hash = excluded.pin_hash, gagal = 0, kunci_sampai = null, updated_at = now();
end $$;

-- Hasil: 'ok' | 'salah' | 'terkunci' | 'belum_ada'
create function public.cek_pin_admin(p_user_id uuid, p_pin text)
returns text language plpgsql volatile security definer set search_path = '' as $$
declare
  v public.pin_admin;
  v_gagal integer;
begin
  select * into v from public.pin_admin where user_id = p_user_id for update;
  if not found then return 'belum_ada'; end if;
  if v.kunci_sampai is not null and v.kunci_sampai > now() then return 'terkunci'; end if;

  if p_pin ~ '^[0-9]{6}$' and v.pin_hash = extensions.crypt(p_pin, v.pin_hash) then
    update public.pin_admin set gagal = 0, kunci_sampai = null where user_id = p_user_id;
    return 'ok';
  end if;

  v_gagal := v.gagal + 1;
  if v_gagal >= 5 then
    update public.pin_admin set gagal = 0, kunci_sampai = now() + interval '5 minutes' where user_id = p_user_id;
    return 'terkunci';
  end if;
  update public.pin_admin set gagal = v_gagal, kunci_sampai = null where user_id = p_user_id;
  return 'salah';
end $$;

revoke all on function public.atur_pin_admin(uuid, text) from public, anon, authenticated;
revoke all on function public.cek_pin_admin(uuid, text) from public, anon, authenticated;
grant execute on function public.atur_pin_admin(uuid, text) to service_role;
grant execute on function public.cek_pin_admin(uuid, text) to service_role;
