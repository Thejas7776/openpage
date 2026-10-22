alter table public.openpage_articles
  add column if not exists description text;

alter table public.openpage_articles
  add column if not exists cover_image_url text;

alter table public.openpage_articles
  add column if not exists status text not null default 'draft';

alter table public.openpage_articles
  add column if not exists published_at timestamptz;

alter table public.openpage_articles
  add column if not exists created_at timestamptz not null default now();

alter table public.openpage_articles
  add column if not exists author_id uuid references auth.users(id) on delete set null;

alter table public.openpage_articles
  add column if not exists author_name text;

alter table public.openpage_articles
  alter column author_id drop not null;

alter table public.openpage_articles enable row level security;

grant usage on schema public to anon;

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

drop policy if exists anon_read_published_openpage_articles
  on public.openpage_articles;

create policy anon_read_published_openpage_articles
  on public.openpage_articles
  for select
  to anon
  using (status = 'published');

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
to anon;

grant select on public.openpage_articles to anon;

notify pgrst, 'reload schema';
