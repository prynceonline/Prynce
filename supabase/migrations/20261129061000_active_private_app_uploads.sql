-- ACTIVE private Android release uploads
-- Private bucket: uploaded APKs are inaccessible without an authenticated, owner-scoped request.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('active-app-releases','active-app-releases',false,104857600,array['application/vnd.android.package-archive'])
on conflict (id) do update
set public=false,file_size_limit=104857600,allowed_mime_types=array['application/vnd.android.package-archive'];

create table if not exists public.active_app_uploads (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.active_app_submissions(id) on delete cascade,
  developer_id uuid not null references auth.users(id) on delete cascade,
  storage_path text not null unique,
  original_file_name text not null,
  file_size_bytes bigint not null check (file_size_bytes > 0 and file_size_bytes <= 104857600),
  mime_type text not null check (mime_type = 'application/vnd.android.package-archive'),
  sha256 text check (sha256 is null or sha256 ~ '^[a-fA-F0-9]{64}$'),
  status text not null default 'pending' check (status in ('pending','verified','rejected')),
  created_at timestamptz not null default now(),
  verified_at timestamptz
);

alter table public.active_app_uploads enable row level security;

drop policy if exists "Developers read own ACTIVE uploads" on public.active_app_uploads;
create policy "Developers read own ACTIVE uploads"
on public.active_app_uploads for select to authenticated
using ((select auth.uid()) = developer_id);

drop policy if exists "Developers register own ACTIVE uploads" on public.active_app_uploads;
create policy "Developers register own ACTIVE uploads"
on public.active_app_uploads for insert to authenticated
with check (
  (select auth.uid()) = developer_id
  and exists (
    select 1 from public.active_app_submissions s
    where s.id = submission_id and s.developer_id = (select auth.uid())
  )
  and split_part(storage_path,'/',1) = (select auth.uid())::text
);

grant select,insert on public.active_app_uploads to authenticated;

drop policy if exists "ACTIVE developers upload APKs to own folder" on storage.objects;
create policy "ACTIVE developers upload APKs to own folder"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'active-app-releases'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "ACTIVE developers read own uploaded APKs" on storage.objects;
create policy "ACTIVE developers read own uploaded APKs"
on storage.objects for select to authenticated
using (
  bucket_id = 'active-app-releases'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
