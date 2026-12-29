-- Neurone — politiques RLS et droits d'accès
-- Principe : lecture publique du contenu sans les bonnes réponses,
-- écriture réservée aux administrateurs, progression limitée à son auteur.

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.levels enable row level security;
alter table public.questions enable row level security;
alter table public.question_options enable row level security;
alter table public.reasoning_tests enable row level security;
alter table public.reasoning_exercises enable row level security;
alter table public.reasoning_options enable row level security;
alter table public.daily_challenges enable row level security;
alter table public.site_content enable row level security;
alter table public.game_settings enable row level security;
alter table public.level_progress enable row level security;
alter table public.daily_completions enable row level security;
alter table public.game_attempts enable row level security;
alter table public.test_attempts enable row level security;
alter table public.play_sessions enable row level security;

-- ---------- PROFILS ----------
drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select" on public.profiles for select to anon, authenticated using (true);
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
drop policy if exists "profiles_admin_all" on public.profiles;
create policy "profiles_admin_all" on public.profiles for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---------- CONTENU : lecture publique, écriture admin ----------
do $$
declare t text;
begin
  foreach t in array array['categories', 'levels', 'questions', 'reasoning_tests', 'reasoning_exercises', 'daily_challenges', 'site_content', 'game_settings']
  loop
    execute format('drop policy if exists "%s_public_read" on public.%I', t, t);
    execute format('create policy "%s_public_read" on public.%I for select to anon, authenticated using (true)', t, t);
    execute format('drop policy if exists "%s_admin_write" on public.%I', t, t);
    execute format('create policy "%s_admin_write" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t, t);
  end loop;
  foreach t in array array['question_options', 'reasoning_options']
  loop
    execute format('drop policy if exists "%s_public_read" on public.%I', t, t);
    execute format('create policy "%s_public_read" on public.%I for select to anon, authenticated using (true)', t, t);
    execute format('drop policy if exists "%s_admin_write" on public.%I', t, t);
    execute format('create policy "%s_admin_write" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t, t);
  end loop;
end $$;

-- ---------- PROGRESSION : lecture de ses propres données ----------
do $$
declare
  t text;
  own text;
begin
  foreach t in array array['level_progress', 'daily_completions', 'game_attempts', 'test_attempts']
  loop
    own := case t when 'daily_completions' then 'user_id' else 'user_id' end;
    execute format('drop policy if exists "%s_select_own" on public.%I', t, t);
    execute format('create policy "%s_select_own" on public.%I for select to authenticated using (%I = auth.uid())', t, t, own);
    execute format('drop policy if exists "%s_admin_all" on public.%I', t, t);
    execute format('create policy "%s_admin_all" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t, t);
  end loop;
end $$;

-- ---------- DROITS PAR TABLE ----------
revoke all on all tables in schema public from anon, authenticated;

grant select on public.categories, public.levels, public.questions, public.reasoning_tests,
  public.reasoning_exercises, public.daily_challenges, public.site_content, public.game_settings,
  public.leaderboard to anon, authenticated;

grant select, update on public.profiles to authenticated;

-- Options : lecture sans la colonne is_correct. Les admins utilisent les vues admin_*.
grant select (id, question_id, label, sort_order) on public.question_options to anon, authenticated;
grant select (id, exercise_id, label, sort_order) on public.reasoning_options to anon, authenticated;
grant insert (question_id, label, is_correct, sort_order), update (label, is_correct, sort_order), delete on public.question_options to authenticated;
grant insert (exercise_id, label, is_correct, sort_order), update (label, is_correct, sort_order), delete on public.reasoning_options to authenticated;
grant select on public.admin_question_options, public.admin_reasoning_options to authenticated;

-- Écriture admin (filtrée par RLS)
grant insert, update, delete on public.categories, public.levels, public.questions,
  public.reasoning_tests, public.reasoning_exercises, public.daily_challenges,
  public.site_content, public.game_settings to authenticated;

-- Progression en lecture seule pour l'utilisateur (écrite par les RPC)
grant select on public.level_progress, public.daily_completions, public.game_attempts, public.test_attempts to authenticated;

-- ---------- FONCTIONS SERVEUR ----------
-- 1) Démarrage : crée une session et renvoie les questions sans les réponses.
create or replace function public.start_level_quiz(p_level_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_level public.levels;
  v_session uuid;
  v_questions jsonb;
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED'; end if;
  select * into v_level from public.levels where id = p_level_id and is_active;
  if not found then raise exception 'LEVEL_NOT_FOUND'; end if;
  if v_level.required_level_id is not null and not exists (
    select 1 from public.level_progress where user_id = v_uid and level_id = v_level.required_level_id and passed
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
  values (v_uid, 'level', p_level_id, v_questions) returning id into v_session;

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

create or replace function public.start_reasoning_test(p_test_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_test public.reasoning_tests;
  v_ids uuid[];
  v_session uuid;
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED'; end if;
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
  values (v_uid, 'reasoning', p_test_id, v_ids) returning id into v_session;

  return jsonb_build_object(
    'session_id', v_session,
    'meta', jsonb_build_object('id', v_test.id, 'title', v_test.title, 'difficulty', v_test.difficulty, 'duration_seconds', v_test.duration_seconds),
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

create or replace function public.start_daily_challenge() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_dc public.daily_challenges;
  v_ids uuid[];
  v_session uuid;
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED'; end if;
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
  values (v_uid, 'daily', v_dc.id, v_ids) returning id into v_session;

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

-- 2) Soumission : corrige côté serveur, enregistre le score et les points.
create or replace function public.submit_session(p_session_id uuid, p_answers jsonb, p_duration_seconds integer default 0)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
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
  v_qid uuid;
  v_selected uuid;
  v_correct_opt uuid;
  v_is_ok boolean;
  v_rec record;
  v_pass_score integer := 70;
  v_total_points integer := 0;
  v_first_daily boolean := false;
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED'; end if;
  select * into v_s from public.play_sessions where id = p_session_id and user_id = v_uid for update;
  if not found then raise exception 'SESSION_NOT_FOUND'; end if;
  if v_s.submitted_at is not null then raise exception 'SESSION_ALREADY_SUBMITTED'; end if;
  if v_s.expires_at < now() then raise exception 'SESSION_EXPIRED'; end if;

  select coalesce((value->>'points_per_correct')::int, 10) into v_ppc from public.game_settings where key = 'scoring';
  v_ppc := coalesce(v_ppc, 10);

  if v_s.kind in ('level', 'daily') then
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
      values (v_uid, v_s.level_id, 'level', v_points, v_correct, v_total, v_percent, greatest(coalesce(p_duration_seconds, 0), 0), v_details)
      returning id into v_attempt;

      insert into public.level_progress (user_id, level_id, best_score_percent, best_points, attempts, passed, completed_at)
      values (v_uid, v_s.level_id, v_percent, v_points, 1, v_pass, case when v_pass then now() end)
      on conflict (user_id, level_id) do update set
        best_score_percent = greatest(public.level_progress.best_score_percent, excluded.best_score_percent),
        best_points = greatest(public.level_progress.best_points, excluded.best_points),
        attempts = public.level_progress.attempts + 1,
        passed = public.level_progress.passed or excluded.passed,
        completed_at = coalesce(public.level_progress.completed_at, excluded.completed_at),
        updated_at = now();
    else
      select points_reward into v_reward from public.daily_challenges where id = v_s.challenge_id;
      select not exists (select 1 from public.daily_completions where user_id = v_uid and challenge_id = v_s.challenge_id)
        into v_first_daily;
      v_pass := v_percent >= 70;
      v_points := v_correct * v_ppc + case when v_pass and v_first_daily then coalesce(v_reward, 0) else 0 end;

      insert into public.game_attempts (user_id, challenge_id, kind, score_points, correct_count, total_count, score_percent, duration_seconds, details)
      values (v_uid, v_s.challenge_id, 'daily', v_points, v_correct, v_total, v_percent, greatest(coalesce(p_duration_seconds, 0), 0), v_details)
      returning id into v_attempt;

      insert into public.daily_completions (user_id, challenge_id, best_score_percent, points_earned)
      values (v_uid, v_s.challenge_id, v_percent, case when v_pass then coalesce(v_reward, 0) else 0 end)
      on conflict (user_id, challenge_id) do update set
        best_score_percent = greatest(public.daily_completions.best_score_percent, excluded.best_score_percent),
        points_earned = public.daily_completions.points_earned,
        completed_at = now();
    end if;

    v_score_points := v_points;
    v_max_points := v_total * v_ppc;
    v_perf := v_percent;

  else -- reasoning
    for v_rec in
      select e.id as eid, e.prompt, e.explanation, e.points,
        (select o.id from public.reasoning_options o where o.exercise_id = e.id and o.is_correct limit 1) as correct_id
      from unnest(v_s.question_ids) with ordinality as u(eid, ord)
      join public.reasoning_exercises e on e.id = u.eid
      order by u.ord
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
    values (v_uid, v_s.test_id, v_score_points, v_max_points, v_correct, v_total, v_perf, greatest(coalesce(p_duration_seconds, 0), 0), v_details)
    returning id into v_attempt;
  end if;

  update public.play_sessions set submitted_at = now() where id = v_s.id;

  if v_points > 0 then
    perform set_config('app.internal', 'on', true);
    update public.profiles set total_points = total_points + v_points, updated_at = now() where id = v_uid;
    perform set_config('app.internal', 'off', true);
  end if;
  select total_points into v_total_points from public.profiles where id = v_uid;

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

-- Droits d'exécution : uniquement pour les utilisateurs connectés.
revoke all on function public.start_level_quiz(uuid) from public, anon;
revoke all on function public.start_reasoning_test(uuid) from public, anon;
revoke all on function public.start_daily_challenge() from public, anon;
revoke all on function public.submit_session(uuid, jsonb, integer) from public, anon;
grant execute on function public.start_level_quiz(uuid) to authenticated;
grant execute on function public.start_reasoning_test(uuid) to authenticated;
grant execute on function public.start_daily_challenge() to authenticated;
grant execute on function public.submit_session(uuid, jsonb, integer) to authenticated;
grant execute on function public.is_admin() to authenticated, anon;
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.protect_profile() from public, anon, authenticated;
