-- ============================================================
-- EVENTO — Supabase database setup
-- Run this ONCE in: Supabase dashboard → SQL Editor → New query
-- → paste everything below → click RUN
-- ============================================================

-- 1. PROFILES (extra info for each logged-in user: username, role, dept)
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  role text not null default 'participant',   -- 'host' | 'moderator' | 'participant'
  dept text,
  created_at timestamptz default now()
);

-- 2. DEPARTMENTS
create table departments (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  head text,
  points int default 0
);

-- 3. EVENTS
create table events (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text,
  dept text,
  head text,
  date date,
  time time,
  venue text,
  fee int default 0,
  max_teams int,
  team_event boolean default true,
  rules text,
  code text,
  status text default 'upcoming',        -- 'upcoming' | 'live' | 'completed'
  current_round text default 'registered', -- 'registered' | 'quarter' | 'semi' | 'final'
  winner_team text,
  team_count int default 0
);

-- 4. TEAMS (registrations for each event)
create table teams (
  id uuid primary key default gen_random_uuid(),
  event_id uuid references events(id) on delete cascade,
  team_name text not null,
  members text[],
  code text,
  leader_id uuid references auth.users(id),
  round text default 'registered',
  points int default 0,
  created_at timestamptz default now()
);

-- 5. NEWS
create table news (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  content text,
  image_url text,
  date timestamptz default now()
);

-- 6. GALLERY (memories / award photos)
create table gallery (
  id uuid primary key default gen_random_uuid(),
  image_url text not null,
  caption text,
  date timestamptz default now()
);

-- ============================================================
-- SECURITY (Row Level Security) — everyone can read,
-- only signed-in users can write, hosts/moderators manage content
-- ============================================================

alter table profiles enable row level security;
alter table departments enable row level security;
alter table events enable row level security;
alter table teams enable row level security;
alter table news enable row level security;
alter table gallery enable row level security;

-- profiles: anyone signed in can read; a user can only insert/update their own row
create policy "profiles read" on profiles for select using (true);
create policy "profiles insert own" on profiles for insert with check (auth.uid() = id);
create policy "profiles update own" on profiles for update using (auth.uid() = id);

-- helper: is the logged-in user a host or moderator?
create or replace function is_host_or_mod() returns boolean as $$
  select exists (
    select 1 from profiles where id = auth.uid() and role in ('host','moderator')
  );
$$ language sql security definer;

create or replace function is_host() returns boolean as $$
  select exists (
    select 1 from profiles where id = auth.uid() and role = 'host'
  );
$$ language sql security definer;

-- departments: everyone reads, only host writes
create policy "departments read" on departments for select using (true);
create policy "departments write" on departments for insert with check (is_host());
create policy "departments update" on departments for update using (is_host());

-- events: everyone reads, host/moderator writes
create policy "events read" on events for select using (true);
create policy "events insert" on events for insert with check (is_host_or_mod());
create policy "events update" on events for update using (is_host_or_mod());

-- teams: everyone reads, any signed-in user can register (insert),
-- only host/moderator can update (points, round)
create policy "teams read" on teams for select using (true);
create policy "teams insert" on teams for insert with check (auth.uid() is not null);
create policy "teams update" on teams for update using (is_host_or_mod());

-- news: everyone reads, host/moderator writes
create policy "news read" on news for select using (true);
create policy "news insert" on news for insert with check (is_host_or_mod());

-- gallery: everyone reads, host/moderator writes
create policy "gallery read" on gallery for select using (true);
create policy "gallery insert" on gallery for insert with check (is_host_or_mod());
