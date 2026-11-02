-- Janela.io - post-launch-date verification
-- Run after applying migration 000014, before the destructive reset if desired.

select
  timezone('America/Sao_Paulo', now())::date as sao_paulo_today,
  date '2026-11-02' as official_launch_date,
  (timezone('America/Sao_Paulo', now())::date - date '2026-11-02') + 1 as expected_edition_today;

select pg_get_functiondef(
  'public.ensure_daily_challenge_internal()'::regprocedure
);

select pg_get_functiondef(
  'public.publish_daily_rank_score(uuid)'::regprocedure
);

select
  count(*) as pool_size,
  min(slot) as first_slot,
  max(slot) as last_slot
from public.ranking_daily_pool;
