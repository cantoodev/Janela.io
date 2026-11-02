begin;

-- Corrige ambiguidade PL/pgSQL em ensure_daily_challenge_internal().
-- A função retorna uma coluna chamada target_player_id; por isso,
-- RETURNING target_player_id sem qualificação conflita com o parâmetro
-- de saída implícito criado pelo RETURNS TABLE.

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
  v_launch_date constant date := date '2026-10-30';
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

commit;
