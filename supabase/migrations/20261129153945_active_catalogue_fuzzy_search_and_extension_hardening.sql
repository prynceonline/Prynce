CREATE SCHEMA IF NOT EXISTS extensions;
-- pg_trgm is not guaranteed to be pre-enabled on a fresh Supabase project.
-- Install it in the intended schema when absent; if it already exists elsewhere,
-- move the existing extension without dropping dependent objects.
CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA extensions;
ALTER EXTENSION pg_trgm SET SCHEMA extensions;

CREATE INDEX IF NOT EXISTS active_apps_name_trgm_idx
  ON public.active_apps USING gin (lower(name) extensions.gin_trgm_ops)
  WHERE status = 'approved';

CREATE INDEX IF NOT EXISTS active_apps_summary_trgm_idx
  ON public.active_apps USING gin (lower(summary) extensions.gin_trgm_ops)
  WHERE status = 'approved';

CREATE INDEX IF NOT EXISTS active_apps_category_trgm_idx
  ON public.active_apps USING gin (lower(category) extensions.gin_trgm_ops)
  WHERE status = 'approved';

CREATE OR REPLACE FUNCTION public.active_search_catalogue(
  search_query text,
  category_filter text DEFAULT NULL::text,
  result_limit integer DEFAULT 30
)
RETURNS TABLE(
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
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path TO public, pg_temp
AS $function$
DECLARE
  normalized_query text := left(lower(btrim(coalesce(search_query, ''))), 200);
  parsed_query tsquery;
  safe_limit integer := greatest(1, least(coalesce(result_limit, 30), 100));
BEGIN
  IF normalized_query = '' THEN
    RETURN QUERY
      SELECT a.id, a.slug, a.name, a.summary, a.description, a.category,
             a.icon_url, a.website_url, a.status, 0::real
      FROM public.active_apps AS a
      WHERE a.status = 'approved'
        AND (nullif(btrim(category_filter), '') IS NULL
             OR lower(a.category) = lower(btrim(category_filter)))
      ORDER BY a.name ASC
      LIMIT safe_limit;
    RETURN;
  END IF;

  parsed_query := websearch_to_tsquery('simple', normalized_query);

  RETURN QUERY
    SELECT
      a.id, a.slug, a.name, a.summary, a.description, a.category,
      a.icon_url, a.website_url, a.status,
      (
        CASE WHEN numnode(parsed_query) > 0 THEN
          ts_rank(
            setweight(to_tsvector('simple', coalesce(a.name, '')), 'A') ||
            setweight(to_tsvector('simple', coalesce(a.category, '')), 'B') ||
            setweight(to_tsvector('simple', coalesce(a.summary, '')), 'B') ||
            setweight(to_tsvector('simple', coalesce(a.description, '')), 'C'),
            parsed_query
          )
        ELSE 0::real END
        +
        greatest(
          extensions.similarity(lower(coalesce(a.name, '')), normalized_query),
          extensions.word_similarity(normalized_query, lower(coalesce(a.name, ''))) * 0.85,
          extensions.word_similarity(normalized_query, lower(coalesce(a.summary, ''))) * 0.55,
          extensions.similarity(lower(coalesce(a.category, '')), normalized_query) * 0.75
        ) * 0.25
      )::real AS rank
    FROM public.active_apps AS a
    WHERE a.status = 'approved'
      AND (nullif(btrim(category_filter), '') IS NULL
           OR lower(a.category) = lower(btrim(category_filter)))
      AND (
        (numnode(parsed_query) > 0 AND (
          setweight(to_tsvector('simple', coalesce(a.name, '')), 'A') ||
          setweight(to_tsvector('simple', coalesce(a.category, '')), 'B') ||
          setweight(to_tsvector('simple', coalesce(a.summary, '')), 'B') ||
          setweight(to_tsvector('simple', coalesce(a.description, '')), 'C')
        ) @@ parsed_query)
        OR lower(a.name) OPERATOR(extensions.%) normalized_query
        OR lower(a.summary) OPERATOR(extensions.%) normalized_query
        OR lower(a.category) OPERATOR(extensions.%) normalized_query
        OR extensions.word_similarity(normalized_query, lower(coalesce(a.name, ''))) >= 0.45
        OR extensions.word_similarity(normalized_query, lower(coalesce(a.summary, ''))) >= 0.4
      )
    ORDER BY rank DESC, a.name ASC
    LIMIT safe_limit;
END;
$function$;
