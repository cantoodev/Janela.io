begin;

create or replace function public.get_my_casual_daily_score(
  p_mode text
)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid;
  v_today date;
  v_score integer;
begin
  v_user_id :=
    auth.uid();

  if v_user_id is null then
    raise exception
      'authentication required';
  end if;

  if p_mode not in (
    'quick',
    'survival'
  ) then
    raise exception
      'invalid casual mode';
  end if;

  v_today :=
    timezone(
      'America/Sao_Paulo',
      now()
    )::date;

  select
    coalesce(
      sum(game_round.score),
      0
    )::integer
  into
    v_score
  from public.game_rounds game_round
  join public.game_runs game_run
    on game_run.id =
      game_round.run_id
  where game_run.user_id =
      v_user_id
    and game_run.mode =
      p_mode
    and game_round.completed_at
      is not null
    and timezone(
      'America/Sao_Paulo',
      game_round.completed_at
    )::date =
      v_today;

  return
    coalesce(
      v_score,
      0
    );
end;
$$;

revoke all
  on function public.get_my_casual_daily_score(text)
  from public;

grant execute
  on function public.get_my_casual_daily_score(text)
  to authenticated;

commit;
