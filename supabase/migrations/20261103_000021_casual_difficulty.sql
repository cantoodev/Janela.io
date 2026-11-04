begin;

-- ============================================================
-- Dificuldade apenas para os modos casuais.
-- Daily permanece server-authoritative e usa difficulty = null.
-- ============================================================

alter table public.game_runs
  add column if not exists difficulty text;

-- Runs casuais criadas antes desta migration passam a ser Médio.
update public.game_runs
set difficulty =
  'medium'
where mode in (
    'quick',
    'survival'
  )
  and difficulty is null;

alter table public.game_runs
  drop constraint if exists game_runs_difficulty_check;

alter table public.game_runs
  add constraint game_runs_difficulty_check
  check (
    (
      mode = 'daily'
      and difficulty is null
    )
    or (
      mode in (
        'quick',
        'survival'
      )
      and difficulty in (
        'easy',
        'medium',
        'hard'
      )
    )
  );

create index if not exists game_runs_user_mode_difficulty_playing_idx
  on public.game_runs (
    user_id,
    mode,
    difficulty,
    started_at desc
  )
  where status = 'playing';

-- Impede alteração da dificuldade depois que a run foi criada.
-- Isso mantém o nível travado no Quick e durante toda a sequência Survival.
create or replace function public.prevent_game_run_difficulty_change()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if new.difficulty is distinct from
    old.difficulty then
    raise exception
      'game run difficulty cannot be changed';
  end if;

  return new;
end;
$$;

revoke all
  on function public.prevent_game_run_difficulty_change()
  from public;

drop trigger if exists
  game_runs_lock_difficulty
  on public.game_runs;

create trigger game_runs_lock_difficulty
before update of difficulty
on public.game_runs
for each row
execute function public.prevent_game_run_difficulty_change();

-- Nenhuma policy é alterada aqui.
-- As policies da migration 000011 continuam limitando escrita direta
-- a Quick/Survival, enquanto Daily continua exclusivamente pelas RPCs.

commit;
