-- Add indexes for frequently joined foreign-key columns.
-- These indexes are additive and preserve existing rows and access policies.

create index if not exists active_admin_audit_actor_id_idx
  on public.active_admin_audit (actor_id);

create index if not exists active_app_uploads_developer_id_idx
  on public.active_app_uploads (developer_id);

create index if not exists active_app_uploads_submission_id_idx
  on public.active_app_uploads (submission_id);
