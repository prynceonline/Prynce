-- ACTIVE: create a public catalogue listing atomically when an administrator approves a submission.
-- Submissions need a concise public summary before they can be approved.
alter table public.active_app_submissions
  add column if not exists summary text;

alter table public.active_app_submissions
  drop constraint if exists active_app_submissions_summary_check;

alter table public.active_app_submissions
  add constraint active_app_submissions_summary_check
  check (summary is null or char_length(summary) between 10 and 280);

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
  v_submission public.active_app_submissions%rowtype;
  v_slug text;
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

  select * into v_submission
  from public.active_app_submissions
  where id = p_submission_id
  for update;
  if not found then
    raise exception 'Submission not found';
  end if;
  v_before := to_jsonb(v_submission);

  if p_status = 'approved' and (
    v_submission.summary is null or char_length(btrim(v_submission.summary)) < 10
  ) then
    raise exception 'A public app summary of at least 10 characters is required before approval';
  end if;

  update public.active_app_submissions
  set status = p_status,
      reviewer_notes = nullif(left(coalesce(p_reviewer_notes,''),4000),''),
      reviewed_at = case when p_status in ('approved','rejected') then now() else null end
  where id = p_submission_id
  returning to_jsonb(active_app_submissions.*) into v_after;

  if p_status = 'approved' then
    v_slug := coalesce(
      nullif(left(trim(both '-' from regexp_replace(lower(v_submission.app_name), '[^a-z0-9]+', '-', 'g')), 50), ''),
      'app'
    ) || '-' || replace(v_submission.id::text, '-', '');

    insert into public.active_apps (
      slug,name,summary,description,category,website_url,developer_id,status
    ) values (
      v_slug,
      v_submission.app_name,
      btrim(v_submission.summary),
      coalesce(v_submission.notes,''),
      v_submission.category,
      v_submission.website_url,
      v_submission.developer_id,
      'approved'
    )
    on conflict (slug) do update
      set name = excluded.name,
          summary = excluded.summary,
          description = excluded.description,
          category = excluded.category,
          website_url = excluded.website_url,
          status = 'approved',
          updated_at = now()
      where public.active_apps.developer_id = excluded.developer_id;
  end if;

  insert into public.active_admin_audit(actor_id,actor_id_snapshot,action,resource_id,before_state,after_state)
  values (p_actor_id,p_actor_id,'submission_reviewed',p_submission_id,v_before,v_after);
  return v_after;
end;
$$;

revoke all on function public.active_admin_review_submission(uuid,uuid,text,text) from public, anon, authenticated;
grant execute on function public.active_admin_review_submission(uuid,uuid,text,text) to service_role;
