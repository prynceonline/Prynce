-- ACTIVE APK verification evidence ledger.
-- Automated checks are evidence only; they do not approve or publish releases.
create table if not exists public.active_app_upload_verification_runs (
  id uuid primary key default gen_random_uuid(),
  upload_id uuid not null references public.active_app_uploads(id) on delete cascade,
  result text not null check (result in ('passed_checks','failed_checks')),
  package_id text,
  version_code text,
  version_name text,
  file_size_bytes bigint,
  sha256 text check (sha256 is null or sha256 ~ '^[a-fA-F0-9]{64}$'),
  signer_certificate_sha256 text check (signer_certificate_sha256 is null or signer_certificate_sha256 ~ '^[a-fA-F0-9]{64}$'),
  report jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists active_app_upload_verification_runs_upload_created_idx
  on public.active_app_upload_verification_runs(upload_id, created_at desc);
alter table public.active_app_upload_verification_runs enable row level security;
revoke all on public.active_app_upload_verification_runs from anon, authenticated;
grant select on public.active_app_upload_verification_runs to service_role;
grant insert on public.active_app_upload_verification_runs to service_role;
