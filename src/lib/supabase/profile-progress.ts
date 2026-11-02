import { z } from "zod";

import { createClient } from "@/lib/supabase/server";

const dailyRoundSchema =
  z.object({
    status: z.enum([
      "playing",
      "won",
      "lost",
    ]),
    attempts_used: z
      .number()
      .int()
      .min(0)
      .max(6),
  });

const dailyRunSchema =
  z.object({
    id: z.string().uuid(),
    daily_date: z.string(),
    daily_edition: z
      .number()
      .int()
      .positive(),
    score: z
      .number()
      .int()
      .nonnegative(),
    game_rounds: z.array(
      dailyRoundSchema,
    ),
  });

const dailyRunsSchema =
  z.array(
    dailyRunSchema,
  );

export type ProfileRecentGame = {
  dateKey: string;
  edition: number;
  won: boolean;
  attemptsUsed: number;
  score: number;
};

export type ProfileProgressStats = {
  streak: number;
  totalGames: number;
  wins: number;
  winRate: number;
  bestScore: number;
  recentGames:
    ProfileRecentGame[];
};

type GetProfileProgressStatsInput = {
  userId: string;
  currentDateKey: string;
};

function parseDateKey(
  dateKey: string,
): number {
  return Date.parse(
    `${dateKey}T12:00:00Z`,
  );
}

function getDayDifference(
  laterDateKey: string,
  earlierDateKey: string,
): number {
  const millisecondsPerDay =
    24 * 60 * 60 * 1000;

  return Math.round(
    (parseDateKey(
      laterDateKey,
    ) -
      parseDateKey(
        earlierDateKey,
      )) /
      millisecondsPerDay,
  );
}

function calculateCurrentStreak(
  dateKeys: string[],
  currentDateKey: string,
): number {
  const uniqueDates = [
    ...new Set(dateKeys),
  ].sort(
    (left, right) =>
      right.localeCompare(
        left,
      ),
  );

  const latestDate =
    uniqueDates[0];

  if (
    latestDate === undefined
  ) {
    return 0;
  }

  const latestGap =
    getDayDifference(
      currentDateKey,
      latestDate,
    );

  if (
    latestGap < 0 ||
    latestGap > 1
  ) {
    return 0;
  }

  let streak = 1;

  for (
    let index = 1;
    index < uniqueDates.length;
    index += 1
  ) {
    const previousDate =
      uniqueDates[
        index - 1
      ];

    const currentDate =
      uniqueDates[index];

    if (
      previousDate ===
        undefined ||
      currentDate === undefined
    ) {
      break;
    }

    const difference =
      getDayDifference(
        previousDate,
        currentDate,
      );

    if (difference !== 1) {
      break;
    }

    streak += 1;
  }

  return streak;
}

export async function getProfileProgressStats({
  userId,
  currentDateKey,
}: GetProfileProgressStatsInput): Promise<ProfileProgressStats> {
  const supabase =
    await createClient();

  const {
    data,
    error,
  } =
    await supabase
      .from("game_runs")
      .select(`
        id,
        daily_date,
        daily_edition,
        score,
        game_rounds (
          status,
          attempts_used
        )
      `)
      .eq(
        "user_id",
        userId,
      )
      .eq(
        "mode",
        "daily",
      )
      .eq(
        "status",
        "completed",
      )
      .order(
        "daily_date",
        {
          ascending: false,
        },
      );

  if (error !== null) {
    throw new Error(
      "Não foi possível carregar as estatísticas do perfil.",
      {
        cause: error,
      },
    );
  }

  const runs =
    dailyRunsSchema.parse(
      data,
    );

  const games:
    ProfileRecentGame[] =
    [];

  for (const run of runs) {
    const round =
      run.game_rounds.find(
        (item) =>
          item.status ===
            "won" ||
          item.status ===
            "lost",
      );

    if (
      round === undefined
    ) {
      continue;
    }

    games.push({
      dateKey:
        run.daily_date,
      edition:
        run.daily_edition,
      won:
        round.status ===
        "won",
      attemptsUsed:
        round.attempts_used,
      score:
        run.score,
    });
  }

  const totalGames =
    games.length;

  const wins =
    games.filter(
      (game) => game.won,
    ).length;

  const winRate =
    totalGames === 0
      ? 0
      : Math.round(
          (wins /
            totalGames) *
            100,
        );

  const bestScore =
    games.reduce(
      (
        highestScore,
        game,
      ) =>
        Math.max(
          highestScore,
          game.score,
        ),
      0,
    );

  const streak =
    calculateCurrentStreak(
      games.map(
        (game) =>
          game.dateKey,
      ),
      currentDateKey,
    );

  return {
    streak,
    totalGames,
    wins,
    winRate,
    bestScore,
    recentGames:
      games.slice(
        0,
        5,
      ),
  };
}