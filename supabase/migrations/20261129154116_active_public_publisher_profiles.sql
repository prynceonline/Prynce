ALTER TABLE public.active_developer_profiles
  ADD COLUMN IF NOT EXISTS public_contact_email text,
  ADD COLUMN IF NOT EXISTS support_url text;

CREATE OR REPLACE VIEW public.active_public_app_publishers
WITH (security_barrier = true)
AS
SELECT
  a.id AS app_id,
  p.display_name AS publisher_name,
  p.public_contact_email,
  p.website_url AS developer_website,
  p.support_url
FROM public.active_apps AS a
JOIN public.active_developer_profiles AS p
  ON p.user_id = a.developer_id
WHERE a.status = 'approved';

GRANT SELECT ON public.active_public_app_publishers TO anon, authenticated;

COMMENT ON VIEW public.active_public_app_publishers IS
  'Public publisher contact metadata for approved ACTIVE apps only; does not expose internal developer user IDs.';
