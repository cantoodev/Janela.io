-- Janela.io - ONE-TIME PRE-LAUNCH RESET
-- Official launch date: 2026-11-02
--
-- Run manually in Supabase SQL Editor only when you are ready to erase test activity.
-- This file deliberately is NOT a migration.
--
-- PRESERVED:
--   auth.users
--   public.profiles
--   public.chat_roles
--   public.chat_blocked_words
--   public.ranking_daily_pool
--   storage objects / avatars
--
-- DELETED:
--   all Daily / Quick / Survival runs, rounds and guesses
--   all verified Daily ranking scores
--   all player unlocks
--   chat messages, pins, announcements, sanctions and moderation logs

begin;

-- Chat test content / moderation history.
delete from public.chat_moderation_log;
delete from public.chat_pins;
delete from public.chat_announcements;
delete from public.chat_sanctions;
delete from public.chat_messages;

-- Competitive and game test activity.
delete from public.daily_rank_scores;
delete from public.player_unlocks;
delete from public.game_guesses;
delete from public.game_rounds;
delete from public.game_runs;

commit;

-- Verification: all counters below must be zero.
select
  (select count(*) from public.game_runs) as game_runs,
  (select count(*) from public.game_rounds) as game_rounds,
  (select count(*) from public.game_guesses) as game_guesses,
  (select count(*) from public.daily_rank_scores) as daily_rank_scores,
  (select count(*) from public.player_unlocks) as player_unlocks,
  (select count(*) from public.chat_messages) as chat_messages,
  (select count(*) from public.chat_pins) as chat_pins,
  (select count(*) from public.chat_announcements) as chat_announcements,
  (select count(*) from public.chat_sanctions) as chat_sanctions,
  (select count(*) from public.chat_moderation_log) as chat_moderation_log;

-- These configuration/account tables should remain populated as applicable.
select
  (select count(*) from auth.users) as auth_users,
  (select count(*) from public.profiles) as profiles,
  (select count(*) from public.ranking_daily_pool) as ranking_daily_pool,
  (select count(*) from public.chat_roles) as chat_roles,
  (select count(*) from public.chat_blocked_words) as chat_blocked_words;
