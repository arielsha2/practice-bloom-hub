-- How visitors use the webinar replay page (/webinarDec26/replay) and the Experts sales page (/hamumchim):
-- who came, which replay chapters they clicked, how long each part of the page was on screen, which FAQ questions
-- they opened, which buttons they pressed. Read by the admin page /admin/webinar-stats.
--
-- One row per event. `visitor_id` is a random id kept in the visitor's localStorage (same origin for both pages), so
-- one person's replay visit and sales-page visit share it. A visitor becomes a known person only when they are
-- signed in (`user_id`, which must be their own) or when they leave their e-mail in the sales-page form
-- (an `identify` row carrying `email`). Nothing else personal is stored.
--
-- Anyone may INSERT (the pages are public and write directly through the REST API); only admins may read.

create table if not exists public.page_engagement (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  page text not null check (page in ('webinar_replay', 'experts_sales')),
  visitor_id text not null check (length(visitor_id) between 8 and 64),
  event text not null check (event in ('view', 'section_time', 'chapter_click', 'cta_click', 'play_click',
                                       'testimonial_play', 'faq_open', 'identify')),
  detail text check (length(detail) <= 80),
  seconds integer check (seconds between 0 and 86400),
  src text check (length(src) <= 80),
  device text check (device in ('mobile', 'desktop')),
  user_id uuid,
  email text check (length(email) <= 200)
);

create index if not exists page_engagement_page_created_idx on public.page_engagement (page, created_at);
create index if not exists page_engagement_visitor_idx on public.page_engagement (visitor_id);

alter table public.page_engagement enable row level security;

drop policy if exists "Anyone can log page engagement" on public.page_engagement;
create policy "Anyone can log page engagement" on public.page_engagement
  for insert to anon, authenticated
  with check (user_id is null or user_id = auth.uid());

drop policy if exists "Admins read page engagement" on public.page_engagement;
create policy "Admins read page engagement" on public.page_engagement
  for select to authenticated
  using (has_role(auth.uid(), 'admin'::app_role));
