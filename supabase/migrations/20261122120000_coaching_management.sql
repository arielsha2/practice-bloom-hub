-- Eliana's private 1:1 coaching records (ליווי אישי): the therapists she coaches, their punch cards (כרטיסיות),
-- sessions, payments, tasks and clinic-status snapshots. ADMIN ONLY: every table is locked to has_role(admin) for
-- every operation, so the data is unreachable even to someone who knows the page address.
-- Privacy rule for the free-text fields: no names or identifying details of the therapists' own patients.
--
-- "Sessions left on a card" is never stored: it is computed as sessions_included minus the card's sessions whose
-- status is 'held' (a cancelled session does not count, by the user's decision of 2026-11-22).

create table if not exists public.coaching_clients (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text,
  email text,
  profession text,
  city text,
  user_id uuid,                      -- their TherapyKeys account, when they have one (optional)
  status text not null default 'active' check (status in ('active', 'paused', 'ended')),
  source text,                       -- how they came (challenge, diagnosis, referral, ...)
  drive_folder_url text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.coaching_packages (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.coaching_clients(id) on delete cascade,
  title text not null default 'כרטיסיה',
  sessions_included integer not null check (sessions_included > 0),
  total_price numeric(10,2),
  currency text not null default 'ILS',
  start_date date,
  status text not null default 'active' check (status in ('active', 'ended')),
  -- what was decided when the card neared its end; null = not decided yet (keeps the reminder showing)
  end_decision text check (end_decision in ('renew', 'end', 'other')),
  end_decision_note text,
  created_at timestamptz not null default now()
);

create table if not exists public.coaching_sessions (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.coaching_clients(id) on delete cascade,
  package_id uuid references public.coaching_packages(id) on delete set null,
  session_date date not null,
  status text not null default 'held' check (status in ('held', 'cancelled')),
  recorded boolean not null default false,
  uploaded_to_drive boolean not null default false,
  recording_url text,
  main_topics text,
  insights text,
  created_at timestamptz not null default now()
);

create table if not exists public.coaching_payments (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.coaching_clients(id) on delete cascade,
  package_id uuid references public.coaching_packages(id) on delete set null,
  amount numeric(10,2) not null,
  currency text not null default 'ILS',
  method text,                       -- bank_transfer / grow / paypal / bit / cash / check / other
  status text not null default 'pending' check (status in ('paid', 'pending')),
  due_date date,
  paid_date date,
  note text,
  created_at timestamptz not null default now()
);

create table if not exists public.coaching_tasks (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.coaching_clients(id) on delete cascade,
  session_id uuid references public.coaching_sessions(id) on delete set null,
  title text not null,
  due_date date,
  done boolean not null default false,
  done_at timestamptz,
  note text,
  created_at timestamptz not null default now()
);

create table if not exists public.coaching_clinic_snapshots (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.coaching_clients(id) on delete cascade,
  snapshot_date date not null default current_date,
  weekly_clients integer,
  session_fee numeric(10,2),
  niche text,
  referral_sources text,
  main_blocker text,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists coaching_packages_client_idx on public.coaching_packages(client_id);
create index if not exists coaching_sessions_client_idx on public.coaching_sessions(client_id);
create index if not exists coaching_sessions_package_idx on public.coaching_sessions(package_id);
create index if not exists coaching_payments_client_idx on public.coaching_payments(client_id);
create index if not exists coaching_tasks_client_idx on public.coaching_tasks(client_id);
create index if not exists coaching_clinic_snapshots_client_idx on public.coaching_clinic_snapshots(client_id);

alter table public.coaching_clients enable row level security;
alter table public.coaching_packages enable row level security;
alter table public.coaching_sessions enable row level security;
alter table public.coaching_payments enable row level security;
alter table public.coaching_tasks enable row level security;
alter table public.coaching_clinic_snapshots enable row level security;

create policy "Admins manage coaching clients" on public.coaching_clients for all
  using (has_role(auth.uid(), 'admin'::app_role)) with check (has_role(auth.uid(), 'admin'::app_role));
create policy "Admins manage coaching packages" on public.coaching_packages for all
  using (has_role(auth.uid(), 'admin'::app_role)) with check (has_role(auth.uid(), 'admin'::app_role));
create policy "Admins manage coaching sessions" on public.coaching_sessions for all
  using (has_role(auth.uid(), 'admin'::app_role)) with check (has_role(auth.uid(), 'admin'::app_role));
create policy "Admins manage coaching payments" on public.coaching_payments for all
  using (has_role(auth.uid(), 'admin'::app_role)) with check (has_role(auth.uid(), 'admin'::app_role));
create policy "Admins manage coaching tasks" on public.coaching_tasks for all
  using (has_role(auth.uid(), 'admin'::app_role)) with check (has_role(auth.uid(), 'admin'::app_role));
create policy "Admins manage coaching clinic snapshots" on public.coaching_clinic_snapshots for all
  using (has_role(auth.uid(), 'admin'::app_role)) with check (has_role(auth.uid(), 'admin'::app_role));
