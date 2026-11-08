-- =========================================================
-- HIMATIKA — Supabase Storage
-- Jalankan di Supabase: SQL Editor → New query → Run
-- (setelah schema.sql; aman dijalankan berulang)
-- =========================================================

-- Satu bucket publik untuk semua gambar website.
-- Folder di dalamnya: profil/, anggota/, berita/, event/, galeri/, prestasi/, tokraf/
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'himatika-media',
  'himatika-media',
  true,                                   -- gambar bisa dibuka lewat URL publik
  5242880,                                -- 5 MB
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public             = excluded.public,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- ---------------------------------------------------------
-- KEAMANAN
-- storage.objects sudah memakai RLS. Sengaja TIDAK dibuat policy
-- insert / update / delete apa pun, sehingga anon key dan user biasa
-- tidak bisa mengunggah atau menghapus file langsung.
-- Hanya backend (service_role key) yang bisa menulis, lewat
-- endpoint POST /upload dan DELETE /upload (khusus admin).
--
-- Membaca file tetap bisa: bucket publik melayani file lewat URL
--   {SUPABASE_URL}/storage/v1/object/public/himatika-media/<path>
-- tanpa policy. Tidak ada policy select, jadi daftar isi bucket
-- tidak bisa di-list oleh publik.
-- ---------------------------------------------------------
