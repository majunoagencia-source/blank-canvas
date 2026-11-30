insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('criarte-product-images','criarte-product-images',false,6291456,array['image/jpeg']) on conflict(id) do nothing;
create policy criarte_images_read on storage.objects for select to authenticated
using(bucket_id='criarte-product-images' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy criarte_images_insert on storage.objects for insert to authenticated
with check(bucket_id='criarte-product-images' and (storage.foldername(name))[1]=(select auth.uid())::text and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.jpg$');
create policy criarte_images_delete on storage.objects for delete to authenticated
using(bucket_id='criarte-product-images' and (storage.foldername(name))[1]=(select auth.uid())::text);
create index if not exists image_project_user_created on public.image_projects(user_id,created_at desc,id desc);
