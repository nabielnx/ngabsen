-- Mode kios: tablet di toko untuk absen karyawan yang tidak memakai HP sendiri.
-- Tablet dikenali lewat token acak di cookie httpOnly; yang disimpan di sini hanya hash SHA-256-nya.
-- Validasi absen (jam server Asia/Jakarta, radius) tetap di catat_absen.

create table public.perangkat_kios (
  id               uuid primary key default gen_random_uuid(),
  nama             text not null check (length(trim(nama)) between 1 and 60),
  token_hash       text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  dibuat_oleh      uuid references public.profiles (id) on delete set null,
  created_at       timestamptz not null default now(),
  terakhir_dipakai timestamptz
);

alter table public.perangkat_kios enable row level security;

-- Admin hanya melihat & mencabut. Pembuatan dan pengecekan token lewat server (service role).
create policy "kios: admin lihat" on public.perangkat_kios
  for select to authenticated using ((select private.is_admin()));
create policy "kios: admin cabut" on public.perangkat_kios
  for delete to authenticated using ((select private.is_admin()));

grant select, delete on public.perangkat_kios to authenticated;
revoke all on public.perangkat_kios from anon;

-- Penanda absen yang dilakukan lewat tablet toko (agar admin tahu foto perlu dicek).
alter table public.attendance
  add column kios_masuk  uuid references public.perangkat_kios (id) on delete set null,
  add column kios_pulang uuid references public.perangkat_kios (id) on delete set null;
