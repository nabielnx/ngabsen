-- Foto profil karyawan/admin: kolom di profiles + bucket privat terpisah 'profil'
-- Bucket terpisah dari 'selfie' agar tidak pernah ikut terhapus oleh retensi foto 30 hari.

alter table public.profiles
  add column foto_profil text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('profil', 'profil', false, 262144, array['image/jpeg'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "profil: baca milik sendiri atau admin" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'profil'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or (select private.is_admin()))
  );
