import "server-only";

import {
  z,
} from "zod";

import playersData from "@/data/players.json";
import {
  compareCareers,
} from "@/lib/game/compare";
import {
  getDebutDecade,
  type AttemptNumber,
} from "@/lib/game/clues";
import {
  GAME_LAUNCH_DATE,
  MAX_ATTEMPTS,
} from "@/lib/game/constants";
import {
  getDailySelection,
} from "@/lib/game/daily";
import {
  getDailyAvailableClues,
} from "@/lib/game/daily-clues";
import type {
  DailyComparisonStatus,
  DailyGameView,
  GuessPlayer,
} from "@/lib/game/daily-game";
import {
  playersSchema,
} from "@/lib/game/schema";
import type {
  Player,
} from "@/lib/game/types";
import {
  createClient,
} from "@/lib/supabase/server";

const DAILY_POOL_SIZE = 30;

const players =
  playersSchema.parse(
    playersData,
  );

const playersById =
  new Map(
    players.map(
      (player) => [
        player.id,
        player,
      ] as const,
    ),
  );

const guessPlayers:
  GuessPlayer[] =
  players.map(
    (player) => ({
      id: player.id,
      name: player.name,
      aliases: player.aliases,
    }),
  );

const dateKeySchema =
  z.string().regex(
    /^\d{4}-\d{2}-\d{2}$/,
  );

const dailyRpcStateSchema =
  z.object({
    daily_date:
      dateKeySchema,
    edition:
      z.number()
        .int()
        .positive(),
    guesses:
      z.array(
        z.string().min(1),
      )
        .max(MAX_ATTEMPTS),
    status:
      z.enum([
        "playing",
        "won",
        "lost",
      ]),
    score:
      z.number()
        .int()
        .nonnegative()
        .nullable(),
    streak:
      z.number()
        .int()
        .nonnegative(),
  });

const submittedDailyRpcStateSchema =
  dailyRpcStateSchema.extend({
    target_player_id:
      z.string()
        .min(1)
        .nullable(),
  });

type DailyRpcState =
  z.infer<
    typeof dailyRpcStateSchema
  >;

type SubmittedDailyRpcState =
  z.infer<
    typeof submittedDailyRpcStateSchema
  >;

function getFirstRpcRow(
  data: unknown,
): unknown {
  if (
    Array.isArray(
      data,
    )
  ) {
    return data[0] ?? null;
  }

  return data;
}

function getAttemptNumber(
  guessCount: number,
): AttemptNumber {
  const attempt =
    Math.min(
      Math.max(
        guessCount + 1,
        1,
      ),
      MAX_ATTEMPTS,
    );

  return attempt as AttemptNumber;
}

function getTargetPlayerByEdition(
  edition: number,
): Player {
  const dailyPlayers =
    players.slice(
      0,
      DAILY_POOL_SIZE,
    );

  const launchDateParts =
    GAME_LAUNCH_DATE
      .split("-")
      .map(Number);

  const launchYear =
    launchDateParts[0];
  const launchMonth =
    launchDateParts[1];
  const launchDay =
    launchDateParts[2];

  if (
    launchYear ===
      undefined ||
    launchMonth ===
      undefined ||
    launchDay ===
      undefined
  ) {
    throw new Error(
      "Data de lançamento do Daily inválida.",
    );
  }

  const orderDate =
    new Date(
      Date.UTC(
        launchYear,
        launchMonth - 1,
        launchDay +
          edition - 1,
        15,
        0,
        0,
      ),
    );

  const selection =
    getDailySelection({
      date:
        orderDate,
      launchDateKey:
        GAME_LAUNCH_DATE,
      totalPlayers:
        dailyPlayers.length,
    });

  const targetPlayer =
    dailyPlayers[
      selection.playerIndex
    ];

  if (
    targetPlayer ===
      undefined
  ) {
    throw new Error(
      "Jogador oficial do Daily não encontrado.",
    );
  }

  return targetPlayer;
}

function buildHistory(
  guesses:
    readonly string[],
  targetPlayer:
    Player,
) {
  return guesses.flatMap(
    (playerId) => {
      const guessedPlayer =
        playersById.get(
          playerId,
        );

      if (
        guessedPlayer ===
          undefined
      ) {
        return [];
      }

      const comparison =
        compareCareers(
          guessedPlayer.career,
          targetPlayer.career,
        );

      return [
        {
          playerId:
            guessedPlayer.id,
          playerName:
            guessedPlayer.name,
          career:
            guessedPlayer.career.map(
              (
                stop,
                index,
              ) => ({
                clubName:
                  stop.clubName,
                status:
                  (
                    comparison[
                      index
                    ]?.status ??
                    "gray"
                  ) as DailyComparisonStatus,
              }),
            ),
        },
      ];
    },
  );
}

function buildDailyGameView(
  state:
    DailyRpcState,
): DailyGameView {
  const targetPlayer =
    getTargetPlayerByEdition(
      state.edition,
    );

  const attempt =
    getAttemptNumber(
      state.guesses.length,
    );

  const availableClues =
    getDailyAvailableClues(
      attempt,
    );

  const hasClubs =
    availableClues.includes(
      "clubs",
    );

  const hasYears =
    availableClues.includes(
      "years",
    );

  const hasNationality =
    availableClues.includes(
      "nationality",
    );

  const hasPosition =
    availableClues.includes(
      "position",
    );

  const hasDebutDecade =
    availableClues.includes(
      "debut-decade",
    );

  const firstCareerStop =
    targetPlayer.career[0];

  return {
    dateKey:
      state.daily_date,
    edition:
      state.edition,
    guesses:
      state.guesses,
    status:
      state.status,
    score:
      state.score,
    streak:
      state.streak,
    availableClues:
      [...availableClues],
    clues: {
      career:
        hasClubs
          ? targetPlayer.career.map(
              (stop) => ({
                clubName:
                  stop.clubName,
                ...(hasYears
                  ? {
                      startYear:
                        stop.startYear,
                      endYear:
                        stop.endYear,
                    }
                  : {}),
              }),
            )
          : null,
      nationality:
        hasNationality
          ? targetPlayer.nationality
          : null,
      position:
        hasPosition
          ? targetPlayer.position
          : null,
      debutDecade:
        hasDebutDecade &&
        firstCareerStop !==
          undefined
          ? getDebutDecade(
              firstCareerStop.startYear,
            )
          : null,
    },
    routePoints:
      targetPlayer.career.map(
        (
          stop,
          index,
        ) => ({
          lat:
            stop.lat,
          lng:
            stop.lng,
          ...(index === 0 ||
          hasClubs
            ? {
                clubName:
                  stop.clubName,
                crest:
                  stop.crest,
              }
            : {}),
          ...(hasYears
            ? {
                startYear:
                  stop.startYear,
                endYear:
                  stop.endYear,
              }
            : {}),
        }),
      ),
    history:
      buildHistory(
        state.guesses,
        targetPlayer,
      ),
    resultPlayerName:
      state.status ===
        "playing"
        ? null
        : targetPlayer.name,
  };
}

function assertCompletedTarget(
  state:
    SubmittedDailyRpcState,
): void {
  if (
    state.status ===
      "playing"
  ) {
    return;
  }

  const targetPlayer =
    getTargetPlayerByEdition(
      state.edition,
    );

  if (
    state.target_player_id !==
      targetPlayer.id
  ) {
    throw new Error(
      "O alvo oficial retornado pelo servidor não corresponde ao Daily local.",
    );
  }
}

export function getDailyGuessPlayers():
  GuessPlayer[] {
  return guessPlayers.map(
    (player) => ({
      ...player,
      aliases:
        [...player.aliases],
    }),
  );
}

export async function getDailyChallengeView():
  Promise<DailyGameView> {
  const supabase =
    await createClient();

  const {
    data,
    error,
  } =
    await supabase.rpc(
      "get_daily_challenge_state",
    );

  if (
    error !== null
  ) {
    throw new Error(
      "Não foi possível carregar o desafio diário.",
      {
        cause: error,
      },
    );
  }

  const state =
    dailyRpcStateSchema.parse(
      getFirstRpcRow(
        data,
      ),
    );

  return buildDailyGameView(
    state,
  );
}

export async function submitDailyGuessOnServer(
  playerId: string,
): Promise<DailyGameView> {
  const normalizedPlayerId =
    playerId.trim();

  if (
    normalizedPlayerId ===
      "" ||
    !playersById.has(
      normalizedPlayerId,
    )
  ) {
    throw new Error(
      "Jogador selecionado inválido.",
    );
  }

  const supabase =
    await createClient();

  const {
    data,
    error,
  } =
    await supabase.rpc(
      "submit_daily_guess",
      {
        p_player_id:
          normalizedPlayerId,
      },
    );

  if (
    error !== null
  ) {
    throw new Error(
      "Não foi possível registrar o palpite.",
      {
        cause: error,
      },
    );
  }

  const state =
    submittedDailyRpcStateSchema.parse(
      getFirstRpcRow(
        data,
      ),
    );

  assertCompletedTarget(
    state,
  );

  return buildDailyGameView(
    state,
  );
}
