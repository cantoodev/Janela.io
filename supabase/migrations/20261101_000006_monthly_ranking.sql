create index if not exists daily_rank_scores_month_user_idx
  on public.daily_rank_scores (
    daily_date,
    user_id
  );

create or replace function public.get_monthly_leaderboard()
returns table (
  "position" bigint,
  user_id uuid,
  username text,
  display_name text,
  avatar_path text,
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
  v_month_start date;
  v_next_month date;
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

  v_month_start :=
    date_trunc(
      'month',
      v_today::timestamp
    )::date;

  v_next_month :=
    (
      v_month_start
      + interval '1 month'
    )::date;

  return query
  with monthly as (
    select
      drs.user_id,
      drs.score,
      drs.won
    from public.daily_rank_scores drs
    where drs.daily_date >= v_month_start
      and drs.daily_date < v_next_month
  ),
  aggregated as (
    select
      m.user_id,
      sum(
        m.score
      )::bigint as total_score,
      count(*)
        filter (
          where m.won
        )::bigint as wins,
      count(*)::bigint as games,
      max(
        m.score
      )::integer as best_score
    from monthly m
    group by
      m.user_id
  ),
  ranked as (
    select
      row_number() over (
        order by
          a.total_score desc,
          a.wins desc,
          a.best_score desc,
          a.games desc,
          a.user_id
      )::bigint as "position",
      a.user_id,
      a.total_score,
      a.wins,
      a.games,
      a.best_score
    from aggregated a
    where a.total_score > 0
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
    p.avatar_path,
    r.total_score,
    r.wins,
    r.games,
    r.best_score
  from ranked r
  left join public.profiles p
    on p.id = r.user_id
  order by
    r."position";
end;
$$;

revoke all
  on function public.get_monthly_leaderboard()
  from public;

grant execute
  on function public.get_monthly_leaderboard()
  to authenticated;

create or replace function public.get_my_monthly_rank()
returns table (
  "position" bigint,
  user_id uuid,
  username text,
  display_name text,
  avatar_path text,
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
  v_month_start date;
  v_next_month date;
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

  v_month_start :=
    date_trunc(
      'month',
      v_today::timestamp
    )::date;

  v_next_month :=
    (
      v_month_start
      + interval '1 month'
    )::date;

  return query
  with monthly as (
    select
      drs.user_id,
      drs.score,
      drs.won
    from public.daily_rank_scores drs
    where drs.daily_date >= v_month_start
      and drs.daily_date < v_next_month
  ),
  aggregated as (
    select
      m.user_id,
      sum(
        m.score
      )::bigint as total_score,
      count(*)
        filter (
          where m.won
        )::bigint as wins,
      count(*)::bigint as games,
      max(
        m.score
      )::integer as best_score
    from monthly m
    group by
      m.user_id
  ),
  ranked as (
    select
      row_number() over (
        order by
          a.total_score desc,
          a.wins desc,
          a.best_score desc,
          a.games desc,
          a.user_id
      )::bigint as "position",
      a.user_id
    from aggregated a
    where a.total_score > 0
  )
  select
    r."position",
    a.user_id,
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
    p.avatar_path,
    a.total_score,
    a.wins,
    a.games,
    a.best_score
  from aggregated a
  left join ranked r
    on r.user_id = a.user_id
  left join public.profiles p
    on p.id = a.user_id
  where a.user_id = v_user_id
  limit 1;
end;
$$;

revoke all
  on function public.get_my_monthly_rank()
  from public;

grant execute
  on function public.get_my_monthly_rank()
  to authenticated;
