-- Neurone — quiz par thème (catégorie)
-- Permet de lancer une partie sur les questions d'une catégorie, sans déblocage de niveau.

alter table public.play_sessions add column if not exists category_id uuid references public.categories(id) on delete set null;
alter table public.game_attempts add column if not exists category_id uuid references public.categories(id) on delete set null;

alter table public.play_sessions drop constraint if exists play_sessions_kind_check;
alter table public.play_sessions add constraint play_sessions_kind_check check (kind in ('level', 'reasoning', 'daily', 'category'));

alter table public.game_attempts drop constraint if exists game_attempts_kind_check;
alter table public.game_attempts add constraint game_attempts_kind_check check (kind in ('level', 'daily', 'category'));

-- Démarrage d'un quiz de thème : 10 questions tirées dans la catégorie.
create or replace function public.start_category_quiz(p_category_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_cat public.categories;
  v_questions uuid[];
  v_session uuid;
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED'; end if;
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
  values (v_uid, 'category', p_category_id, v_questions) returning id into v_session;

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

-- Soumission : gère aussi le type « category ».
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
    elsif v_s.kind = 'daily' then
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
    else
      -- Quiz de thème : pas de bonus, 70 % pour réussir.
      v_pass := v_percent >= 70;
      v_points := v_correct * v_ppc;

      insert into public.game_attempts (user_id, category_id, kind, score_points, correct_count, total_count, score_percent, duration_seconds, details)
      values (v_uid, v_s.category_id, 'category', v_points, v_correct, v_total, v_percent, greatest(coalesce(p_duration_seconds, 0), 0), v_details)
      returning id into v_attempt;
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

revoke all on function public.start_category_quiz(uuid) from public, anon;
grant execute on function public.start_category_quiz(uuid) to authenticated;
