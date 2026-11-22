-- Eliana's weekly calendar (/admin/calendar). Admin-only, like the rest of coaching; no patient data lives here
-- (Ariel's patient calendar gets its own owner-only, encrypted tables later).
--
-- A recurring meeting is ONE series row; its weekly occurrences are computed in the browser, never stored.
-- An occurrence becomes a real row in coaching_appointments only when something about it is recorded
-- (held / cancelled / moved / summary), keyed by (series_id, original_date).
-- Dates and times are local Israel wall-clock values (date + time), deliberately not timestamptz.

create table if not exists public.coaching_appointment_series (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references public.coaching_clients(id) on delete cascade,
  title text,
  start_date date not null,              -- first occurrence; its weekday is the series weekday
  end_date date,                         -- last day an occurrence may fall on; null = open-ended
  start_time time not null,
  duration_min integer not null default 60 check (duration_min > 0 and duration_min <= 600),
  interval_weeks integer not null default 1 check (interval_weeks between 1 and 4),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (client_id is not null or nullif(btrim(title), '') is not null),
  check (end_date is null or end_date >= start_date)
);

create table if not exists public.coaching_appointments (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references public.coaching_clients(id) on delete cascade,
  title text,
  appt_date date not null,
  start_time time not null,
  duration_min integer not null default 60 check (duration_min > 0 and duration_min <= 600),
  series_id uuid references public.coaching_appointment_series(id) on delete set null,
  original_date date,                    -- for a series occurrence: the series date this row stands for
  status text not null default 'scheduled' check (status in ('scheduled', 'held', 'cancelled', 'no_show')),
  summary text,
  session_id uuid references public.coaching_sessions(id) on delete set null,  -- the coaching session it counts as
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (client_id is not null or nullif(btrim(title), '') is not null),
  check (series_id is null or original_date is not null),
  unique (series_id, original_date)
);

create index if not exists coaching_appointments_date_idx on public.coaching_appointments (appt_date);
create index if not exists coaching_appointments_client_idx on public.coaching_appointments (client_id);
create index if not exists coaching_appointment_series_client_idx on public.coaching_appointment_series (client_id);

alter table public.coaching_appointment_series enable row level security;
alter table public.coaching_appointments enable row level security;

drop policy if exists "Admins manage coaching appointment series" on public.coaching_appointment_series;
create policy "Admins manage coaching appointment series" on public.coaching_appointment_series
  for all using (public.has_role(auth.uid(), 'admin'::app_role))
  with check (public.has_role(auth.uid(), 'admin'::app_role));

drop policy if exists "Admins manage coaching appointments" on public.coaching_appointments;
create policy "Admins manage coaching appointments" on public.coaching_appointments
  for all using (public.has_role(auth.uid(), 'admin'::app_role))
  with check (public.has_role(auth.uid(), 'admin'::app_role));
