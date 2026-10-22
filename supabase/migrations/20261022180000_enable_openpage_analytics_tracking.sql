create table if not exists public.openpage_page_views (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references public.openpage_articles(id) on delete cascade,
  visitor_id uuid not null,
  page_path text not null,
  created_at timestamptz not null default now()
);

alter table public.openpage_page_views
  add column if not exists id uuid default gen_random_uuid();

alter table public.openpage_page_views
  add column if not exists article_id uuid references public.openpage_articles(id) on delete cascade;

alter table public.openpage_page_views
  add column if not exists visitor_id uuid;

alter table public.openpage_page_views
  add column if not exists page_path text;

alter table public.openpage_page_views
  add column if not exists created_at timestamptz not null default now();

create table if not exists public.openpage_click_events (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references public.openpage_articles(id) on delete cascade,
  visitor_id uuid not null,
  event_name text not null,
  target text not null,
  page_path text not null,
  created_at timestamptz not null default now()
);

alter table public.openpage_click_events
  add column if not exists id uuid default gen_random_uuid();

alter table public.openpage_click_events
  add column if not exists article_id uuid references public.openpage_articles(id) on delete cascade;

alter table public.openpage_click_events
  add column if not exists visitor_id uuid;

alter table public.openpage_click_events
  add column if not exists event_name text not null default 'article_open';

alter table public.openpage_click_events
  add column if not exists target text not null default 'article';

alter table public.openpage_click_events
  add column if not exists page_path text;

alter table public.openpage_click_events
  add column if not exists created_at timestamptz not null default now();

alter table public.openpage_page_views enable row level security;
alter table public.openpage_click_events enable row level security;

grant usage on schema public to anon, authenticated;

grant insert (id, article_id, visitor_id, page_path, created_at)
  on public.openpage_page_views to anon, authenticated;
grant select on public.openpage_page_views to authenticated;

grant insert (
  id,
  article_id,
  visitor_id,
  event_name,
  target,
  page_path,
  created_at
)
  on public.openpage_click_events to anon, authenticated;
grant select on public.openpage_click_events to authenticated;

drop policy if exists anon_record_openpage_page_views
  on public.openpage_page_views;
create policy anon_record_openpage_page_views
  on public.openpage_page_views
  for insert to anon
  with check (
    visitor_id is not null
    and page_path like '/articles/%'
  );

drop policy if exists authenticated_record_openpage_page_views
  on public.openpage_page_views;
create policy authenticated_record_openpage_page_views
  on public.openpage_page_views
  for insert to authenticated
  with check (
    visitor_id is not null
    and page_path like '/articles/%'
  );

drop policy if exists admin_read_openpage_page_views
  on public.openpage_page_views;
create policy admin_read_openpage_page_views
  on public.openpage_page_views
  for select to authenticated
  using (
    (select public.is_openpage_admin())
    or exists (
      select 1
      from public.profiles
      where profiles.id = (select auth.uid())
        and profiles.role = 'admin'
    )
  );

drop policy if exists anon_record_openpage_click_events
  on public.openpage_click_events;
create policy anon_record_openpage_click_events
  on public.openpage_click_events
  for insert to anon
  with check (
    visitor_id is not null
    and event_name = 'article_open'
    and target = 'article'
    and page_path like '/articles/%'
  );

drop policy if exists authenticated_record_openpage_click_events
  on public.openpage_click_events;
create policy authenticated_record_openpage_click_events
  on public.openpage_click_events
  for insert to authenticated
  with check (
    visitor_id is not null
    and event_name = 'article_open'
    and target = 'article'
    and page_path like '/articles/%'
  );

drop policy if exists admin_read_openpage_click_events
  on public.openpage_click_events;
create policy admin_read_openpage_click_events
  on public.openpage_click_events
  for select to authenticated
  using (
    (select public.is_openpage_admin())
    or exists (
      select 1
      from public.profiles
      where profiles.id = (select auth.uid())
        and profiles.role = 'admin'
    )
  );

create index if not exists openpage_page_views_created_at_idx
  on public.openpage_page_views (created_at desc);
create index if not exists openpage_page_views_article_id_idx
  on public.openpage_page_views (article_id);
create index if not exists openpage_click_events_created_at_idx
  on public.openpage_click_events (created_at desc);
create index if not exists openpage_click_events_article_id_idx
  on public.openpage_click_events (article_id);

notify pgrst, 'reload schema';
