import "server-only";

import {
  rankingEntriesSchema,
  type RankingEntry,
  type RankingPeriod,
} from "@/lib/ranking";
import {
  createClient,
} from "@/lib/supabase/server";

export type RankingSnapshot = {
  entries:
    RankingEntry[];
  me:
    RankingEntry | null;
};

export async function loadDailyRanking(
  period:
    RankingPeriod,
): Promise<RankingSnapshot> {
  const supabase =
    await createClient();

  const backfillResult =
    await supabase.rpc(
      "backfill_my_daily_rank_scores",
    );

  if (
    backfillResult.error !==
    null
  ) {
    throw new Error(
      backfillResult
        .error.message,
    );
  }

  const [
    leaderboardResult,
    myRankResult,
  ] =
    await Promise.all([
      supabase.rpc(
        "get_daily_leaderboard",
        {
          p_period:
            period,
          p_limit:
            100,
        },
      ),
      supabase.rpc(
        "get_my_daily_rank",
        {
          p_period:
            period,
        },
      ),
    ]);

  if (
    leaderboardResult.error !==
    null
  ) {
    throw new Error(
      leaderboardResult
        .error.message,
    );
  }

  if (
    myRankResult.error !==
    null
  ) {
    throw new Error(
      myRankResult
        .error.message,
    );
  }

  const entries =
    rankingEntriesSchema.parse(
      leaderboardResult.data ??
        [],
    );

  const myRows =
    rankingEntriesSchema.parse(
      myRankResult.data ??
        [],
    );

  return {
    entries,
    me:
      myRows[0] ??
      null,
  };
}
