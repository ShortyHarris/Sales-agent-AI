-- Replacing a logo failed: storage has to find the existing file before it can overwrite it, and members had
-- insert, update and delete rules but no read rule on the logos bucket. The bucket is public for the widget anyway;
-- this only lets members see their own account's folder through the API.
drop policy if exists logos_member_select on storage.objects;
create policy logos_member_select on storage.objects for select to authenticated
  using (bucket_id = 'logos' and public.is_member(((storage.foldername(name))[1])::uuid));
