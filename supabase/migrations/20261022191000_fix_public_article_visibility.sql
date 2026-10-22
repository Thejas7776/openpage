grant usage on schema public to anon, authenticated;
grant select on public.openpage_articles to anon, authenticated;
grant insert (
  title,
  slug,
  description,
  category,
  content,
  cover_image_url,
  status,
  author_id,
  author_name,
  published_at
)
on public.openpage_articles
to anon, authenticated;

drop policy if exists anon_read_published_openpage_articles
  on public.openpage_articles;
drop policy if exists authenticated_read_published_openpage_articles
  on public.openpage_articles;
drop policy if exists public_read_published_openpage_articles
  on public.openpage_articles;

create policy public_read_published_openpage_articles
  on public.openpage_articles
  for select
  to anon, authenticated
  using (status = 'published');

drop policy if exists anon_publish_openpage_articles
  on public.openpage_articles;
create policy anon_publish_openpage_articles
  on public.openpage_articles
  for insert
  to anon
  with check (
    status = 'published'
    and author_id is null
    and author_name is not null
    and char_length(btrim(author_name)) between 1 and 80
    and char_length(btrim(title)) between 1 and 200
    and char_length(coalesce(description, '')) <= 500
    and char_length(btrim(category)) between 1 and 100
    and char_length(btrim(content)) between 1 and 20000
    and char_length(slug) between 1 and 160
    and (
      cover_image_url is null
      or cover_image_url ~ '^https://'
    )
  );

drop policy if exists authenticated_publish_openpage_articles
  on public.openpage_articles;
create policy authenticated_publish_openpage_articles
  on public.openpage_articles
  for insert
  to authenticated
  with check (
    status = 'published'
    and (author_id is null or author_id = (select auth.uid()))
    and author_name is not null
    and char_length(btrim(author_name)) between 1 and 80
    and char_length(btrim(title)) between 1 and 200
    and char_length(coalesce(description, '')) <= 500
    and char_length(btrim(category)) between 1 and 100
    and char_length(btrim(content)) between 1 and 20000
    and char_length(slug) between 1 and 160
    and (
      cover_image_url is null
      or cover_image_url ~ '^https://'
    )
  );

notify pgrst, 'reload schema';
