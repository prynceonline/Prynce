-- Account deletion keeps a non-identifying audit snapshot for moderation history.
alter table public.active_admin_audit
  add column if not exists actor_id_snapshot uuid;

update public.active_admin_audit
set actor_id_snapshot = actor_id
where actor_id_snapshot is null;

alter table public.active_admin_audit
  alter column actor_id drop not null;

alter table public.active_admin_audit
  drop constraint if exists active_admin_audit_actor_id_fkey;

alter table public.active_admin_audit
  add constraint active_admin_audit_actor_id_fkey
  foreign key (actor_id) references auth.users(id) on delete set null;

alter table public.active_admin_audit
  alter column actor_id_snapshot set not null;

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
  insert into public.active_admin_audit(actor_id,actor_id_snapshot,action,resource_id,before_state,after_state)
  values (p_actor_id,p_actor_id,'submission_reviewed',p_submission_id,v_before,v_after);
  return v_after;
end;
$$;

revoke all on function public.active_admin_review_submission(uuid,uuid,text,text) from public, anon, authenticated;
grant execute on function public.active_admin_review_submission(uuid,uuid,text,text) to service_role;
