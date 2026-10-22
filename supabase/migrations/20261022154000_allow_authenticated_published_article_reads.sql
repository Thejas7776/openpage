grant select on public.openpage_articles to authenticated;

drop policy if exists authenticated_read_published_openpage_articles
  on public.openpage_articles;

create policy authenticated_read_published_openpage_articles
  on public.openpage_articles
  for select
  to authenticated
  using (status = 'published');
