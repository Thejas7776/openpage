create or replace function public.publish_openpage_article(
  p_author_name text,
  p_title text,
  p_slug text,
  p_description text,
  p_category text,
  p_content text,
  p_cover_image_url text
)
returns text
language plpgsql
security definer
set search_path = pg_catalog, public
as $function$
begin
  if p_author_name is null
    or p_title is null
    or p_slug is null
    or p_category is null
    or p_content is null
    or char_length(btrim(p_author_name)) not between 1 and 80
    or char_length(btrim(p_title)) not between 1 and 200
    or char_length(coalesce(p_description, '')) > 500
    or char_length(btrim(p_category)) not between 1 and 100
    or char_length(btrim(p_content)) not between 1 and 20000
    or char_length(p_slug) not between 1 and 160
    or (
      p_cover_image_url is not null
      and p_cover_image_url !~ '^https://'
    )
  then
    raise exception 'Invalid article fields'
      using errcode = '22023';
  end if;

  insert into public.openpage_articles (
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
  values (
    btrim(p_title),
    p_slug,
    nullif(btrim(coalesce(p_description, '')), ''),
    btrim(p_category),
    btrim(p_content),
    p_cover_image_url,
    'published',
    null,
    btrim(p_author_name),
    now()
  );

  return p_slug;
end;
$function$;

revoke all on function public.publish_openpage_article(
  text,
  text,
  text,
  text,
  text,
  text,
  text
) from public;

grant execute on function public.publish_openpage_article(
  text,
  text,
  text,
  text,
  text,
  text,
  text
) to anon;

notify pgrst, 'reload schema';
