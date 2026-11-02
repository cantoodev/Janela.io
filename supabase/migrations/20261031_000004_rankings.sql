create table if not exists public.ranking_daily_pool (
  slot smallint primary key,
  player_id text not null unique,
  fame numeric(6, 5) not null,
  constraint ranking_daily_pool_slot_check
    check (slot >= 1),
  constraint ranking_daily_pool_fame_check
    check (fame >= 0 and fame <= 1)
);

alter table public.ranking_daily_pool
  enable row level security;

create table if not exists public.daily_rank_scores (
  user_id uuid not null references auth.users(id) on delete cascade,
  run_id uuid not null unique references public.game_runs(id) on delete cascade,
  daily_date date not null,
  edition integer not null,
  score integer not null,
  attempts_used smallint not null,
  won boolean not null,
  streak integer not null,
  verified_at timestamptz not null default now(),
  primary key (user_id, daily_date),
  constraint daily_rank_scores_edition_check
    check (edition >= 1),
  constraint daily_rank_scores_score_check
    check (score >= 0 and score <= 2250),
  constraint daily_rank_scores_attempts_check
    check (attempts_used between 1 and 6),
  constraint daily_rank_scores_streak_check
    check (streak >= 0)
);

create index if not exists daily_rank_scores_date_score_idx
  on public.daily_rank_scores (
    daily_date desc,
    score desc
  );

create index if not exists daily_rank_scores_user_date_idx
  on public.daily_rank_scores (
    user_id,
    daily_date desc
  );

alter table public.daily_rank_scores
  enable row level security;

revoke all
  on public.ranking_daily_pool
  from anon, authenticated;

revoke all
  on public.daily_rank_scores
  from anon, authenticated;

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
    gr.edition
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

  if v_daily_date < date '2026-10-30' then
    raise exception 'daily date predates launch';
  end if;

  if v_daily_date > v_today then
    raise exception 'future daily runs cannot be ranked';
  end if;

  v_expected_edition :=
    (v_daily_date - date '2026-10-30') + 1;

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

revoke all
  on function public.publish_daily_rank_score(uuid)
  from public;

grant execute
  on function public.publish_daily_rank_score(uuid)
  to authenticated;

create or replace function public.backfill_my_daily_rank_scores()
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid;
  v_run record;
  v_before_count integer;
  v_after_count integer;
begin
  v_user_id := auth.uid();

  if v_user_id is null then
    raise exception 'authentication required';
  end if;

  select count(*)::integer
  into v_before_count
  from public.daily_rank_scores drs
  where drs.user_id = v_user_id;

  for v_run in
    select gr.id
    from public.game_runs gr
    where gr.user_id = v_user_id
      and gr.mode = 'daily'
    order by
      gr.daily_date
  loop
    begin
      perform *
      from public.publish_daily_rank_score(
        v_run.id
      );
    exception
      when others then
        null;
    end;
  end loop;

  select count(*)::integer
  into v_after_count
  from public.daily_rank_scores drs
  where drs.user_id = v_user_id;

  return
    v_after_count -
    v_before_count;
end;
$$;

revoke all
  on function public.backfill_my_daily_rank_scores()
  from public;

grant execute
  on function public.backfill_my_daily_rank_scores()
  to authenticated;

create or replace function public.get_daily_leaderboard(
  p_period text default 'month',
  p_limit integer default 100
)
returns table (
  "position" bigint,
  user_id uuid,
  username text,
  display_name text,
  total_score bigint,
  wins bigint,
  games bigint,
  best_score integer
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_today date;
  v_limit integer;
begin
  if p_period not in (
    'today',
    'month',
    'all'
  ) then
    raise exception 'invalid ranking period';
  end if;

  v_today :=
    timezone(
      'America/Sao_Paulo',
      now()
    )::date;

  v_limit :=
    greatest(
      1,
      least(
        coalesce(
          p_limit,
          100
        ),
        100
      )
    );

  return query
  with filtered as (
    select drs.*
    from public.daily_rank_scores drs
    where
      case p_period
        when 'today' then
          drs.daily_date = v_today
        when 'month' then
          drs.daily_date >=
            date_trunc(
              'month',
              v_today::timestamp
            )::date
        else
          true
      end
  ),
  aggregated as (
    select
      f.user_id,
      sum(
        f.score
      )::bigint as total_score,
      count(*)
        filter (
          where f.won
        )::bigint as wins,
      count(*)::bigint as games,
      max(
        f.score
      )::integer as best_score
    from filtered f
    group by f.user_id
  ),
  ranked as (
    select
      rank() over (
        order by
          a.total_score desc,
          a.wins desc,
          a.best_score desc,
          a.user_id
      ) as "position",
      a.*
    from aggregated a
  )
  select
    r."position",
    r.user_id,
    p.username,
    coalesce(
      nullif(
        btrim(
          p.display_name
        ),
        ''
      ),
      p.username,
      'Jogador'
    ) as display_name,
    r.total_score,
    r.wins,
    r.games,
    r.best_score
  from ranked r
  left join public.profiles p
    on p.id = r.user_id
  order by
    r."position",
    r.user_id
  limit v_limit;
end;
$$;

revoke all
  on function public.get_daily_leaderboard(text, integer)
  from public;

grant execute
  on function public.get_daily_leaderboard(text, integer)
  to authenticated;

create or replace function public.get_my_daily_rank(
  p_period text default 'month'
)
returns table (
  "position" bigint,
  user_id uuid,
  username text,
  display_name text,
  total_score bigint,
  wins bigint,
  games bigint,
  best_score integer
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid;
  v_today date;
begin
  v_user_id := auth.uid();

  if v_user_id is null then
    raise exception 'authentication required';
  end if;

  if p_period not in (
    'today',
    'month',
    'all'
  ) then
    raise exception 'invalid ranking period';
  end if;

  v_today :=
    timezone(
      'America/Sao_Paulo',
      now()
    )::date;

  return query
  with filtered as (
    select drs.*
    from public.daily_rank_scores drs
    where
      case p_period
        when 'today' then
          drs.daily_date = v_today
        when 'month' then
          drs.daily_date >=
            date_trunc(
              'month',
              v_today::timestamp
            )::date
        else
          true
      end
  ),
  aggregated as (
    select
      f.user_id,
      sum(
        f.score
      )::bigint as total_score,
      count(*)
        filter (
          where f.won
        )::bigint as wins,
      count(*)::bigint as games,
      max(
        f.score
      )::integer as best_score
    from filtered f
    group by f.user_id
  ),
  ranked as (
    select
      rank() over (
        order by
          a.total_score desc,
          a.wins desc,
          a.best_score desc,
          a.user_id
      ) as "position",
      a.*
    from aggregated a
  )
  select
    r."position",
    r.user_id,
    p.username,
    coalesce(
      nullif(
        btrim(
          p.display_name
        ),
        ''
      ),
      p.username,
      'Jogador'
    ) as display_name,
    r.total_score,
    r.wins,
    r.games,
    r.best_score
  from ranked r
  left join public.profiles p
    on p.id = r.user_id
  where r.user_id = v_user_id
  limit 1;
end;
$$;

revoke all
  on function public.get_my_daily_rank(text)
  from public;

grant execute
  on function public.get_my_daily_rank(text)
  to authenticated;
