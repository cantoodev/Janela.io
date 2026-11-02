begin;

-- Janela.io
-- Hotfix de pré-lançamento:
-- sincroniza as funções server-authoritative do Daily com a data oficial
-- de lançamento sem substituir nenhuma outra alteração já aplicada nelas.

do $$
declare
  v_definition text;
begin
  v_definition :=
    pg_get_functiondef(
      'public.ensure_daily_challenge_internal()'::regprocedure
    );

  if position(
    '2026-10-30'
    in v_definition
  ) > 0 then
    execute replace(
      v_definition,
      '2026-10-30',
      '2026-11-02'
    );
  elsif position(
    '2026-11-02'
    in v_definition
  ) = 0 then
    raise exception
      'ensure_daily_challenge_internal possui uma data de lançamento inesperada';
  end if;
end;
$$;

do $$
declare
  v_definition text;
begin
  v_definition :=
    pg_get_functiondef(
      'public.publish_daily_rank_score(uuid)'::regprocedure
    );

  if position(
    '2026-10-30'
    in v_definition
  ) > 0 then
    execute replace(
      v_definition,
      '2026-10-30',
      '2026-11-02'
    );
  elsif position(
    '2026-11-02'
    in v_definition
  ) = 0 then
    raise exception
      'publish_daily_rank_score possui uma data de lançamento inesperada';
  end if;
end;
$$;

-- Mantém as funções internas protegidas contra chamada direta.
revoke all
  on function public.ensure_daily_challenge_internal()
  from public, anon, authenticated;

revoke all
  on function public.publish_daily_rank_score(uuid)
  from public, anon, authenticated;

-- Validação final dentro da mesma transação.
do $$
declare
  v_ensure_definition text;
  v_publish_definition text;
begin
  v_ensure_definition :=
    pg_get_functiondef(
      'public.ensure_daily_challenge_internal()'::regprocedure
    );

  v_publish_definition :=
    pg_get_functiondef(
      'public.publish_daily_rank_score(uuid)'::regprocedure
    );

  if position(
    '2026-11-02'
    in v_ensure_definition
  ) = 0
  or position(
    '2026-10-30'
    in v_ensure_definition
  ) > 0 then
    raise exception
      'falha ao atualizar ensure_daily_challenge_internal';
  end if;

  if position(
    '2026-11-02'
    in v_publish_definition
  ) = 0
  or position(
    '2026-10-30'
    in v_publish_definition
  ) > 0 then
    raise exception
      'falha ao atualizar publish_daily_rank_score';
  end if;
end;
$$;

commit;

-- Resultado esperado: true / true.
select
  position(
    '2026-11-02'
    in pg_get_functiondef(
      'public.ensure_daily_challenge_internal()'::regprocedure
    )
  ) > 0 as ensure_launch_date_ok,
  position(
    '2026-11-02'
    in pg_get_functiondef(
      'public.publish_daily_rank_score(uuid)'::regprocedure
    )
  ) > 0 as publish_launch_date_ok;
