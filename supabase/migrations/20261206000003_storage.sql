-- =====================================================================
-- Tahap 2: Bucket privat untuk selfie absen
-- Path objek: <user_id>/<tanggal>_<jenis>_<acak>.jpg
-- Upload hanya oleh server (secret key). Klien tidak punya izin insert.
-- =====================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('selfie', 'selfie', false, 524288, array['image/jpeg'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Baca: pemilik foto (folder pertama = user id) atau admin.
create policy "selfie: baca milik sendiri atau admin" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'selfie'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or (select private.is_admin()))
  );
-- Tidak ada policy insert/update/delete untuk authenticated => hanya service_role.
