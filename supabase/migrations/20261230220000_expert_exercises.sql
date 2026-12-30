-- Exercises of the "המומחים" program. Run after 20261230200000_expert_lessons.sql. Safe to run more than once.
-- Who sees an exercise: the member who wrote it, and the reviewer (Eliana) once it was sent. NOT every admin, on purpose:
-- the reviewer is a row in expert_reviewers, so a bare has_role(admin) must never be added to these policies.

create table if not exists public.expert_reviewers (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.expert_reviewers enable row level security;
revoke all on public.expert_reviewers from anon, authenticated;  -- filled only from the SQL editor

create or replace function public.is_expert_reviewer()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.expert_reviewers where user_id = auth.uid())
$$;
revoke all on function public.is_expert_reviewer() from public, anon;
grant execute on function public.is_expert_reviewer() to authenticated;

create table if not exists public.expert_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  lesson_id uuid not null references public.expert_lessons(id) on delete restrict,
  -- the wording of the task when it was answered, so editing the lesson never detaches an answer from its question
  task text not null check (char_length(task) between 1 and 600),
  answer text not null default '' check (char_length(answer) <= 20000),
  -- [{"path": "<user id>/<uuid>.<ext>", "name": "...", "size": bytes}]
  files jsonb not null default '[]'::jsonb check (jsonb_typeof(files) = 'array' and jsonb_array_length(files) <= 5),
  submitted_at timestamptz,          -- null = a draft, which only its writer sees
  created_at timestamptz not null default now(),
  unique (user_id, lesson_id, task)
);

create table if not exists public.expert_feedback (
  submission_id uuid primary key references public.expert_submissions(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 10000),
  updated_at timestamptz not null default now()
);

alter table public.expert_submissions enable row level security;
alter table public.expert_feedback enable row level security;
revoke all on public.expert_submissions, public.expert_feedback from anon;
grant select, insert, update, delete on public.expert_submissions, public.expert_feedback to authenticated;

drop policy if exists "Members read their own exercises" on public.expert_submissions;
create policy "Members read their own exercises" on public.expert_submissions
  for select to authenticated using (user_id = auth.uid());
drop policy if exists "Reviewer reads sent exercises" on public.expert_submissions;
create policy "Reviewer reads sent exercises" on public.expert_submissions
  for select to authenticated using (submitted_at is not null and public.is_expert_reviewer());
drop policy if exists "Members write their own exercises" on public.expert_submissions;
create policy "Members write their own exercises" on public.expert_submissions
  for insert to authenticated
  with check (user_id = auth.uid() and public.is_enrolled_in_course(auth.uid(), 'hamumchim'));
drop policy if exists "Members update their own exercises" on public.expert_submissions;
create policy "Members update their own exercises" on public.expert_submissions
  for update to authenticated using (user_id = auth.uid())
  with check (user_id = auth.uid() and public.is_enrolled_in_course(auth.uid(), 'hamumchim'));
drop policy if exists "Members delete their own exercises" on public.expert_submissions;
create policy "Members delete their own exercises" on public.expert_submissions
  for delete to authenticated using (user_id = auth.uid());

drop policy if exists "Members read feedback on their exercises" on public.expert_feedback;
create policy "Members read feedback on their exercises" on public.expert_feedback
  for select to authenticated
  using (exists (select 1 from public.expert_submissions s where s.id = submission_id and s.user_id = auth.uid()));
drop policy if exists "Reviewer manages feedback" on public.expert_feedback;
create policy "Reviewer manages feedback" on public.expert_feedback
  for all to authenticated using (public.is_expert_reviewer()) with check (public.is_expert_reviewer());

-- Attached files: a private bucket, documents and pictures up to 10MB
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('expert-exercises', 'expert-exercises', false, 10485760, array[
  'application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Expert exercises: owner uploads" on storage.objects;
create policy "Expert exercises: owner uploads" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'expert-exercises' and (storage.foldername(name))[1] = auth.uid()::text
    and public.is_enrolled_in_course(auth.uid(), 'hamumchim'));
drop policy if exists "Expert exercises: owner reads" on storage.objects;
create policy "Expert exercises: owner reads" on storage.objects
  for select to authenticated
  using (bucket_id = 'expert-exercises' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "Expert exercises: owner deletes" on storage.objects;
create policy "Expert exercises: owner deletes" on storage.objects
  for delete to authenticated
  using (bucket_id = 'expert-exercises' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "Expert exercises: reviewer reads sent files" on storage.objects;
create policy "Expert exercises: reviewer reads sent files" on storage.objects
  for select to authenticated
  using (bucket_id = 'expert-exercises' and public.is_expert_reviewer() and exists (
    select 1 from public.expert_submissions s
    where s.submitted_at is not null
      and s.user_id::text = (storage.foldername(name))[1]
      and s.files @> jsonb_build_array(jsonb_build_object('path', storage.objects.name))));

-- The reviewer is added once, by hand, with the e-mail she signs in with (not kept here: this repository is public):
--   insert into public.expert_reviewers (user_id) select id from auth.users where lower(email) = lower('<e-mail>')
--   on conflict do nothing;
