-- Neurone — schéma principal
-- Tables, index, fonctions serveur (RPC) et déclencheurs.

create extension if not exists pgcrypto;

-- ---------- PROFILS ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  display_name text,
  avatar_url text,
  role text not null default 'user' check (role in ('user', 'admin')),
  total_points integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists profiles_username_lower_idx on public.profiles (lower(username));

create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- Protection des colonnes sensibles (role, total_points)
create or replace function public.protect_profile() returns trigger
language plpgsql as $$
begin
  if current_setting('app.internal', true) = 'on' then
    return new;
  end if;
  if auth.uid() is not null and not public.is_admin() then
    if new.role is distinct from old.role or new.total_points is distinct from old.total_points then
      raise exception 'FORBIDDEN_FIELD';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists profiles_protect on public.profiles;
create trigger profiles_protect before update on public.profiles
for each row execute function public.protect_profile();

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at before update on public.profiles
for each row execute function public.set_updated_at();

-- Création automatique du profil à l'inscription
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  uname text;
begin
  uname := regexp_replace(coalesce(nullif(trim(new.raw_user_meta_data->>'username'), ''), 'joueur'), '[^a-zA-Z0-9_]', '', 'g');
  if char_length(uname) < 3 then
    uname := 'joueur';
  end if;
  if exists (select 1 from public.profiles where lower(username) = lower(uname)) then
    uname := uname || '_' || substr(new.id::text, 1, 4);
  end if;
  insert into public.profiles (id, username, display_name)
  values (new.id, uname, coalesce(nullif(trim(new.raw_user_meta_data->>'display_name'), ''), uname));
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- ---------- CONTENU ----------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  icon text,
  image_url text,
  color text not null default '#D9482B',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
drop trigger if exists categories_updated_at on public.categories;
create trigger categories_updated_at before update on public.categories
for each row execute function public.set_updated_at();

create table if not exists public.levels (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  difficulty integer not null default 1 check (difficulty between 1 and 5),
  question_count integer not null default 10 check (question_count between 1 and 50),
  pass_score integer not null default 70 check (pass_score between 0 and 100),
  points_reward integer not null default 50 check (points_reward >= 0),
  reward_label text,
  required_level_id uuid references public.levels(id) on delete set null,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
drop trigger if exists levels_updated_at on public.levels;
create trigger levels_updated_at before update on public.levels
for each row execute function public.set_updated_at();

create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  level_id uuid not null references public.levels(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  prompt text not null,
  explanation text,
  image_url text,
  difficulty integer not null default 1 check (difficulty between 1 and 5),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists questions_level_idx on public.questions (level_id);
create index if not exists questions_category_idx on public.questions (category_id);
drop trigger if exists questions_updated_at on public.questions;
create trigger questions_updated_at before update on public.questions
for each row execute function public.set_updated_at();

create table if not exists public.question_options (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions(id) on delete cascade,
  label text not null,
  is_correct boolean not null default false,
  sort_order integer not null default 0
);
create index if not exists question_options_question_idx on public.question_options (question_id);

-- ---------- RAISONNEMENT ----------
create table if not exists public.reasoning_tests (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  difficulty integer not null default 1 check (difficulty between 1 and 5),
  duration_seconds integer not null default 900 check (duration_seconds between 60 and 7200),
  image_url text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
drop trigger if exists reasoning_tests_updated_at on public.reasoning_tests;
create trigger reasoning_tests_updated_at before update on public.reasoning_tests
for each row execute function public.set_updated_at();

create table if not exists public.reasoning_exercises (
  id uuid primary key default gen_random_uuid(),
  test_id uuid not null references public.reasoning_tests(id) on delete cascade,
  prompt text not null,
  explanation text,
  image_url text,
  points integer not null default 10 check (points > 0),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists reasoning_exercises_test_idx on public.reasoning_exercises (test_id);
drop trigger if exists reasoning_exercises_updated_at on public.reasoning_exercises;
create trigger reasoning_exercises_updated_at before update on public.reasoning_exercises
for each row execute function public.set_updated_at();

create table if not exists public.reasoning_options (
  id uuid primary key default gen_random_uuid(),
  exercise_id uuid not null references public.reasoning_exercises(id) on delete cascade,
  label text not null,
  is_correct boolean not null default false,
  sort_order integer not null default 0
);
create index if not exists reasoning_options_exercise_idx on public.reasoning_options (exercise_id);

-- ---------- DÉFIS QUOTIDIENS ----------
create table if not exists public.daily_challenges (
  id uuid primary key default gen_random_uuid(),
  day date not null unique,
  title text not null,
  description text,
  level_id uuid references public.levels(id) on delete set null,
  category_id uuid references public.categories(id) on delete set null,
  question_count integer not null default 5 check (question_count between 1 and 30),
  points_reward integer not null default 30 check (points_reward >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
drop trigger if exists daily_challenges_updated_at on public.daily_challenges;
create trigger daily_challenges_updated_at before update on public.daily_challenges
for each row execute function public.set_updated_at();

-- ---------- TEXTES ET PARAMÈTRES ----------
create table if not exists public.site_content (
  key text primary key,
  value text not null default '',
  label text,
  updated_at timestamptz not null default now()
);
create table if not exists public.game_settings (
  key text primary key,
  value jsonb not null,
  label text,
  updated_at timestamptz not null default now()
);

-- ---------- PROGRESSION ET TENTATIVES ----------
create table if not exists public.level_progress (
  user_id uuid not null references public.profiles(id) on delete cascade,
  level_id uuid not null references public.levels(id) on delete cascade,
  best_score_percent integer not null default 0,
  best_points integer not null default 0,
  attempts integer not null default 0,
  passed boolean not null default false,
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, level_id)
);

create table if not exists public.daily_completions (
  user_id uuid not null references public.profiles(id) on delete cascade,
  challenge_id uuid not null references public.daily_challenges(id) on delete cascade,
  best_score_percent integer not null default 0,
  points_earned integer not null default 0,
  completed_at timestamptz not null default now(),
  primary key (user_id, challenge_id)
);

create table if not exists public.game_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  level_id uuid references public.levels(id) on delete set null,
  challenge_id uuid references public.daily_challenges(id) on delete set null,
  kind text not null default 'level' check (kind in ('level', 'daily')),
  score_points integer not null default 0,
  correct_count integer not null default 0,
  total_count integer not null default 0,
  score_percent integer not null default 0,
  duration_seconds integer not null default 0,
  details jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists game_attempts_user_idx on public.game_attempts (user_id, created_at desc);

create table if not exists public.test_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  test_id uuid references public.reasoning_tests(id) on delete set null,
  score_points integer not null default 0,
  max_points integer not null default 0,
  correct_count integer not null default 0,
  total_count integer not null default 0,
  performance_index numeric(5, 2) not null default 0,
  duration_seconds integer not null default 0,
  details jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists test_attempts_user_idx on public.test_attempts (user_id, created_at desc);

-- Sessions de jeu : créées uniquement par les fonctions serveur.
create table if not exists public.play_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('level', 'reasoning', 'daily')),
  level_id uuid,
  test_id uuid,
  challenge_id uuid,
  question_ids uuid[] not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '3 hours',
  submitted_at timestamptz
);
create index if not exists play_sessions_user_idx on public.play_sessions (user_id);

-- ---------- VUES ----------
create or replace view public.leaderboard
with (security_invoker = false) as
select
  p.id as user_id,
  p.username,
  p.display_name,
  p.avatar_url,
  p.total_points,
  (select count(*) from public.level_progress lp where lp.user_id = p.id and lp.passed)::int as levels_completed,
  (select count(*) from public.test_attempts ta where ta.user_id = p.id)::int as reasoning_attempts,
  (select max(ta.performance_index) from public.test_attempts ta where ta.user_id = p.id) as reasoning_best
from public.profiles p;

create or replace view public.admin_question_options
with (security_invoker = false) as
select o.* from public.question_options o where public.is_admin();

create or replace view public.admin_reasoning_options
with (security_invoker = false) as
select o.* from public.reasoning_options o where public.is_admin();
