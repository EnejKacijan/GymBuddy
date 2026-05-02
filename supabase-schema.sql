create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  goal text not null default 'Strength',
  companion text not null default 'male' check (companion in ('male', 'female')),
  focus_exercises jsonb not null default '["bench","squat","deadlift","pullups","row"]'::jsonb,
  maxes jsonb not null default '{}'::jsonb,
  tokens integer not null default 0,
  xp integer not null default 0,
  streak integer not null default 0,
  last_workout_date date,
  workouts jsonb not null default '[]'::jsonb,
  purchased jsonb not null default '[]'::jsonb,
  equipped jsonb not null default '[]'::jsonb,
  score integer not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Profiles are readable for leaderboard" on public.profiles;
create policy "Profiles are readable for leaderboard"
on public.profiles
for select
using (true);

drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile"
on public.profiles
for insert
with check (auth.uid() = id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
on public.profiles
for update
using (auth.uid() = id)
with check (auth.uid() = id);

create index if not exists profiles_score_idx on public.profiles (score desc);
create index if not exists profiles_updated_at_idx on public.profiles (updated_at desc);
