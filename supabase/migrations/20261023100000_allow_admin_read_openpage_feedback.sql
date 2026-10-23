grant select on public.openpage_feedback to authenticated;

drop policy if exists admin_read_openpage_feedback
  on public.openpage_feedback;
create policy admin_read_openpage_feedback
  on public.openpage_feedback
  for select
  to authenticated
  using (
    (select public.is_openpage_admin())
    or exists (
      select 1
      from public.profiles
      where profiles.id = (select auth.uid())
        and profiles.role = 'admin'
    )
  );

notify pgrst, 'reload schema';
