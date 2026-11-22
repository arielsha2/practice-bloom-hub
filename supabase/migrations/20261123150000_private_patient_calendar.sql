-- A private, end-to-end encrypted patient calendar (Ariel's). Every row belongs to ONE user (owner_id) and only
-- that user can read or write it: the policies check owner_id = auth.uid(), deliberately NOT has_role(admin),
-- so other admins (Eliana) cannot see these rows either. Writing additionally requires being an admin, so
-- ordinary site users cannot use the feature.
--
-- Patient names, phones, notes and meeting summaries are encrypted in the browser (AES-GCM) before they are
-- sent; the `enc*` columns hold only ciphertext. The data key is itself stored here only in wrapped form:
-- once under a key derived from the owner's encryption password (PBKDF2) and once under a recovery key the
-- owner keeps (sent to their own e-mail from their own mail client). Neither the password nor the recovery key
-- ever reaches the server. Dates, times and held/cancelled status are plaintext so the week grid can be drawn.

create table if not exists public.private_calendar_keys (
  owner_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  kdf_salt text not null,                 -- base64
  kdf_iterations integer not null check (kdf_iterations >= 100000),
  wrapped_key_password text not null,     -- base64(iv || AES-GCM wrapped data key)
  recovery_salt text not null,
  wrapped_key_recovery text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.private_patients (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  enc text not null,                      -- encrypted JSON: name, phone, notes
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.private_appointment_series (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  patient_id uuid not null references public.private_patients(id) on delete cascade,
  start_date date not null,
  end_date date,
  start_time time not null,
  duration_min integer not null default 50 check (duration_min > 0 and duration_min <= 600),
  interval_weeks integer not null default 1 check (interval_weeks between 1 and 4),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date is null or end_date >= start_date)
);

create table if not exists public.private_appointments (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  patient_id uuid not null references public.private_patients(id) on delete cascade,
  appt_date date not null,
  start_time time not null,
  duration_min integer not null default 50 check (duration_min > 0 and duration_min <= 600),
  series_id uuid references public.private_appointment_series(id) on delete set null,
  original_date date,
  status text not null default 'scheduled' check (status in ('scheduled', 'held', 'cancelled', 'no_show')),
  enc_summary text,                       -- encrypted meeting summary
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (series_id is null or original_date is not null),
  unique (series_id, original_date)
);

create index if not exists private_patients_owner_idx on public.private_patients (owner_id);
create index if not exists private_appointment_series_owner_idx on public.private_appointment_series (owner_id);
create index if not exists private_appointments_owner_date_idx on public.private_appointments (owner_id, appt_date);

alter table public.private_calendar_keys enable row level security;
alter table public.private_patients enable row level security;
alter table public.private_appointment_series enable row level security;
alter table public.private_appointments enable row level security;

drop policy if exists "Owner only" on public.private_calendar_keys;
create policy "Owner only" on public.private_calendar_keys
  for all using (owner_id = auth.uid())
  with check (owner_id = auth.uid() and public.has_role(auth.uid(), 'admin'::app_role));

drop policy if exists "Owner only" on public.private_patients;
create policy "Owner only" on public.private_patients
  for all using (owner_id = auth.uid())
  with check (owner_id = auth.uid() and public.has_role(auth.uid(), 'admin'::app_role));

drop policy if exists "Owner only" on public.private_appointment_series;
create policy "Owner only" on public.private_appointment_series
  for all using (owner_id = auth.uid())
  with check (owner_id = auth.uid() and public.has_role(auth.uid(), 'admin'::app_role));

drop policy if exists "Owner only" on public.private_appointments;
create policy "Owner only" on public.private_appointments
  for all using (owner_id = auth.uid())
  with check (owner_id = auth.uid() and public.has_role(auth.uid(), 'admin'::app_role));
