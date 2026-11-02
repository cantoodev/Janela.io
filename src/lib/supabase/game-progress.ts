"use client";

import { z } from "zod";

import {
  getProjectedDailyStreak,
} from "@/lib/game/daily-streak";
import { createClient } from "@/lib/supabase/client";

const dateKeySchema =
  z
    .string()
    .regex(
      /^\d{4}-\d{2}-\d{2}$/,
    );

const gameRunSchema =
  z.object({
    id: z.string().uuid(),
    user_id:
      z.string().uuid(),
    mode:
      z.literal(
        "daily",
      ),
    status: z.enum([
      "playing",
      "completed",
      "abandoned",
    ]),
    daily_date:
      dateKeySchema,
    daily_edition: z
      .number()
      .int()
      .positive(),
    lives_remaining:
      z.null(),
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

const gameRoundSchema =
  z.object({
    id: z.string().uuid(),
    run_id:
      z.string().uuid(),
    round_number:
      z.literal(1),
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

const gameGuessSchema =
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

const completedDailyRunSchema =
  z.object({
    daily_date:
      dateKeySchema,
  });

type DailyRun =
  z.infer<
    typeof gameRunSchema
  >;

type DailyRound =
  z.infer<
    typeof gameRoundSchema
  >;

type DailyGuess =
  z.infer<
    typeof gameGuessSchema
  >;

export type DailyProgress = {
  runId: string;
  roundId: string;
  guesses: string[];
  status:
    | "playing"
    | "won"
    | "lost";
  score: number | null;
  streak: number;
};

type EnsureDailyProgressInput = {
  dateKey: string;
  edition: number;
  targetPlayerId: string;
};

type SaveDailyGuessInput = {
  roundId: string;
  attemptNumber: number;
  playerId: string;
};

type CompleteDailyProgressInput = {
  runId: string;
  roundId: string;
  targetPlayerId: string;
  won: boolean;
  attemptsUsed: number;
  score: number;
};

async function getAuthenticatedUserId():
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

  if (error !== null) {
    throw new Error(
      "Não foi possível identificar o usuário autenticado.",
      {
        cause: error,
      },
    );
  }

  if (user === null) {
    throw new Error(
      "Usuário não autenticado.",
    );
  }

  return user.id;
}

async function findDailyRun(
  userId: string,
  dateKey: string,
): Promise<DailyRun | null> {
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
          "daily_date",
          "daily_edition",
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
        "daily",
      )
      .eq(
        "daily_date",
        dateKey,
      )
      .maybeSingle();

  if (error !== null) {
    throw new Error(
      "Não foi possível carregar a partida diária.",
      {
        cause: error,
      },
    );
  }

  if (data === null) {
    return null;
  }

  return gameRunSchema.parse(
    data,
  );
}

async function createDailyRun(
  userId: string,
  dateKey: string,
  edition: number,
): Promise<DailyRun> {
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
        mode: "daily",
        status:
          "playing",
        daily_date:
          dateKey,
        daily_edition:
          edition,
        lives_remaining:
          null,
        score: 0,
      })
      .select(
        [
          "id",
          "user_id",
          "mode",
          "status",
          "daily_date",
          "daily_edition",
          "lives_remaining",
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
      const existing =
        await findDailyRun(
          userId,
          dateKey,
        );

      if (
        existing !== null
      ) {
        return existing;
      }
    }

    throw new Error(
      "Não foi possível criar a partida diária.",
      {
        cause: error,
      },
    );
  }

  return gameRunSchema.parse(
    data,
  );
}

async function findDailyRound(
  runId: string,
): Promise<DailyRound | null> {
  const supabase =
    createClient();

  const {
    data,
    error,
  } =
    await supabase
      .from("game_rounds")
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
        1,
      )
      .maybeSingle();

  if (error !== null) {
    throw new Error(
      "Não foi possível carregar a rodada diária.",
      {
        cause: error,
      },
    );
  }

  if (data === null) {
    return null;
  }

  return gameRoundSchema.parse(
    data,
  );
}

async function createDailyRound(
  runId: string,
  targetPlayerId: string,
): Promise<DailyRound> {
  const supabase =
    createClient();

  const {
    data,
    error,
  } =
    await supabase
      .from("game_rounds")
      .insert({
        run_id:
          runId,
        round_number: 1,
        target_player_id:
          targetPlayerId,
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
      const existing =
        await findDailyRound(
          runId,
        );

      if (
        existing !== null
      ) {
        return existing;
      }
    }

    throw new Error(
      "Não foi possível criar a rodada diária.",
      {
        cause: error,
      },
    );
  }

  return gameRoundSchema.parse(
    data,
  );
}

async function loadDailyGuesses(
  roundId: string,
): Promise<DailyGuess[]> {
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
      gameGuessSchema,
    )
    .parse(
      data,
    );
}

async function loadCompletedDailyDates(
  userId: string,
): Promise<string[]> {
  const supabase =
    createClient();

  const {
    data,
    error,
  } =
    await supabase
      .from("game_runs")
      .select(
        "daily_date",
      )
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
          ascending:
            false,
        },
      );

  if (error !== null) {
    throw new Error(
      "Não foi possível carregar o streak diário.",
      {
        cause: error,
      },
    );
  }

  const runs =
    z
      .array(
        completedDailyRunSchema,
      )
      .parse(
        data,
      );

  return runs.map(
    (run) =>
      run.daily_date,
  );
}

function validateDailyIdentity(
  run: DailyRun,
  round: DailyRound,
  input:
    EnsureDailyProgressInput,
): void {
  if (
    run.daily_edition !==
    input.edition
  ) {
    throw new Error(
      "A edição salva no Supabase não corresponde à edição diária atual.",
    );
  }

  if (
    round.target_player_id !==
    input.targetPlayerId
  ) {
    throw new Error(
      "O jogador salvo no Supabase não corresponde ao desafio diário atual.",
    );
  }
}

export async function ensureDailyProgress(
  input:
    EnsureDailyProgressInput,
): Promise<DailyProgress> {
  const userId =
    await getAuthenticatedUserId();

  let run =
    await findDailyRun(
      userId,
      input.dateKey,
    );

  if (run === null) {
    run =
      await createDailyRun(
        userId,
        input.dateKey,
        input.edition,
      );
  }

  let round =
    await findDailyRound(
      run.id,
    );

  if (round === null) {
    round =
      await createDailyRound(
        run.id,
        input.targetPlayerId,
      );
  }

  validateDailyIdentity(
    run,
    round,
    input,
  );

  const [
    guesses,
    completedDateKeys,
  ] =
    await Promise.all([
      loadDailyGuesses(
        round.id,
      ),
      loadCompletedDailyDates(
        userId,
      ),
    ]);

  const streak =
    getProjectedDailyStreak({
      completedDateKeys,
      currentDateKey:
        input.dateKey,
    });

  return {
    runId:
      run.id,
    roundId:
      round.id,
    guesses:
      guesses.map(
        (guess) =>
          guess.player_id,
      ),
    status:
      round.status,
    score:
      round.status ===
      "playing"
        ? null
        : round.score,
    streak,
  };
}

export async function saveDailyGuess({
  roundId,
  attemptNumber,
  playerId,
}: SaveDailyGuessInput): Promise<void> {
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
    error.code ===
    "23505"
  ) {
    return;
  }

  throw new Error(
    "Não foi possível salvar o palpite.",
    {
      cause: error,
    },
  );
}

async function unlockPlayer(
  userId: string,
  playerId: string,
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
          "daily",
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

export async function completeDailyProgress({
  runId,
  roundId,
  targetPlayerId,
  won,
  attemptsUsed,
  score,
}: CompleteDailyProgressInput): Promise<void> {
  const userId =
    await getAuthenticatedUserId();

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
    roundError !== null
  ) {
    throw new Error(
      "Não foi possível finalizar a rodada diária.",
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
      "Não foi possível finalizar a partida diária.",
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
    );
  }
}