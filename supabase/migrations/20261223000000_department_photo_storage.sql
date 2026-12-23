-- FD ON FIRE: private, department-scoped photo storage
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('fd-department-photos','fd-department-photos',false,10485760,array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do update set public=false,file_size_limit=10485760,allowed_mime_types=array['image/jpeg','image/png','image/webp','image/gif'];

drop policy if exists "Department members view department photos" on storage.objects;
create policy "Department members view department photos"
on storage.objects for select to authenticated
using (bucket_id='fd-department-photos'
  and public.is_department_member(((storage.foldername(name))[1])::uuid));

drop policy if exists "Department members upload department photos" on storage.objects;
create policy "Department members upload department photos"
on storage.objects for insert to authenticated
with check (bucket_id='fd-department-photos'
  and public.is_department_member(((storage.foldername(name))[1])::uuid));

drop policy if exists "Owners or chiefs delete department photos" on storage.objects;
create policy "Owners or chiefs delete department photos"
on storage.objects for delete to authenticated
using (bucket_id='fd-department-photos'
  and public.is_department_member(((storage.foldername(name))[1])::uuid)
  and (owner_id=(select auth.uid())::text
       or public.has_chief_access(((storage.foldername(name))[1])::uuid)));
