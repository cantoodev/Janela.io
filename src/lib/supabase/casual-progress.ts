"use client";

import { z } from "zod";

import {
  SURVIVAL_STARTING_LIVES,
} from "@/lib/game/constants";
import {
  getModePlayerIndex,
} from "@/lib/game/mode-selection";
import type {
  Player,
} from "@/lib/game/types";
import { createClient } from "@/lib/supabase/client";

type CasualMode =
  | "quick"
  | "survival";

const runSchema =
  z.object({
    id: z.string().uuid(),
    user_id:
      z.string().uuid(),
    mode: z.enum([
      "quick",
      "survival",
    ]),
    status: z.enum([
      "playing",
      "completed",
      "abandoned",
    ]),
    lives_remaining: z
      .number()
      .int()
      .min(0)
      .max(
        SURVIVAL_STARTING_LIVES,
      )
      .nullable(),
    score: z
      .number()
      .int()
      .nonnegative(),
    started_at:
      z.string(),
    completed_at:
      z
        .string()
        .nullable(),
  });

const roundSchema =
  z.object({
    id: z.string().uuid(),
    run_id:
      z.string().uuid(),
    round_number: z
      .number()
      .int()
      .positive(),
    target_player_id:
      z.string().min(1),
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
    score: z
      .number()
      .int()
      .nonnegative(),
    started_at:
      z.string(),
    completed_at:
      z
        .string()
        .nullable(),
  });

const guessSchema =
  z.object({
    id: z
      .number()
      .int()
      .positive(),
    round_id:
      z.string().uuid(),
    attempt_number: z
      .number()
      .int()
      .min(1)
      .max(6),
    player_id:
      z.string().min(1),
    created_at:
      z.string(),
  });

const existingGuessSchema =
  z.object({
    player_id:
      z.string().min(1),
  });

const dailyScoreSchema =
  z
    .number()
    .int()
    .nonnegative();

type CasualRun =
  z.infer<
    typeof runSchema
  >;

type CasualRound =
  z.infer<
    typeof roundSchema
  >;

export type QuickProgress = {
  runId: string;
  roundId: string;
  targetPlayerId: string;
  guesses: string[];
  status:
    | "playing"
    | "won"
    | "lost";
  score: number;
  dailyScore: number;
};

export type SurvivalProgress = {
  runId: string;
  roundId: string;
  roundNumber: number;
  targetPlayerId: string;
  guesses: string[];
  status:
    | "playing"
    | "won"
    | "lost";
  roundScore: number;
  totalScore: number;
  dailyScore: number;
  livesRemaining: number;
  runCompleted: boolean;
};

async function getUserId():
  Promise<string> {
  const supabase =
    createClient();

  const {
    data: {
      user,
    },
    error,
  } =
    await supabase.auth.getUser();

  if (
    error !== null ||
    user === null
  ) {
    throw new Error(
      "Usuário não autenticado.",
      {
        cause:
          error ??
          undefined,
      },
    );
  }

  return user.id;
}

async function getCasualDailyScore(
  mode: CasualMode,
): Promise<number> {
  const supabase =
    createClient();

  const {
    data,
    error,
  } =
    await supabase.rpc(
      "get_my_casual_daily_score",
      {
        p_mode:
          mode,
      },
    );

  if (error !== null) {
    throw new Error(
      "Não foi possível carregar a pontuação de hoje.",
      {
        cause: error,
      },
    );
  }

  return dailyScoreSchema.parse(
    data,
  );
}

async function findLatestPlayingRun(
  userId: string,
  mode: CasualMode,
): Promise<CasualRun | null> {
  const supabase =
    createClient();

  const {
    data,
    error,
  } =
    await supabase
      .from("game_runs")
      .select(
        [
          "id",
          "user_id",
          "mode",
          "status",
          "lives_remaining",
          "score",
          "started_at",
          "completed_at",
        ].join(","),
      )
      .eq(
        "user_id",
        userId,
      )
      .eq(
        "mode",
        mode,
      )
      .eq(
        "status",
        "playing",
      )
      .order(
        "started_at",
        {
          ascending:
            false,
        },
      )
      .limit(1)
      .maybeSingle();

  if (error !== null) {
    throw new Error(
      "Não foi possível carregar a partida.",
      {
        cause: error,
      },
    );
  }

  if (data === null) {
    return null;
  }

  return runSchema.parse(
    data,
  );
}

async function findRun(
  runId: string,
): Promise<CasualRun | null> {
  const supabase =
    createClient();

  const {
    data,
    error,
  } =
    await supabase
      .from("game_runs")
      .select(
        [
          "id",
          "user_id",
          "mode",
          "status",
          "lives_remaining",
          "score",
          "started_at",
          "completed_at",
        ].join(","),
      )
      .eq(
        "id",
        runId,
      )
      .maybeSingle();

  if (error !== null) {
    throw new Error(
      "Não foi possível carregar a partida.",
      {
        cause: error,
      },
    );
  }

  if (data === null) {
    return null;
  }

  return runSchema.parse(
    data,
  );
}

async function createRun(
  userId: string,
  mode: CasualMode,
): Promise<CasualRun> {
  const supabase =
    createClient();

  const {
    data,
    error,
  } =
    await supabase
      .from("game_runs")
      .insert({
        user_id:
          userId,
        mode,
        status:
          "playing",
        lives_remaining:
          mode ===
          "survival"
            ? SURVIVAL_STARTING_LIVES
            : null,
        score: 0,
      })
      .select(
        [
          "id",
          "user_id",
          "mode",
          "status",
          "lives_remaining",
          "score",
          "started_at",
          "completed_at",
        ].join(","),
      )
      .single();

  if (error !== null) {
    throw new Error(
      "Não foi possível criar a partida.",
      {
        cause: error,
      },
    );
  }

  return runSchema.parse(
    data,
  );
}

async function findRound(
  runId: string,
  roundNumber: number,
): Promise<CasualRound | null> {
  const supabase =
    createClient();

  const {
    data,
    error,
  } =
    await supabase
      .from(
        "game_rounds",
      )
      .select(
        [
          "id",
          "run_id",
          "round_number",
          "target_player_id",
          "status",
          "attempts_used",
          "score",
          "started_at",
          "completed_at",
        ].join(","),
      )
      .eq(
        "run_id",
        runId,
      )
      .eq(
        "round_number",
        roundNumber,
      )
      .maybeSingle();

  if (error !== null) {
    throw new Error(
      "Não foi possível carregar a rodada.",
      {
        cause: error,
      },
    );
  }

  if (data === null) {
    return null;
  }

  return roundSchema.parse(
    data,
  );
}

async function loadRounds(
  runId: string,
): Promise<CasualRound[]> {
  const supabase =
    createClient();

  const {
    data,
    error,
  } =
    await supabase
      .from(
        "game_rounds",
      )
      .select(
        [
          "id",
          "run_id",
          "round_number",
          "target_player_id",
          "status",
          "attempts_used",
          "score",
          "started_at",
          "completed_at",
        ].join(","),
      )
      .eq(
        "run_id",
        runId,
      )
      .order(
        "round_number",
        {
          ascending:
            true,
        },
      );

  if (error !== null) {
    throw new Error(
      "Não foi possível carregar as rodadas.",
      {
        cause: error,
      },
    );
  }

  return z
    .array(
      roundSchema,
    )
    .parse(
      data,
    );
}

function getTargetPlayer(
  runId: string,
  roundNumber: number,
  players:
    readonly Player[],
): Player {
  const playerIndex =
    getModePlayerIndex({
      seed:
        runId,
      roundNumber,
      totalPlayers:
        players.length,
    });

  const player =
    players[
      playerIndex
    ];

  if (
    player === undefined
  ) {
    throw new Error(
      "Jogador da rodada não encontrado.",
    );
  }

  return player;
}

async function createRound(
  runId: string,
  roundNumber: number,
  players:
    readonly Player[],
): Promise<CasualRound> {
  const existing =
    await findRound(
      runId,
      roundNumber,
    );

  if (
    existing !== null
  ) {
    return existing;
  }

  const targetPlayer =
    getTargetPlayer(
      runId,
      roundNumber,
      players,
    );

  const supabase =
    createClient();

  const {
    data,
    error,
  } =
    await supabase
      .from(
        "game_rounds",
      )
      .insert({
        run_id:
          runId,
        round_number:
          roundNumber,
        target_player_id:
          targetPlayer.id,
        status:
          "playing",
        attempts_used: 0,
        score: 0,
      })
      .select(
        [
          "id",
          "run_id",
          "round_number",
          "target_player_id",
          "status",
          "attempts_used",
          "score",
          "started_at",
          "completed_at",
        ].join(","),
      )
      .single();

  if (error !== null) {
    if (
      error.code ===
      "23505"
    ) {
      const concurrent =
        await findRound(
          runId,
          roundNumber,
        );

      if (
        concurrent !==
        null
      ) {
        return concurrent;
      }
    }

    throw new Error(
      "Não foi possível criar a rodada.",
      {
        cause: error,
      },
    );
  }

  return roundSchema.parse(
    data,
  );
}

async function loadGuesses(
  roundId: string,
): Promise<string[]> {
  const supabase =
    createClient();

  const {
    data,
    error,
  } =
    await supabase
      .from(
        "game_guesses",
      )
      .select(
        [
          "id",
          "round_id",
          "attempt_number",
          "player_id",
          "created_at",
        ].join(","),
      )
      .eq(
        "round_id",
        roundId,
      )
      .order(
        "attempt_number",
        {
          ascending:
            true,
        },
      );

  if (error !== null) {
    throw new Error(
      "Não foi possível carregar os palpites.",
      {
        cause: error,
      },
    );
  }

  return z
    .array(
      guessSchema,
    )
    .parse(
      data,
    )
    .map(
      (guess) =>
        guess.player_id,
    );
}

export async function saveCasualGuess({
  roundId,
  attemptNumber,
  playerId,
}: {
  roundId: string;
  attemptNumber: number;
  playerId: string;
}): Promise<void> {
  const supabase =
    createClient();

  const {
    error,
  } =
    await supabase
      .from(
        "game_guesses",
      )
      .insert({
        round_id:
          roundId,
        attempt_number:
          attemptNumber,
        player_id:
          playerId,
      });

  if (error === null) {
    return;
  }

  if (
    error.code !==
    "23505"
  ) {
    throw new Error(
      "Não foi possível salvar o palpite.",
      {
        cause: error,
      },
    );
  }

  const {
    data:
      existingData,
    error:
      existingError,
  } =
    await supabase
      .from(
        "game_guesses",
      )
      .select(
        "player_id",
      )
      .eq(
        "round_id",
        roundId,
      )
      .eq(
        "attempt_number",
        attemptNumber,
      )
      .maybeSingle();

  if (
    existingError !==
    null
  ) {
    throw new Error(
      "Não foi possível verificar o palpite existente.",
      {
        cause:
          existingError,
      },
    );
  }

  const existing =
    existingData === null
      ? null
      : existingGuessSchema.parse(
          existingData,
        );

  if (
    existing?.player_id ===
    playerId
  ) {
    return;
  }

  throw new Error(
    "Já existe outro palpite salvo para esta tentativa.",
  );
}

async function unlockPlayer(
  userId: string,
  playerId: string,
  mode: CasualMode,
): Promise<void> {
  const supabase =
    createClient();

  const {
    error,
  } =
    await supabase
      .from(
        "player_unlocks",
      )
      .insert({
        user_id:
          userId,
        player_id:
          playerId,
        first_mode:
          mode,
      });

  if (
    error !== null &&
    error.code !==
      "23505"
  ) {
    throw new Error(
      "Não foi possível registrar o jogador descoberto.",
      {
        cause: error,
      },
    );
  }
}

async function buildQuickProgress(
  run: CasualRun,
  round: CasualRound,
): Promise<QuickProgress> {
  const [
    guesses,
    dailyScore,
  ] =
    await Promise.all([
      loadGuesses(
        round.id,
      ),
      getCasualDailyScore(
        "quick",
      ),
    ]);

  return {
    runId:
      run.id,
    roundId:
      round.id,
    targetPlayerId:
      round.target_player_id,
    guesses,
    status:
      round.status,
    score:
      round.score,
    dailyScore,
  };
}

async function createQuickProgressForUser(
  userId: string,
  players:
    readonly Player[],
): Promise<QuickProgress> {
  const run =
    await createRun(
      userId,
      "quick",
    );

  const round =
    await createRound(
      run.id,
      1,
      players,
    );

  return buildQuickProgress(
    run,
    round,
  );
}

export async function createQuickProgress(
  players:
    readonly Player[],
): Promise<QuickProgress> {
  const userId =
    await getUserId();

  return createQuickProgressForUser(
    userId,
    players,
  );
}

export async function ensureQuickProgress(
  players:
    readonly Player[],
): Promise<QuickProgress> {
  const userId =
    await getUserId();

  const run =
    await findLatestPlayingRun(
      userId,
      "quick",
    );

  if (run === null) {
    return createQuickProgressForUser(
      userId,
      players,
    );
  }

  const round =
    await createRound(
      run.id,
      1,
      players,
    );

  if (
    round.status !==
    "playing"
  ) {
    const supabase =
      createClient();

    const completedAt =
      round.completed_at ??
      new Date().toISOString();

    const {
      error,
    } =
      await supabase
        .from(
          "game_runs",
        )
        .update({
          status:
            "completed",
          score:
            round.score,
          completed_at:
            completedAt,
        })
        .eq(
          "id",
          run.id,
        );

    if (error !== null) {
      throw new Error(
        "Não foi possível finalizar a partida anterior.",
        {
          cause: error,
        },
      );
    }

    return createQuickProgressForUser(
      userId,
      players,
    );
  }

  return buildQuickProgress(
    run,
    round,
  );
}

export async function completeQuickProgress({
  runId,
  roundId,
  targetPlayerId,
  won,
  attemptsUsed,
  score,
}: {
  runId: string;
  roundId: string;
  targetPlayerId: string;
  won: boolean;
  attemptsUsed: number;
  score: number;
}): Promise<{
  dailyScore: number;
}> {
  const userId =
    await getUserId();

  const supabase =
    createClient();

  const completedAt =
    new Date().toISOString();

  const {
    error:
      roundError,
  } =
    await supabase
      .from(
        "game_rounds",
      )
      .update({
        status:
          won
            ? "won"
            : "lost",
        attempts_used:
          attemptsUsed,
        score,
        completed_at:
          completedAt,
      })
      .eq(
        "id",
        roundId,
      );

  if (
    roundError !==
    null
  ) {
    throw new Error(
      "Não foi possível finalizar a rodada rápida.",
      {
        cause:
          roundError,
      },
    );
  }

  const {
    error:
      runError,
  } =
    await supabase
      .from(
        "game_runs",
      )
      .update({
        status:
          "completed",
        score,
        completed_at:
          completedAt,
      })
      .eq(
        "id",
        runId,
      );

  if (
    runError !== null
  ) {
    throw new Error(
      "Não foi possível finalizar a partida rápida.",
      {
        cause:
          runError,
      },
    );
  }

  if (won) {
    await unlockPlayer(
      userId,
      targetPlayerId,
      "quick",
    );
  }

  return {
    dailyScore:
      await getCasualDailyScore(
        "quick",
      ),
  };
}

async function buildSurvivalProgress(
  run: CasualRun,
  round: CasualRound,
): Promise<SurvivalProgress> {
  if (
    run.lives_remaining ===
    null
  ) {
    throw new Error(
      "Partida Survival sem vidas configuradas.",
    );
  }

  const [
    guesses,
    dailyScore,
  ] =
    await Promise.all([
      loadGuesses(
        round.id,
      ),
      getCasualDailyScore(
        "survival",
      ),
    ]);

  return {
    runId:
      run.id,
    roundId:
      round.id,
    roundNumber:
      round.round_number,
    targetPlayerId:
      round.target_player_id,
    guesses,
    status:
      round.status,
    roundScore:
      round.score,
    totalScore:
      run.score,
    dailyScore,
    livesRemaining:
      run.lives_remaining,
    runCompleted:
      run.status ===
      "completed",
  };
}

async function createSurvivalProgressForUser(
  userId: string,
  players:
    readonly Player[],
): Promise<SurvivalProgress> {
  const run =
    await createRun(
      userId,
      "survival",
    );

  const round =
    await createRound(
      run.id,
      1,
      players,
    );

  return buildSurvivalProgress(
    run,
    round,
  );
}

export async function createNewSurvivalProgress(
  players:
    readonly Player[],
): Promise<SurvivalProgress> {
  const userId =
    await getUserId();

  return createSurvivalProgressForUser(
    userId,
    players,
  );
}

export async function ensureSurvivalProgress(
  players:
    readonly Player[],
): Promise<SurvivalProgress> {
  const userId =
    await getUserId();

  const run =
    await findLatestPlayingRun(
      userId,
      "survival",
    );

  if (run === null) {
    return createSurvivalProgressForUser(
      userId,
      players,
    );
  }

  const rounds =
    await loadRounds(
      run.id,
    );

  let round =
    rounds[
      rounds.length - 1
    ];

  if (
    round === undefined
  ) {
    round =
      await createRound(
        run.id,
        1,
        players,
      );
  }

  return buildSurvivalProgress(
    run,
    round,
  );
}

export async function completeSurvivalRound({
  runId,
  roundId,
  targetPlayerId,
  won,
  attemptsUsed,
  score,
}: {
  runId: string;
  roundId: string;
  targetPlayerId: string;
  won: boolean;
  attemptsUsed: number;
  score: number;
}): Promise<{
  livesRemaining: number;
  totalScore: number;
  dailyScore: number;
  runCompleted: boolean;
}> {
  const userId =
    await getUserId();

  const run =
    await findRun(
      runId,
    );

  if (
    run === null ||
    run.mode !==
      "survival" ||
    run.lives_remaining ===
      null
  ) {
    throw new Error(
      "Partida Survival inválida.",
    );
  }

  const completedAt =
    new Date().toISOString();

  const supabase =
    createClient();

  const {
    error:
      roundError,
  } =
    await supabase
      .from(
        "game_rounds",
      )
      .update({
        status:
          won
            ? "won"
            : "lost",
        attempts_used:
          attemptsUsed,
        score,
        completed_at:
          completedAt,
      })
      .eq(
        "id",
        roundId,
      );

  if (
    roundError !==
    null
  ) {
    throw new Error(
      "Não foi possível finalizar a rodada Survival.",
      {
        cause:
          roundError,
      },
    );
  }

  const totalScore =
    won
      ? run.score +
        score
      : run.score;

  const livesRemaining =
    won
      ? run.lives_remaining
      : Math.max(
          0,
          run.lives_remaining -
            1,
        );

  const runCompleted =
    livesRemaining ===
    0;

  const {
    error:
      runError,
  } =
    await supabase
      .from(
        "game_runs",
      )
      .update({
        score:
          totalScore,
        lives_remaining:
          livesRemaining,
        status:
          runCompleted
            ? "completed"
            : "playing",
        completed_at:
          runCompleted
            ? completedAt
            : null,
      })
      .eq(
        "id",
        runId,
      );

  if (
    runError !== null
  ) {
    throw new Error(
      "Não foi possível atualizar a partida Survival.",
      {
        cause:
          runError,
      },
    );
  }

  if (won) {
    await unlockPlayer(
      userId,
      targetPlayerId,
      "survival",
    );
  }

  return {
    livesRemaining,
    totalScore,
    dailyScore:
      await getCasualDailyScore(
        "survival",
      ),
    runCompleted,
  };
}

export async function startNextSurvivalRound({
  runId,
  roundNumber,
  players,
}: {
  runId: string;
  roundNumber: number;
  players:
    readonly Player[];
}): Promise<SurvivalProgress> {
  const run =
    await findRun(
      runId,
    );

  if (
    run === null ||
    run.mode !==
      "survival" ||
    run.status !==
      "playing"
  ) {
    throw new Error(
      "A partida Survival não pode continuar.",
    );
  }

  const round =
    await createRound(
      run.id,
      roundNumber,
      players,
    );

  return buildSurvivalProgress(
    run,
    round,
  );
}