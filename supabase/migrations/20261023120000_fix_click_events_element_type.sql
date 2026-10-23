alter table public.openpage_click_events
  add column if not exists element_type text;

update public.openpage_click_events
set element_type = 'article'
where element_type is null;

alter table public.openpage_click_events
  alter column element_type set default 'article',
  alter column element_type set not null;

grant insert (element_type)
  on public.openpage_click_events to anon, authenticated;

notify pgrst, 'reload schema';
