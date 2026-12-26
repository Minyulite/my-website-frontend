-- Run after 001_portfolio.sql in Supabase SQL Editor as the project owner.
-- Safe to run again. Existing objects and portfolio content are preserved.
begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('portfolio-images', 'portfolio-images', true, 5242880, array['image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Admins can upload portfolio images" on storage.objects;
create policy "Admins can upload portfolio images" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'portfolio-images'
    and (storage.foldername(name))[1] = 'images'
    and storage.extension(name) = 'webp'
    and exists (select 1 from public.admins where user_id = (select auth.uid()))
  );

-- Restrictive guards keep broader policies for other buckets from granting viewer writes here.
drop policy if exists "Portfolio image access requires admin" on storage.objects;
create policy "Portfolio image access requires admin" on storage.objects
  as restrictive for all to authenticated
  using (
    bucket_id <> 'portfolio-images'
    or exists (select 1 from public.admins where user_id = (select auth.uid()))
  )
  with check (
    bucket_id <> 'portfolio-images'
    or exists (select 1 from public.admins where user_id = (select auth.uid()))
  );

drop policy if exists "Anonymous users cannot manage portfolio images" on storage.objects;
create policy "Anonymous users cannot manage portfolio images" on storage.objects
  as restrictive for all to anon
  using (bucket_id <> 'portfolio-images')
  with check (bucket_id <> 'portfolio-images');

-- Public downloads use Storage's public URL endpoint and need no SELECT policy.
-- No UPDATE/DELETE policies are added. Uploads create new paths with upsert=false.
commit;
