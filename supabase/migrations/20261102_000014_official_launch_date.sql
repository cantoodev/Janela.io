begin;

-- Janela.io official launch date.
-- This migration keeps the app and server-authoritative Daily on the same epoch.
-- Official launch: 2026-11-02 (America/Sao_Paulo).

create or replace function public.ensure_daily_challenge_internal()
returns table (
  run_id uuid,
  round_id uuid,
  daily_date date,
  edition integer,
  target_player_id text,
  round_status text,
  round_score integer
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid;
  v_today date;
  v_launch_date constant date := date '2026-11-02';
  v_edition integer;
  v_pool_count integer;
  v_slot integer;
  v_target_player_id text;
  v_run_id uuid;
  v_run_edition integer;
  v_round_id uuid;
  v_round_target text;
  v_round_status text;
  v_round_score integer;
begin
  v_user_id :=
    auth.uid();

  if v_user_id is null then
    raise exception
      'authentication required';
  end if;

  v_today :=
    timezone(
      'America/Sao_Paulo',
      now()
    )::date;

  if v_today <
    v_launch_date then
    raise exception
      'daily date predates launch';
  end if;

  v_edition :=
    (v_today - v_launch_date) + 1;

  select
    count(*)::integer
  into
    v_pool_count
  from public.ranking_daily_pool;

  if v_pool_count < 1 then
    raise exception
      'ranking daily pool is empty';
  end if;

  v_slot :=
    mod(
      v_edition - 1,
      v_pool_count
    ) + 1;

  select
    pool.player_id
  into
    v_target_player_id
  from public.ranking_daily_pool pool
  where pool.slot =
    v_slot;

  if not found then
    raise exception
      'ranking pool slot not found';
  end if;

  select
    run.id,
    run.daily_edition
  into
    v_run_id,
    v_run_edition
  from public.game_runs run
  where run.user_id =
      v_user_id
    and run.mode =
      'daily'
    and run.daily_date =
      v_today
  order by
    run.started_at
  limit 1;

  if not found then
    begin
      insert into public.game_runs as inserted_run (
        user_id,
        mode,
        status,
        daily_date,
        daily_edition,
        lives_remaining,
        score
      )
      values (
        v_user_id,
        'daily',
        'playing',
        v_today,
        v_edition,
        null,
        0
      )
      returning
        inserted_run.id
      into
        v_run_id;

      v_run_edition :=
        v_edition;
    exception
      when unique_violation then
        select
          run.id,
          run.daily_edition
        into
          v_run_id,
          v_run_edition
        from public.game_runs run
        where run.user_id =
            v_user_id
          and run.mode =
            'daily'
          and run.daily_date =
            v_today
        order by
          run.started_at
        limit 1;
    end;
  end if;

  if v_run_id is null then
    raise exception
      'unable to create daily run';
  end if;

  if v_run_edition is distinct from
    v_edition then
    raise exception
      'daily run edition mismatch';
  end if;

  select
    round_row.id,
    round_row.target_player_id,
    round_row.status,
    round_row.score
  into
    v_round_id,
    v_round_target,
    v_round_status,
    v_round_score
  from public.game_rounds round_row
  where round_row.run_id =
      v_run_id
    and round_row.round_number =
      1
  limit 1;

  if not found then
    begin
      insert into public.game_rounds as inserted_round (
        run_id,
        round_number,
        target_player_id,
        status,
        attempts_used,
        score
      )
      values (
        v_run_id,
        1,
        v_target_player_id,
        'playing',
        0,
        0
      )
      returning
        inserted_round.id,
        inserted_round.target_player_id,
        inserted_round.status,
        inserted_round.score
      into
        v_round_id,
        v_round_target,
        v_round_status,
        v_round_score;
    exception
      when unique_violation then
        select
          round_row.id,
          round_row.target_player_id,
          round_row.status,
          round_row.score
        into
          v_round_id,
          v_round_target,
          v_round_status,
          v_round_score
        from public.game_rounds round_row
        where round_row.run_id =
            v_run_id
          and round_row.round_number =
            1
        limit 1;
    end;
  end if;

  if v_round_id is null then
    raise exception
      'unable to create daily round';
  end if;

  if v_round_target <>
    v_target_player_id then
    raise exception
      'daily target does not match official pool';
  end if;

  return query
    select
      v_run_id,
      v_round_id,
      v_today,
      v_edition,
      v_target_player_id,
      v_round_status,
      v_round_score;
end;
$$;

revoke all
  on function public.ensure_daily_challenge_internal()
  from public, anon, authenticated;

create or replace function public.publish_daily_rank_score(
  p_run_id uuid
)
returns table (
  score integer,
  won boolean,
  attempts_used integer,
  streak integer
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid;
  v_daily_date date;
  v_edition integer;
  v_expected_edition integer;
  v_today date;
  v_pool_count integer;
  v_slot integer;
  v_expected_target text;
  v_fame numeric;
  v_round_id uuid;
  v_round_target text;
  v_guess_count integer;
  v_min_attempt integer;
  v_max_attempt integer;
  v_correct_attempt integer;
  v_won boolean;
  v_attempts_used integer;
  v_previous_date date;
  v_previous_won boolean;
  v_previous_streak integer := 0;
  v_streak integer;
  v_base integer;
  v_score integer;
  v_existing_score integer;
  v_existing_won boolean;
  v_existing_attempts integer;
  v_existing_streak integer;
  v_previous_run_id uuid;
begin
  v_user_id := auth.uid();

  if v_user_id is null then
    raise exception 'authentication required';
  end if;

  select
    gr.daily_date,
    gr.daily_edition
  into
    v_daily_date,
    v_edition
  from public.game_runs gr
  where gr.id = p_run_id
    and gr.user_id = v_user_id
    and gr.mode = 'daily'
  limit 1;

  if not found then
    raise exception 'daily run not found';
  end if;

  if v_daily_date is null or v_edition is null then
    raise exception 'daily run is missing date or edition';
  end if;

  select
    drs.score,
    drs.won,
    drs.attempts_used,
    drs.streak
  into
    v_existing_score,
    v_existing_won,
    v_existing_attempts,
    v_existing_streak
  from public.daily_rank_scores drs
  where drs.user_id = v_user_id
    and drs.daily_date = v_daily_date;

  if found then
    return query
      select
        v_existing_score,
        v_existing_won,
        v_existing_attempts,
        v_existing_streak;

    return;
  end if;

  v_today :=
    timezone(
      'America/Sao_Paulo',
      now()
    )::date;

  if v_daily_date < date '2026-11-02' then
    raise exception 'daily date predates launch';
  end if;

  if v_daily_date > v_today then
    raise exception 'future daily runs cannot be ranked';
  end if;

  v_expected_edition :=
    (v_daily_date - date '2026-11-02') + 1;

  if v_edition <> v_expected_edition then
    raise exception 'daily edition does not match date';
  end if;

  select count(*)::integer
  into v_pool_count
  from public.ranking_daily_pool;

  if v_pool_count < 1 then
    raise exception 'ranking daily pool is empty';
  end if;

  v_slot :=
    mod(
      v_edition - 1,
      v_pool_count
    ) + 1;

  select
    rdp.player_id,
    rdp.fame
  into
    v_expected_target,
    v_fame
  from public.ranking_daily_pool rdp
  where rdp.slot = v_slot;

  if not found then
    raise exception 'ranking pool slot not found';
  end if;

  select
    gr.id,
    gr.target_player_id
  into
    v_round_id,
    v_round_target
  from public.game_rounds gr
  where gr.run_id = p_run_id
    and gr.round_number = 1
  limit 1;

  if not found then
    raise exception 'daily round not found';
  end if;

  if v_round_target <> v_expected_target then
    raise exception 'daily target does not match official pool';
  end if;

  select
    count(*)::integer,
    min(gg.attempt_number)::integer,
    max(gg.attempt_number)::integer,
    min(gg.attempt_number)
      filter (
        where gg.player_id = v_expected_target
      )::integer
  into
    v_guess_count,
    v_min_attempt,
    v_max_attempt,
    v_correct_attempt
  from public.game_guesses gg
  where gg.round_id = v_round_id;

  if v_guess_count < 1 then
    raise exception 'daily run has no guesses';
  end if;

  if v_guess_count > 6 then
    raise exception 'daily run has too many guesses';
  end if;

  if v_min_attempt <> 1
    or v_max_attempt <> v_guess_count then
    raise exception 'daily guesses are not contiguous';
  end if;

  if v_correct_attempt is not null then
    if v_correct_attempt <> v_guess_count then
      raise exception 'daily run contains guesses after the correct answer';
    end if;

    v_won := true;
    v_attempts_used := v_correct_attempt;
  else
    if v_guess_count < 6 then
      raise exception 'daily run is not complete';
    end if;

    v_won := false;
    v_attempts_used := 6;
  end if;

  select gr.id
  into v_previous_run_id
  from public.game_runs gr
  where gr.user_id = v_user_id
    and gr.mode = 'daily'
    and gr.daily_date = v_daily_date - 1
  limit 1;

  if v_previous_run_id is not null then
    begin
      perform *
      from public.publish_daily_rank_score(
        v_previous_run_id
      );
    exception
      when others then
        null;
    end;
  end if;

  if v_won then
    v_previous_date :=
      v_daily_date - 1;

    loop
      select drs.won
      into v_previous_won
      from public.daily_rank_scores drs
      where drs.user_id = v_user_id
        and drs.daily_date = v_previous_date;

      if not found
        or not v_previous_won then
        exit;
      end if;

      v_previous_streak :=
        v_previous_streak + 1;

      v_previous_date :=
        v_previous_date - 1;
    end loop;

    v_streak :=
      v_previous_streak + 1;

    v_base :=
      case v_attempts_used
        when 1 then 1000
        when 2 then 800
        when 3 then 600
        when 4 then 400
        when 5 then 250
        when 6 then 100
        else 0
      end;

    v_score :=
      round(
        v_base::numeric
        * (
          1
          + 0.5
          * (
            1 - v_fame
          )
        )
        * (
          1
          + least(
            0.05
            * greatest(
              v_streak - 1,
              0
            ),
            0.5
          )
        )
      )::integer;
  else
    v_streak := 0;
    v_score := 0;
  end if;

  insert into public.daily_rank_scores (
    user_id,
    run_id,
    daily_date,
    edition,
    score,
    attempts_used,
    won,
    streak
  )
  values (
    v_user_id,
    p_run_id,
    v_daily_date,
    v_edition,
    v_score,
    v_attempts_used,
    v_won,
    v_streak
  );

  return query
    select
      v_score,
      v_won,
      v_attempts_used,
      v_streak;
end;
$$;

-- Ranking publication remains internal to the server-authoritative Daily flow.
revoke all
  on function public.publish_daily_rank_score(uuid)
  from public, anon, authenticated;

commit;
