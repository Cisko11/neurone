-- Neurone — test de QI
-- Ajoute un mode de score sur les tests : 'index' (indice /100 classique) ou 'iq' (QI estimé).

alter table public.reasoning_tests add column if not exists score_mode text not null default 'index';
alter table public.reasoning_tests drop constraint if exists reasoning_tests_score_mode_check;
alter table public.reasoning_tests add constraint reasoning_tests_score_mode_check check (score_mode in ('index', 'iq'));

-- La fonction de démarrage renvoie aussi le mode de score.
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

revoke all on function public.start_reasoning_test(uuid) from public, anon;
grant execute on function public.start_reasoning_test(uuid) to authenticated;
