-- ACTIVE catalogue search: native PostgreSQL full-text search, no external search service.
-- Public results remain restricted by the existing active_apps RLS policies.
create index if not exists active_apps_search_fts_idx
on public.active_apps
using gin (
  (
    setweight(to_tsvector('simple', coalesce(name, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(category, '')), 'B') ||
    setweight(to_tsvector('simple', coalesce(summary, '')), 'B') ||
    setweight(to_tsvector('simple', coalesce(description, '')), 'C')
  )
);

create or replace function public.active_search_catalogue(
  search_query text,
  category_filter text default null,
  result_limit integer default 30
)
returns table (
  id uuid,
  slug text,
  name text,
  summary text,
  description text,
  category text,
  icon_url text,
  website_url text,
  status text,
  rank real
)
language plpgsql
stable
security invoker
set search_path = public, pg_temp
as $function$
declare
  parsed_query tsquery;
  safe_limit integer := greatest(1, least(coalesce(result_limit, 30), 100));
begin
  if nullif(btrim(search_query), '') is null then
    return query
      select a.id, a.slug, a.name, a.summary, a.description, a.category,
             a.icon_url, a.website_url, a.status, 0::real
      from public.active_apps as a
      where a.status = 'approved'
        and (nullif(btrim(category_filter), '') is null or lower(a.category) = lower(btrim(category_filter)))
      order by a.name asc
      limit safe_limit;
    return;
  end if;

  parsed_query := websearch_to_tsquery('simple', btrim(search_query));
  if numnode(parsed_query) = 0 then
    return;
  end if;

  return query
    select a.id, a.slug, a.name, a.summary, a.description, a.category,
           a.icon_url, a.website_url, a.status,
           ts_rank(
             setweight(to_tsvector('simple', coalesce(a.name, '')), 'A') ||
             setweight(to_tsvector('simple', coalesce(a.category, '')), 'B') ||
             setweight(to_tsvector('simple', coalesce(a.summary, '')), 'B') ||
             setweight(to_tsvector('simple', coalesce(a.description, '')), 'C'),
             parsed_query
           )::real as rank
    from public.active_apps as a
    where a.status = 'approved'
      and (nullif(btrim(category_filter), '') is null or lower(a.category) = lower(btrim(category_filter)))
      and (
        setweight(to_tsvector('simple', coalesce(a.name, '')), 'A') ||
        setweight(to_tsvector('simple', coalesce(a.category, '')), 'B') ||
        setweight(to_tsvector('simple', coalesce(a.summary, '')), 'B') ||
        setweight(to_tsvector('simple', coalesce(a.description, '')), 'C')
      ) @@ parsed_query
    order by rank desc, a.name asc
    limit safe_limit;
end;
$function$;

revoke all on function public.active_search_catalogue(text, text, integer) from public;
grant execute on function public.active_search_catalogue(text, text, integer) to anon, authenticated;
