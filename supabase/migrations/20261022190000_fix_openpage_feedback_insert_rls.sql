grant usage on schema public to anon, authenticated;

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
to anon, authenticated;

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

drop policy if exists authenticated_submit_openpage_feedback
  on public.openpage_feedback;
create policy authenticated_submit_openpage_feedback
  on public.openpage_feedback
  for insert
  to authenticated
  with check (
    char_length(btrim(reader_name)) between 1 and 100
    and char_length(btrim(reader_email)) between 3 and 254
    and rating between 1 and 5
    and char_length(btrim(feedback)) between 3 and 2000
    and char_length(btrim(message)) between 3 and 2000
    and email_status = 'pending'
  );

notify pgrst, 'reload schema';
