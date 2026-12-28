-- App 2: AI Career Coach Agent - Initial Schema, RLS & Private Storage
-- Every user-owned table has RLS enabled and scoped to auth.uid().

-- Helper trigger function for updated_at (SECURITY INVOKER)
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- 1. User Profiles
create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  education text not null default '',
  experience_level text not null default 'entry',
  skills text[] not null default '{}',
  target_role text not null default '',
  preferred_region text not null default '',
  weekly_hours integer not null default 5 check (weekly_hours >= 1 and weekly_hours <= 80),
  career_goals text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;

create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "profiles_insert_own" on public.profiles
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "profiles_delete_own" on public.profiles
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- 2. Conversations (Career Q&A)
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'New Career Chat',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_conversations_user_created
  on public.conversations (user_id, created_at desc);

create trigger set_conversations_updated_at
  before update on public.conversations
  for each row execute function public.set_updated_at();

alter table public.conversations enable row level security;

create policy "conversations_select_own" on public.conversations
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "conversations_insert_own" on public.conversations
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "conversations_update_own" on public.conversations
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "conversations_delete_own" on public.conversations
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- 3. Messages
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_messages_conversation_created
  on public.messages (conversation_id, created_at asc);

alter table public.messages enable row level security;

create policy "messages_select_own" on public.messages
  for select to authenticated
  using (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_id and c.user_id = (select auth.uid())
    )
  );

create policy "messages_insert_own" on public.messages
  for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_id and c.user_id = (select auth.uid())
    )
  );

create policy "messages_delete_own" on public.messages
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- 4. Resumes (Private Storage metadata)
create table if not exists public.resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  storage_path text not null unique,
  original_filename text not null,
  file_size_bytes integer not null check (file_size_bytes > 0 and file_size_bytes <= 5242880),
  page_count integer not null default 1,
  status text not null default 'uploaded' check (status in ('uploaded', 'analyzed', 'failed')),
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_resumes_user_created
  on public.resumes (user_id, created_at desc);

alter table public.resumes enable row level security;

create policy "resumes_select_own" on public.resumes
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "resumes_insert_own" on public.resumes
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "resumes_update_own" on public.resumes
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "resumes_delete_own" on public.resumes
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- 5. Resume Analyses
create table if not exists public.resume_analyses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  resume_id uuid not null references public.resumes(id) on delete cascade,
  target_role text not null default '',
  rubric_version text not null default 'v1',
  overall_score integer not null check (overall_score >= 0 and overall_score <= 100),
  summary text not null default '',
  section_scores jsonb not null default '[]'::jsonb,
  strengths jsonb not null default '[]'::jsonb,
  improvements jsonb not null default '[]'::jsonb,
  suggested_edits jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_resume_analyses_user_created
  on public.resume_analyses (user_id, created_at desc);

alter table public.resume_analyses enable row level security;

create policy "resume_analyses_select_own" on public.resume_analyses
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "resume_analyses_insert_own" on public.resume_analyses
  for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.resumes r
      where r.id = resume_id and r.user_id = (select auth.uid())
    )
  );

create policy "resume_analyses_delete_own" on public.resume_analyses
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- 6. Roadmaps
create table if not exists public.roadmaps (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text not null default '',
  duration_label text not null default '',
  target_role text not null,
  region text not null default '',
  experience_level text not null default 'entry',
  weekly_hours integer not null default 10,
  input_snapshot jsonb not null default '{}'::jsonb,
  milestones jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_roadmaps_user_created
  on public.roadmaps (user_id, created_at desc);

create trigger set_roadmaps_updated_at
  before update on public.roadmaps
  for each row execute function public.set_updated_at();

alter table public.roadmaps enable row level security;

create policy "roadmaps_select_own" on public.roadmaps
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "roadmaps_insert_own" on public.roadmaps
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "roadmaps_update_own" on public.roadmaps
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "roadmaps_delete_own" on public.roadmaps
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- 7. Cover Letters
create table if not exists public.cover_letters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  job_title text not null,
  company_name text not null default '',
  job_description text not null,
  tone text not null default 'professional',
  draft_content text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_cover_letters_user_created
  on public.cover_letters (user_id, created_at desc);

create trigger set_cover_letters_updated_at
  before update on public.cover_letters
  for each row execute function public.set_updated_at();

alter table public.cover_letters enable row level security;

create policy "cover_letters_select_own" on public.cover_letters
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "cover_letters_insert_own" on public.cover_letters
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "cover_letters_update_own" on public.cover_letters
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "cover_letters_delete_own" on public.cover_letters
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- 8. AI Usage Events (metadata only — never raw prompts or resumes)
create table if not exists public.ai_usage_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  feature text not null check (feature in ('chat', 'resume', 'roadmap', 'cover_letter')),
  model text not null,
  status text not null check (status in ('success', 'error', 'rate_limited')),
  latency_ms integer not null default 0,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_ai_usage_user_created
  on public.ai_usage_events (user_id, created_at desc);

alter table public.ai_usage_events enable row level security;

create policy "ai_usage_select_own" on public.ai_usage_events
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "ai_usage_insert_own" on public.ai_usage_events
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

-- 9. Private Storage Bucket for Resumes
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('resumes', 'resumes', false, 5242880, array['application/pdf'])
on conflict (id) do update
set public = false,
    file_size_limit = 5242880,
    allowed_mime_types = array['application/pdf'];

create policy "resumes_bucket_select_own" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'resumes'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

create policy "resumes_bucket_insert_own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'resumes'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

create policy "resumes_bucket_update_own" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'resumes'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  )
  with check (
    bucket_id = 'resumes'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

create policy "resumes_bucket_delete_own" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'resumes'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );
