-- Run after 002_image_storage.sql. Safe to run again.
begin;

drop policy if exists "Admins can select portfolio images" on storage.objects;
create policy "Admins can select portfolio images" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'portfolio-images'
    and (storage.foldername(name))[1] = 'images'
    and exists (select 1 from public.admins where user_id = (select auth.uid()))
  );

drop policy if exists "Admins can delete unused portfolio images" on storage.objects;
create policy "Admins can delete unused portfolio images" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'portfolio-images'
    and (storage.foldername(name))[1] = 'images'
    and exists (select 1 from public.admins where user_id = (select auth.uid()))
    and not exists (
      select 1 from public.portfolio p,
      lateral jsonb_array_elements_text(jsonb_path_query_array(p.content, '$.**.imageUrl')) image(url)
      where ends_with(split_part(split_part(image.url, '?', 1), '#', 1), '/storage/v1/object/public/portfolio-images/' || storage.objects.name)
    )
  );

-- Apply the reference guard even if another existing policy permits broader DELETE access.
drop policy if exists "Referenced portfolio images cannot be deleted" on storage.objects;
create policy "Referenced portfolio images cannot be deleted" on storage.objects
  as restrictive for delete to authenticated
  using (
    bucket_id <> 'portfolio-images'
    or not exists (
      select 1 from public.portfolio p,
      lateral jsonb_array_elements_text(jsonb_path_query_array(p.content, '$.**.imageUrl')) image(url)
      where ends_with(split_part(split_part(image.url, '?', 1), '#', 1), '/storage/v1/object/public/portfolio-images/' || storage.objects.name)
    )
  );

-- Delete bytes through the Storage API, never by deleting rows from storage.objects.
commit;
