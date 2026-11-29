-- ACTIVE administrator registry, review transaction and immutable moderation audit.
-- This function intentionally runs as INVOKER; only the trusted service_role may execute it.

create table if not exists public.active_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'reviewer' check (role in ('owner','reviewer')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.active_admins enable row level security;
revoke all on public.active_admins from anon, authenticated;

create table if not exists public.active_admin_audit (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid not null references auth.users(id) on delete restrict,
  action text not null check (action in ('submission_reviewed','upload_rejected')),
  resource_id uuid not null,
  before_state jsonb not null,
  after_state jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.active_admin_audit enable row level security;
revoke all on public.active_admin_audit from anon, authenticated;

create or replace function public.active_admin_review_submission(
  p_actor_id uuid,
  p_submission_id uuid,
  p_status text,
  p_reviewer_notes text default null
) returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_before jsonb;
  v_after jsonb;
begin
  if not exists (
    select 1 from public.active_admins
    where user_id = p_actor_id and is_active = true
  ) then
    raise exception 'Administrator access denied';
  end if;
  if p_status not in ('under_review','approved','rejected') then
    raise exception 'Invalid review status';
  end if;
  select to_jsonb(s) into v_before
  from public.active_app_submissions s
  where s.id = p_submission_id
  for update;
  if v_before is null then
    raise exception 'Submission not found';
  end if;
  update public.active_app_submissions
  set status = p_status,
      reviewer_notes = nullif(left(coalesce(p_reviewer_notes,''),4000),''),
      reviewed_at = case when p_status in ('approved','rejected') then now() else null end
  where id = p_submission_id
  returning to_jsonb(active_app_submissions.*) into v_after;
  insert into public.active_admin_audit(actor_id,action,resource_id,before_state,after_state)
  values (p_actor_id,'submission_reviewed',p_submission_id,v_before,v_after);
  return v_after;
end;
$$;

revoke all on function public.active_admin_review_submission(uuid,uuid,text,text) from public, anon, authenticated;
grant execute on function public.active_admin_review_submission(uuid,uuid,text,text) to service_role;
