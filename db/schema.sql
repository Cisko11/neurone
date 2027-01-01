-- Neurone — schéma complet pour PostgreSQL (Neon)
-- Toutes les accès passent par le serveur Next.js avec l'unique rôle propriétaire.
-- La sécurité (rôles, bonnes réponses masquées, sessions de jeu) est appliquée côté serveur.

create extension if not exists pgcrypto;

-- ---------- PROFILS ET SESSIONS ----------
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  password_hash text not null,
  username text not null,
  display_name text,
  avatar_url text,
  role text not null default 'user' check (role in ('user', 'admin')),
  total_points integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists profiles_email_lower_idx on public.profiles (lower(email));
create unique index if not exists profiles_username_lower_idx on public.profiles (lower(username));

create table if not exists public.sessions (
  token text primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '30 days'
);
create index if not exists sessions_user_idx on public.sessions (user_id);

create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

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
  score_mode text not null default 'index' check (score_mode in ('index', 'iq')),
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
  category_id uuid references public.categories(id) on delete set null,
  kind text not null default 'level' check (kind in ('level', 'daily', 'category')),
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

create table if not exists public.play_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('level', 'reasoning', 'daily', 'category')),
  level_id uuid,
  test_id uuid,
  challenge_id uuid,
  category_id uuid,
  question_ids uuid[] not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '3 hours',
  submitted_at timestamptz
);
create index if not exists play_sessions_user_idx on public.play_sessions (user_id);

-- ---------- VUE CLASSEMENT ----------
create or replace view public.leaderboard as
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

-- ---------- FONCTIONS SERVEUR ----------
-- 1) Démarrage d'un niveau : crée une session et renvoie les questions sans les réponses.
create or replace function public.start_level_quiz(p_user_id uuid, p_level_id uuid) returns jsonb
language plpgsql set search_path = public as $$
declare
  v_level public.levels;
  v_session uuid;
  v_questions uuid[];
begin
  if p_user_id is null then raise exception 'AUTH_REQUIRED'; end if;
  select * into v_level from public.levels where id = p_level_id and is_active;
  if not found then raise exception 'LEVEL_NOT_FOUND'; end if;
  if v_level.required_level_id is not null and not exists (
    select 1 from public.level_progress where user_id = p_user_id and level_id = v_level.required_level_id and passed
  ) then
    raise exception 'LEVEL_LOCKED';
  end if;

  select coalesce(array_agg(id), '{}') into v_questions from (
    select q.id from public.questions q
    where q.level_id = p_level_id and q.is_active
      and exists (select 1 from public.question_options o where o.question_id = q.id)
    order by random() limit v_level.question_count
  ) s;

  if coalesce(array_length(v_questions, 1), 0) = 0 then raise exception 'NO_QUESTIONS'; end if;

  insert into public.play_sessions (user_id, kind, level_id, question_ids)
  values (p_user_id, 'level', p_level_id, v_questions) returning id into v_session;

  return jsonb_build_object(
    'session_id', v_session,
    'meta', jsonb_build_object('id', v_level.id, 'name', v_level.name, 'difficulty', v_level.difficulty,
      'pass_score', v_level.pass_score, 'points_reward', v_level.points_reward),
    'questions', (
      select jsonb_agg(jsonb_build_object(
        'id', q.id, 'prompt', q.prompt, 'image_url', q.image_url,
        'options', (select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'label', o.label) order by o.sort_order, o.label), '[]')
                    from public.question_options o where o.question_id = q.id)
      ) order by ord)
      from unnest(v_questions) with ordinality as u(qid, ord)
      join public.questions q on q.id = u.qid
    )
  );
end $$;

create or replace function public.start_reasoning_test(p_user_id uuid, p_test_id uuid) returns jsonb
language plpgsql set search_path = public as $$
declare
  v_test public.reasoning_tests;
  v_ids uuid[];
  v_session uuid;
begin
  if p_user_id is null then raise exception 'AUTH_REQUIRED'; end if;
  select * into v_test from public.reasoning_tests where id = p_test_id and is_active;
  if not found then raise exception 'TEST_NOT_FOUND'; end if;

  select coalesce(array_agg(id), '{}') into v_ids from (
    select e.id from public.reasoning_exercises e
    where e.test_id = p_test_id
      and exists (select 1 from public.reasoning_options o where o.exercise_id = e.id)
    order by e.sort_order, e.created_at
  ) s;
  if coalesce(array_length(v_ids, 1), 0) = 0 then raise exception 'NO_EXERCISES'; end if;

  insert into public.play_sessions (user_id, kind, test_id, question_ids)
  values (p_user_id, 'reasoning', p_test_id, v_ids) returning id into v_session;

  return jsonb_build_object(
    'session_id', v_session,
    'meta', jsonb_build_object('id', v_test.id, 'title', v_test.title, 'difficulty', v_test.difficulty,
      'duration_seconds', v_test.duration_seconds, 'score_mode', v_test.score_mode),
    'questions', (
      select jsonb_agg(jsonb_build_object(
        'id', e.id, 'prompt', e.prompt, 'image_url', e.image_url, 'points', e.points,
        'options', (select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'label', o.label) order by o.sort_order, o.label), '[]')
                    from public.reasoning_options o where o.exercise_id = e.id)
      ) order by ord)
      from unnest(v_ids) with ordinality as u(eid, ord)
      join public.reasoning_exercises e on e.id = u.eid
    )
  );
end $$;

create or replace function public.start_daily_challenge(p_user_id uuid) returns jsonb
language plpgsql set search_path = public as $$
declare
  v_dc public.daily_challenges;
  v_ids uuid[];
  v_session uuid;
begin
  if p_user_id is null then raise exception 'AUTH_REQUIRED'; end if;
  select * into v_dc from public.daily_challenges
    where day = (now() at time zone 'Europe/Paris')::date and is_active
    limit 1;
  if not found then raise exception 'NO_DAILY_CHALLENGE'; end if;

  select coalesce(array_agg(id), '{}') into v_ids from (
    select q.id from public.questions q
    where q.is_active
      and (v_dc.level_id is null or q.level_id = v_dc.level_id)
      and (v_dc.category_id is null or q.category_id = v_dc.category_id)
      and exists (select 1 from public.question_options o where o.question_id = q.id)
    order by random() limit v_dc.question_count
  ) s;
  if coalesce(array_length(v_ids, 1), 0) = 0 then raise exception 'NO_QUESTIONS'; end if;

  insert into public.play_sessions (user_id, kind, challenge_id, question_ids)
  values (p_user_id, 'daily', v_dc.id, v_ids) returning id into v_session;

  return jsonb_build_object(
    'session_id', v_session,
    'meta', jsonb_build_object('id', v_dc.id, 'title', v_dc.title, 'description', v_dc.description,
      'question_count', v_dc.question_count, 'points_reward', v_dc.points_reward),
    'questions', (
      select jsonb_agg(jsonb_build_object(
        'id', q.id, 'prompt', q.prompt, 'image_url', q.image_url,
        'options', (select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'label', o.label) order by o.sort_order, o.label), '[]')
                    from public.question_options o where o.question_id = q.id)
      ) order by ord)
      from unnest(v_ids) with ordinality as u(qid, ord)
      join public.questions q on q.id = u.qid
    )
  );
end $$;

create or replace function public.start_category_quiz(p_user_id uuid, p_category_id uuid) returns jsonb
language plpgsql set search_path = public as $$
declare
  v_cat public.categories;
  v_questions uuid[];
  v_session uuid;
begin
  if p_user_id is null then raise exception 'AUTH_REQUIRED'; end if;
  select * into v_cat from public.categories where id = p_category_id and is_active;
  if not found then raise exception 'CATEGORY_NOT_FOUND'; end if;

  select coalesce(array_agg(id), '{}') into v_questions from (
    select q.id from public.questions q
    where q.category_id = p_category_id and q.is_active
      and exists (select 1 from public.question_options o where o.question_id = q.id)
    order by random() limit 10
  ) s;
  if coalesce(array_length(v_questions, 1), 0) = 0 then raise exception 'NO_QUESTIONS'; end if;

  insert into public.play_sessions (user_id, kind, category_id, question_ids)
  values (p_user_id, 'category', p_category_id, v_questions) returning id into v_session;

  return jsonb_build_object(
    'session_id', v_session,
    'meta', jsonb_build_object('id', v_cat.id, 'name', v_cat.name, 'icon', v_cat.icon, 'color', v_cat.color,
      'question_count', coalesce(array_length(v_questions, 1), 0), 'pass_score', 70),
    'questions', (
      select jsonb_agg(jsonb_build_object(
        'id', q.id, 'prompt', q.prompt, 'image_url', q.image_url,
        'options', (select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'label', o.label) order by o.sort_order, o.label), '[]')
                    from public.question_options o where o.question_id = q.id)
      ) order by ord)
      from unnest(v_questions) with ordinality as u(qid, ord)
      join public.questions q on q.id = u.qid
    )
  );
end $$;

-- 2) Soumission : corrige côté serveur, enregistre le score et les points.
create or replace function public.submit_session(p_user_id uuid, p_session_id uuid, p_answers jsonb, p_duration_seconds integer default 0)
returns jsonb
language plpgsql set search_path = public as $$
declare
  v_s public.play_sessions;
  v_ppc integer := 10;
  v_correct integer := 0;
  v_total integer := 0;
  v_details jsonb := '[]'::jsonb;
  v_score_points integer := 0;
  v_max_points integer := 0;
  v_percent integer := 0;
  v_perf numeric(6, 2) := 0;
  v_points integer := 0;
  v_reward integer := 0;
  v_pass boolean := false;
  v_attempt uuid;
  v_selected uuid;
  v_is_ok boolean;
  v_rec record;
  v_pass_score integer := 70;
  v_total_points integer := 0;
  v_first_daily boolean := false;
begin
  if p_user_id is null then raise exception 'AUTH_REQUIRED'; end if;
  select * into v_s from public.play_sessions where id = p_session_id and user_id = p_user_id for update;
  if not found then raise exception 'SESSION_NOT_FOUND'; end if;
  if v_s.submitted_at is not null then raise exception 'SESSION_ALREADY_SUBMITTED'; end if;
  if v_s.expires_at < now() then raise exception 'SESSION_EXPIRED'; end if;

  select coalesce((value->>'points_per_correct')::int, 10) into v_ppc from public.game_settings where key = 'scoring';
  v_ppc := coalesce(v_ppc, 10);

  if v_s.kind in ('level', 'daily', 'category') then
    for v_rec in
      select q.id as qid, q.prompt, q.explanation,
        (select o.id from public.question_options o where o.question_id = q.id and o.is_correct limit 1) as correct_id
      from unnest(v_s.question_ids) with ordinality as u(qid, ord)
      join public.questions q on q.id = u.qid
      order by u.ord
    loop
      v_total := v_total + 1;
      begin
        v_selected := nullif(p_answers->>v_rec.qid::text, '')::uuid;
      exception when others then
        v_selected := null;
      end;
      v_is_ok := v_selected is not null and v_selected = v_rec.correct_id;
      if v_is_ok then v_correct := v_correct + 1; end if;
      v_details := v_details || jsonb_build_object(
        'question_id', v_rec.qid, 'prompt', v_rec.prompt, 'explanation', v_rec.explanation,
        'selected_option_id', v_selected, 'correct_option_id', v_rec.correct_id, 'is_correct', v_is_ok
      );
    end loop;

    v_percent := case when v_total > 0 then round(100.0 * v_correct / v_total) else 0 end;

    if v_s.kind = 'level' then
      select pass_score, points_reward into v_pass_score, v_reward from public.levels where id = v_s.level_id;
      v_pass := v_percent >= v_pass_score;
      v_points := v_correct * v_ppc + case when v_pass then coalesce(v_reward, 0) else 0 end;

      insert into public.game_attempts (user_id, level_id, kind, score_points, correct_count, total_count, score_percent, duration_seconds, details)
      values (p_user_id, v_s.level_id, 'level', v_points, v_correct, v_total, v_percent, greatest(coalesce(p_duration_seconds, 0), 0), v_details)
      returning id into v_attempt;

      insert into public.level_progress (user_id, level_id, best_score_percent, best_points, attempts, passed, completed_at)
      values (p_user_id, v_s.level_id, v_percent, v_points, 1, v_pass, case when v_pass then now() end)
      on conflict (user_id, level_id) do update set
        best_score_percent = greatest(public.level_progress.best_score_percent, excluded.best_score_percent),
        best_points = greatest(public.level_progress.best_points, excluded.best_points),
        attempts = public.level_progress.attempts + 1,
        passed = public.level_progress.passed or excluded.passed,
        completed_at = coalesce(public.level_progress.completed_at, excluded.completed_at),
        updated_at = now();
    elsif v_s.kind = 'daily' then
      select points_reward into v_reward from public.daily_challenges where id = v_s.challenge_id;
      select not exists (select 1 from public.daily_completions where user_id = p_user_id and challenge_id = v_s.challenge_id)
        into v_first_daily;
      v_pass := v_percent >= 70;
      v_points := v_correct * v_ppc + case when v_pass and v_first_daily then coalesce(v_reward, 0) else 0 end;

      insert into public.game_attempts (user_id, challenge_id, kind, score_points, correct_count, total_count, score_percent, duration_seconds, details)
      values (p_user_id, v_s.challenge_id, 'daily', v_points, v_correct, v_total, v_percent, greatest(coalesce(p_duration_seconds, 0), 0), v_details)
      returning id into v_attempt;

      insert into public.daily_completions (user_id, challenge_id, best_score_percent, points_earned)
      values (p_user_id, v_s.challenge_id, v_percent, case when v_pass then coalesce(v_reward, 0) else 0 end)
      on conflict (user_id, challenge_id) do update set
        best_score_percent = greatest(public.daily_completions.best_score_percent, excluded.best_score_percent),
        points_earned = public.daily_completions.points_earned,
        completed_at = now();
    else
      v_pass := v_percent >= 70;
      v_points := v_correct * v_ppc;

      insert into public.game_attempts (user_id, category_id, kind, score_points, correct_count, total_count, score_percent, duration_seconds, details)
      values (p_user_id, v_s.category_id, 'category', v_points, v_correct, v_total, v_percent, greatest(coalesce(p_duration_seconds, 0), 0), v_details)
      returning id into v_attempt;
    end if;

    v_score_points := v_points;
    v_max_points := v_total * v_ppc;
    v_perf := v_percent;

  else -- reasoning
    for v_rec in
      select e.id as eid, e.prompt, e.explanation, e.points,
        (select o.id from public.reasoning_options o where o.exercise_id = e.id and o.is_correct limit 1) as correct_id
      from unnest(v_s.question_ids) with ordinality as ue(eid, ord)
      join public.reasoning_exercises e on e.id = ue.eid
      order by ue.ord
    loop
      v_total := v_total + 1;
      v_max_points := v_max_points + v_rec.points;
      begin
        v_selected := nullif(p_answers->>v_rec.eid::text, '')::uuid;
      exception when others then
        v_selected := null;
      end;
      v_is_ok := v_selected is not null and v_selected = v_rec.correct_id;
      if v_is_ok then
        v_correct := v_correct + 1;
        v_score_points := v_score_points + v_rec.points;
      end if;
      v_details := v_details || jsonb_build_object(
        'question_id', v_rec.eid, 'prompt', v_rec.prompt, 'explanation', v_rec.explanation, 'points', v_rec.points,
        'selected_option_id', v_selected, 'correct_option_id', v_rec.correct_id, 'is_correct', v_is_ok
      );
    end loop;

    v_percent := case when v_max_points > 0 then round(100.0 * v_score_points / v_max_points) else 0 end;
    v_perf := case when v_max_points > 0 then round(100.0 * v_score_points / v_max_points, 2) else 0 end;
    v_pass := v_percent >= 50;
    v_points := v_score_points;

    insert into public.test_attempts (user_id, test_id, score_points, max_points, correct_count, total_count, performance_index, duration_seconds, details)
    values (p_user_id, v_s.test_id, v_score_points, v_max_points, v_correct, v_total, v_perf, greatest(coalesce(p_duration_seconds, 0), 0), v_details)
    returning id into v_attempt;
  end if;

  update public.play_sessions set submitted_at = now() where id = v_s.id;

  if v_points > 0 then
    update public.profiles set total_points = total_points + v_points, updated_at = now() where id = p_user_id;
  end if;
  select total_points into v_total_points from public.profiles where id = p_user_id;

  return jsonb_build_object(
    'attempt_id', v_attempt,
    'kind', v_s.kind,
    'correct_count', v_correct,
    'total_count', v_total,
    'score_points', v_score_points,
    'max_points', v_max_points,
    'score_percent', v_percent,
    'performance_index', v_perf,
    'points_earned', v_points,
    'passed', v_pass,
    'new_total_points', v_total_points
  );
end $$;
