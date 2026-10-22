alter table public.openpage_feedback
  add column if not exists id uuid default gen_random_uuid();

alter table public.openpage_feedback
  add column if not exists article_id uuid;

alter table public.openpage_feedback
  add column if not exists reader_name text;

alter table public.openpage_feedback
  add column if not exists reader_email text;

alter table public.openpage_feedback
  add column if not exists rating integer not null default 5;

alter table public.openpage_feedback
  add column if not exists feedback text;

alter table public.openpage_feedback
  add column if not exists message text;

alter table public.openpage_feedback
  add column if not exists email_status text not null default 'pending';

alter table public.openpage_feedback
  alter column article_id drop not null;

alter table public.openpage_feedback enable row level security;

grant usage on schema public to anon;

drop policy if exists anon_submit_openpage_feedback
  on public.openpage_feedback;

create policy anon_submit_openpage_feedback
  on public.openpage_feedback
  for insert
  to anon
  with check (
    char_length(btrim(reader_name)) between 1 and 100
    and char_length(btrim(reader_email)) between 3 and 254
    and rating between 1 and 5
    and char_length(btrim(feedback)) between 3 and 2000
    and char_length(btrim(message)) between 3 and 2000
    and email_status = 'pending'
  );

grant insert (
  id,
  article_id,
  reader_name,
  reader_email,
  rating,
  feedback,
  message,
  email_status
)
on public.openpage_feedback
to anon;

notify pgrst, 'reload schema';
