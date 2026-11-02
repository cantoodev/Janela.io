begin;

-- ============================================================
-- Ranking publish hardening
--
-- O Daily server-authoritative já publica o ranking internamente
-- por meio de submit_daily_guess() / get_daily_challenge_state().
-- O cliente não precisa mais executar estas funções diretamente.
-- ============================================================

revoke all
  on function public.publish_daily_rank_score(uuid)
  from public, anon, authenticated;

revoke all
  on function public.backfill_my_daily_rank_scores()
  from public, anon, authenticated;

commit;
