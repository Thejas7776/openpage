insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'openpage-covers',
  'openpage-covers',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists anon_upload_openpage_covers
  on storage.objects;
create policy anon_upload_openpage_covers
  on storage.objects
  for insert
  to anon
  with check (
    bucket_id = 'openpage-covers'
    and lower(split_part(name, '.', -1)) in ('jpg', 'jpeg', 'png', 'webp', 'gif')
    and coalesce((metadata ->> 'mimetype'), '') in (
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif'
    )
    and coalesce((metadata ->> 'size')::bigint, 0) <= 5242880
  );

drop policy if exists authenticated_upload_openpage_covers
  on storage.objects;
create policy authenticated_upload_openpage_covers
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'openpage-covers'
    and lower(split_part(name, '.', -1)) in ('jpg', 'jpeg', 'png', 'webp', 'gif')
    and coalesce((metadata ->> 'mimetype'), '') in (
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif'
    )
    and coalesce((metadata ->> 'size')::bigint, 0) <= 5242880
  );
