begin;

-- ============================================================
-- Daily server-authoritative
-- O cliente deixa de criar/alterar diretamente o estado Daily.
-- Quick e Survival continuam usando as tabelas diretamente.
-- ============================================================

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
      insert into public.game_runs (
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
      returning id
      into v_run_id;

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
    round.id,
    round.target_player_id,
    round.status,
    round.score
  into
    v_round_id,
    v_round_target,
    v_round_status,
    v_round_score
  from public.game_rounds round
  where round.run_id =
      v_run_id
    and round.round_number =
      1
  limit 1;

  if not found then
    begin
      insert into public.game_rounds (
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
        id,
        target_player_id,
        status,
        score
      into
        v_round_id,
        v_round_target,
        v_round_status,
        v_round_score;
    exception
      when unique_violation then
        select
          round.id,
          round.target_player_id,
          round.status,
          round.score
        into
          v_round_id,
          v_round_target,
          v_round_status,
          v_round_score
        from public.game_rounds round
        where round.run_id =
            v_run_id
          and round.round_number =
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


create or replace function public.get_daily_challenge_state()
returns table (
  daily_date date,
  edition integer,
  guesses text[],
  status text,
  score integer,
  streak integer
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid;
  v_challenge record;
  v_guesses text[];
  v_score integer;
  v_streak integer;
  v_previous_date date;
  v_previous_won boolean;
begin
  v_user_id :=
    auth.uid();

  if v_user_id is null then
    raise exception
      'authentication required';
  end if;

  select *
  into v_challenge
  from public.ensure_daily_challenge_internal()
  limit 1;

  select
    coalesce(
      array_agg(
        guess.player_id
        order by guess.attempt_number
      ),
      array[]::text[]
    )
  into
    v_guesses
  from public.game_guesses guess
  where guess.round_id =
    v_challenge.round_id;

  if v_challenge.round_status <>
    'playing' then
    select
      rank_score.score,
      rank_score.streak
    into
      v_score,
      v_streak
    from public.daily_rank_scores rank_score
    where rank_score.user_id =
        v_user_id
      and rank_score.daily_date =
        v_challenge.daily_date;

    if not found then
      perform *
      from public.publish_daily_rank_score(
        v_challenge.run_id
      );

      select
        rank_score.score,
        rank_score.streak
      into
        v_score,
        v_streak
      from public.daily_rank_scores rank_score
      where rank_score.user_id =
          v_user_id
        and rank_score.daily_date =
          v_challenge.daily_date;
    end if;
  else
    v_score :=
      null;

    v_streak :=
      1;

    v_previous_date :=
      v_challenge.daily_date - 1;

    loop
      select
        rank_score.won
      into
        v_previous_won
      from public.daily_rank_scores rank_score
      where rank_score.user_id =
          v_user_id
        and rank_score.daily_date =
          v_previous_date;

      if not found
        or not v_previous_won then
        exit;
      end if;

      v_streak :=
        v_streak + 1;

      v_previous_date :=
        v_previous_date - 1;
    end loop;
  end if;

  return query
    select
      v_challenge.daily_date,
      v_challenge.edition,
      v_guesses,
      v_challenge.round_status,
      v_score,
      coalesce(
        v_streak,
        0
      );
end;
$$;

revoke all
  on function public.get_daily_challenge_state()
  from public;

grant execute
  on function public.get_daily_challenge_state()
  to authenticated;


create or replace function public.submit_daily_guess(
  p_player_id text
)
returns table (
  daily_date date,
  edition integer,
  guesses text[],
  status text,
  score integer,
  streak integer,
  target_player_id text
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid;
  v_player_id text;
  v_challenge record;
  v_round_status text;
  v_guess_count integer;
  v_attempt_number integer;
  v_won boolean;
  v_completed boolean;
  v_status text;
  v_score integer;
  v_streak integer;
  v_guesses text[];
  v_previous_date date;
  v_previous_won boolean;
begin
  v_user_id :=
    auth.uid();

  if v_user_id is null then
    raise exception
      'authentication required';
  end if;

  v_player_id :=
    nullif(
      btrim(
        coalesce(
          p_player_id,
          ''
        )
      ),
      ''
    );

  if v_player_id is null
    or char_length(
      v_player_id
    ) > 160 then
    raise exception
      'invalid player id';
  end if;

  select *
  into v_challenge
  from public.ensure_daily_challenge_internal()
  limit 1;

  select
    round.status
  into
    v_round_status
  from public.game_rounds round
  where round.id =
    v_challenge.round_id
  for update;

  if not found then
    raise exception
      'daily round not found';
  end if;

  if v_round_status <>
    'playing' then
    raise exception
      'daily challenge is already complete';
  end if;

  if exists (
    select 1
    from public.game_guesses guess
    where guess.round_id =
        v_challenge.round_id
      and guess.player_id =
        v_player_id
  ) then
    raise exception
      'player already guessed';
  end if;

  select
    count(*)::integer
  into
    v_guess_count
  from public.game_guesses guess
  where guess.round_id =
    v_challenge.round_id;

  v_attempt_number :=
    v_guess_count + 1;

  if v_attempt_number < 1
    or v_attempt_number > 6 then
    raise exception
      'daily challenge has no attempts remaining';
  end if;

  insert into public.game_guesses (
    round_id,
    attempt_number,
    player_id
  )
  values (
    v_challenge.round_id,
    v_attempt_number,
    v_player_id
  );

  v_won :=
    v_player_id =
      v_challenge.target_player_id;

  v_completed :=
    v_won
    or v_attempt_number =
      6;

  update public.game_rounds
  set attempts_used =
    v_attempt_number
  where id =
    v_challenge.round_id;

  if v_completed then
    v_status :=
      case
        when v_won
          then 'won'
        else 'lost'
      end;

    update public.game_rounds
    set
      status =
        v_status,
      attempts_used =
        v_attempt_number,
      completed_at =
        now()
    where id =
      v_challenge.round_id;

    update public.game_runs
    set
      status =
        'completed',
      completed_at =
        now()
    where id =
      v_challenge.run_id;

    select
      published.score,
      published.streak
    into
      v_score,
      v_streak
    from public.publish_daily_rank_score(
      v_challenge.run_id
    ) published
    limit 1;

    update public.game_rounds
    set score =
      coalesce(
        v_score,
        0
      )
    where id =
      v_challenge.round_id;

    update public.game_runs
    set score =
      coalesce(
        v_score,
        0
      )
    where id =
      v_challenge.run_id;

    if v_won then
      insert into public.player_unlocks (
        user_id,
        player_id,
        first_mode
      )
      values (
        v_user_id,
        v_challenge.target_player_id,
        'daily'
      )
      on conflict do nothing;
    end if;
  else
    v_status :=
      'playing';

    v_score :=
      null;

    v_streak :=
      1;

    v_previous_date :=
      v_challenge.daily_date - 1;

    loop
      select
        rank_score.won
      into
        v_previous_won
      from public.daily_rank_scores rank_score
      where rank_score.user_id =
          v_user_id
        and rank_score.daily_date =
          v_previous_date;

      if not found
        or not v_previous_won then
        exit;
      end if;

      v_streak :=
        v_streak + 1;

      v_previous_date :=
        v_previous_date - 1;
    end loop;
  end if;

  select
    coalesce(
      array_agg(
        guess.player_id
        order by guess.attempt_number
      ),
      array[]::text[]
    )
  into
    v_guesses
  from public.game_guesses guess
  where guess.round_id =
    v_challenge.round_id;

  return query
    select
      v_challenge.daily_date,
      v_challenge.edition,
      v_guesses,
      v_status,
      v_score,
      coalesce(
        v_streak,
        0
      ),
      case
        when v_completed
          then v_challenge.target_player_id
        else null
      end;
end;
$$;

revoke all
  on function public.submit_daily_guess(text)
  from public;

grant execute
  on function public.submit_daily_guess(text)
  to authenticated;


-- ============================================================
-- RLS: escrita direta permanece apenas para Quick/Survival.
-- Daily passa exclusivamente pelas RPCs acima.
-- ============================================================

drop policy if exists
  "Users can create own game runs"
  on public.game_runs;

create policy
  "Users can create own casual game runs"
on public.game_runs
for insert
to authenticated
with check (
  auth.uid() = user_id
  and mode in (
    'quick',
    'survival'
  )
);


drop policy if exists
  "Users can update own game runs"
  on public.game_runs;

create policy
  "Users can update own casual game runs"
on public.game_runs
for update
to authenticated
using (
  auth.uid() = user_id
  and mode in (
    'quick',
    'survival'
  )
)
with check (
  auth.uid() = user_id
  and mode in (
    'quick',
    'survival'
  )
);


drop policy if exists
  "Users can create own game rounds"
  on public.game_rounds;

drop policy if exists
  "Users can read own game rounds"
  on public.game_rounds;

drop policy if exists
  "Users can update own game rounds"
  on public.game_rounds;

create policy
  "Users can create own casual game rounds"
on public.game_rounds
for insert
to authenticated
with check (
  exists (
    select 1
    from public.game_runs run
    where run.id =
        game_rounds.run_id
      and run.user_id =
        auth.uid()
      and run.mode in (
        'quick',
        'survival'
      )
  )
);

create policy
  "Users can read own casual game rounds"
on public.game_rounds
for select
to authenticated
using (
  exists (
    select 1
    from public.game_runs run
    where run.id =
        game_rounds.run_id
      and run.user_id =
        auth.uid()
      and run.mode in (
        'quick',
        'survival'
      )
  )
);

create policy
  "Users can update own casual game rounds"
on public.game_rounds
for update
to authenticated
using (
  exists (
    select 1
    from public.game_runs run
    where run.id =
        game_rounds.run_id
      and run.user_id =
        auth.uid()
      and run.mode in (
        'quick',
        'survival'
      )
  )
)
with check (
  exists (
    select 1
    from public.game_runs run
    where run.id =
        game_rounds.run_id
      and run.user_id =
        auth.uid()
      and run.mode in (
        'quick',
        'survival'
      )
  )
);


drop policy if exists
  "Users can create own game guesses"
  on public.game_guesses;

create policy
  "Users can create own casual game guesses"
on public.game_guesses
for insert
to authenticated
with check (
  exists (
    select 1
    from public.game_rounds round
    join public.game_runs run
      on run.id =
        round.run_id
    where round.id =
        game_guesses.round_id
      and run.user_id =
        auth.uid()
      and run.mode in (
        'quick',
        'survival'
      )
  )
);


drop policy if exists
  "Users can create own player unlocks"
  on public.player_unlocks;

create policy
  "Users can create own casual player unlocks"
on public.player_unlocks
for insert
to authenticated
with check (
  auth.uid() = user_id
  and first_mode in (
    'quick',
    'survival'
  )
);

commit;
