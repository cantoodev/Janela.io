"use client";

import {
  useMemo,
  useState,
} from "react";

import {
  ModeRound,
} from "@/components/game/ModeRound";
import {
  QuickPoolSelector,
} from "@/components/game/QuickPoolSelector";
import {
  Button,
} from "@/components/ui/button";
import {
  MAX_ATTEMPTS,
} from "@/lib/game/constants";
import type {
  AttemptNumber,
} from "@/lib/game/clues";
import {
  filterQuickPlayers,
  getQuickNationalityOptions,
  getQuickPoolOptions,
  isQuickPoolPlayable,
  type QuickPoolId,
  type QuickPoolOption,
} from "@/lib/game/quick-pools";
import {
  calculateScore,
} from "@/lib/game/scoring";
import type {
  Player,
} from "@/lib/game/types";
import {
  completeQuickProgress,
  createQuickProgress,
  ensureQuickProgress,
  saveCasualGuess,
  type QuickProgress,
} from "@/lib/supabase/casual-progress";

type QuickBoardProps = {
  players: Player[];
};

const PRIMARY_POOL_IDS:
  readonly QuickPoolId[] =
  [
    "all",
    "brazil",
    "top-five",
    "big-clubs",
  ];

const LEAGUE_POOL_IDS:
  readonly QuickPoolId[] =
  [
    "premier-league",
    "la-liga",
    "bundesliga",
    "serie-a",
    "ligue-1",
  ];

function includesPoolId(
  ids:
    readonly QuickPoolId[],
  id:
    QuickPoolId,
): boolean {
  return ids.includes(
    id,
  );
}

function findPoolOption(
  options:
    readonly QuickPoolOption[],
  poolId:
    QuickPoolId,
): QuickPoolOption | null {
  return (
    options.find(
      (option) =>
        option.id ===
        poolId,
    ) ??
    null
  );
}

export function QuickBoard({
  players,
}: QuickBoardProps) {
  const [
    selectedPoolId,
    setSelectedPoolId,
  ] =
    useState<QuickPoolId | null>(
      null,
    );

  const [
    progress,
    setProgress,
  ] =
    useState<QuickProgress | null>(
      null,
    );

  const [
    isLoading,
    setIsLoading,
  ] =
    useState(false);

  const [
    errorMessage,
    setErrorMessage,
  ] =
    useState<string | null>(
      null,
    );

  const staticPoolOptions =
    useMemo(
      () =>
        getQuickPoolOptions(
          players,
        ),
      [
        players,
      ],
    );

  const nationalityOptions =
    useMemo(
      () =>
        getQuickNationalityOptions(
          players,
        ),
      [
        players,
      ],
    );

  const primaryOptions =
    useMemo(
      () =>
        staticPoolOptions.filter(
          (option) =>
            includesPoolId(
              PRIMARY_POOL_IDS,
              option.id,
            ),
        ),
      [
        staticPoolOptions,
      ],
    );

  const leagueOptions =
    useMemo(
      () =>
        staticPoolOptions.filter(
          (option) =>
            includesPoolId(
              LEAGUE_POOL_IDS,
              option.id,
            ),
        ),
      [
        staticPoolOptions,
      ],
    );

  const allPoolOptions =
    useMemo(
      () => [
        ...staticPoolOptions,
        ...nationalityOptions,
      ],
      [
        staticPoolOptions,
        nationalityOptions,
      ],
    );

  const selectedPoolOption =
    selectedPoolId ===
    null
      ? null
      : findPoolOption(
          allPoolOptions,
          selectedPoolId,
        );

  const selectedPoolPlayers =
    useMemo(
      () =>
        selectedPoolId ===
        null
          ? []
          : filterQuickPlayers(
              players,
              selectedPoolId,
            ),
      [
        players,
        selectedPoolId,
      ],
    );

  const targetPlayer =
    progress === null
      ? undefined
      : players.find(
          (player) =>
            player.id ===
            progress.targetPlayerId,
        );

  async function loadPool(
    poolId:
      QuickPoolId,
  ): Promise<void> {
    if (
      !isQuickPoolPlayable(
        players,
        poolId,
      )
    ) {
      setErrorMessage(
        "Essa categoria ainda não possui jogadores suficientes para uma partida rápida.",
      );

      return;
    }

    const poolPlayers =
      filterQuickPlayers(
        players,
        poolId,
      );

    setSelectedPoolId(
      poolId,
    );

    setProgress(
      null,
    );

    setErrorMessage(
      null,
    );

    setIsLoading(
      true,
    );

    try {
      let next =
        await ensureQuickProgress(
          poolPlayers,
        );

      const targetBelongsToPool =
        poolPlayers.some(
          (player) =>
            player.id ===
            next.targetPlayerId,
        );

      if (
        !targetBelongsToPool
      ) {
        next =
          await createQuickProgress(
            poolPlayers,
          );
      }

      setProgress(
        next,
      );
    } catch {
      setErrorMessage(
        "Não foi possível carregar o modo Rápido.",
      );
    } finally {
      setIsLoading(
        false,
      );
    }
  }

  async function handleGuess(
    playerId: string,
  ): Promise<void> {
    if (
      progress === null ||
      targetPlayer ===
        undefined ||
      progress.status !==
        "playing"
    ) {
      return;
    }

    const nextGuesses = [
      ...progress.guesses,
      playerId,
    ];

    const attemptNumber =
      nextGuesses.length;

    await saveCasualGuess({
      roundId:
        progress.roundId,
      attemptNumber,
      playerId,
    });

    if (
      playerId ===
      targetPlayer.id
    ) {
      const successfulAttempt =
        attemptNumber as AttemptNumber;

      const score =
        calculateScore({
          attempt:
            successfulAttempt,
          fame:
            targetPlayer.fame,
          streak: 1,
        });

      const result =
        await completeQuickProgress(
          {
            runId:
              progress.runId,
            roundId:
              progress.roundId,
            targetPlayerId:
              targetPlayer.id,
            won: true,
            attemptsUsed:
              attemptNumber,
            score,
          },
        );

      setProgress({
        ...progress,
        guesses:
          nextGuesses,
        status:
          "won",
        score,
        dailyScore:
          result.dailyScore,
      });

      return;
    }

    if (
      attemptNumber >=
      MAX_ATTEMPTS
    ) {
      const result =
        await completeQuickProgress(
          {
            runId:
              progress.runId,
            roundId:
              progress.roundId,
            targetPlayerId:
              targetPlayer.id,
            won: false,
            attemptsUsed:
              attemptNumber,
            score: 0,
          },
        );

      setProgress({
        ...progress,
        guesses:
          nextGuesses,
        status:
          "lost",
        score: 0,
        dailyScore:
          result.dailyScore,
      });

      return;
    }

    setProgress({
      ...progress,
      guesses:
        nextGuesses,
    });
  }

  async function handleNewGame():
    Promise<void> {
    if (
      selectedPoolId ===
        null ||
      selectedPoolPlayers
        .length ===
        0
    ) {
      return;
    }

    setIsLoading(
      true,
    );

    try {
      const next =
        await createQuickProgress(
          selectedPoolPlayers,
        );

      setProgress(
        next,
      );

      setErrorMessage(
        null,
      );
    } catch {
      setErrorMessage(
        "Não foi possível iniciar uma nova partida.",
      );
    } finally {
      setIsLoading(
        false,
      );
    }
  }

  function handleChangeCategory():
    void {
    setSelectedPoolId(
      null,
    );

    setProgress(
      null,
    );

    setErrorMessage(
      null,
    );
  }

  if (
    selectedPoolId ===
    null
  ) {
    return (
      <>
        {errorMessage !==
          null && (
          <div className="border-b border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-400 sm:px-5">
            {
              errorMessage
            }
          </div>
        )}

        <QuickPoolSelector
          primaryOptions={
            primaryOptions
          }
          leagueOptions={
            leagueOptions
          }
          nationalityOptions={
            nationalityOptions
          }
          selectedPoolId={
            null
          }
          onSelect={
            loadPool
          }
        />
      </>
    );
  }

  if (
    isLoading
  ) {
    return (
      <div className="p-6 text-sm text-muted-foreground">
        Preparando{" "}
        {selectedPoolOption
          ?.label ??
          "partida rápida"}
        …
      </div>
    );
  }

  if (
    errorMessage !==
      null ||
    progress ===
      null ||
    targetPlayer ===
      undefined ||
    selectedPoolOption ===
      null
  ) {
    return (
      <div className="flex flex-col gap-3 p-6">
        <p className="font-semibold">
          Não foi possível
          carregar a partida.
        </p>

        <p className="text-sm text-muted-foreground">
          {errorMessage ??
            "Jogador da rodada não encontrado."}
        </p>

        <div className="grid gap-2 sm:grid-cols-2">
          <Button
            type="button"
            onClick={
              handleNewGame
            }
          >
            Tentar novamente
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={
              handleChangeCategory
            }
          >
            Trocar categoria
          </Button>
        </div>
      </div>
    );
  }

  return (
    <ModeRound
      activeMode="quick"
      eyebrow="Modo rápido"
      title="Quem é este jogador?"
      description="Descubra o jogador pela trajetória. A categoria escolhida vale para todas as novas rodadas até você trocar."
      players={
        players
      }
      targetPlayer={
        targetPlayer
      }
      guesses={
        progress.guesses
      }
      status={
        progress.status
      }
      score={
        progress.score
      }
      badges={[
        {
          label:
            selectedPoolOption.label,
          tone:
            "success",
        },
        {
          label:
            `Hoje: ${progress.dailyScore} pts`,
          tone:
            "success",
        },
        {
          label:
            `${selectedPoolPlayers.length} jogadores`,
          tone:
            "default",
        },
      ]}
      headerAction={
        <button
          type="button"
          onClick={
            handleChangeCategory
          }
          className="inline-flex min-h-9 items-center rounded-xl border bg-background px-3 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          ← Trocar categoria
        </button>
      }
      onGuess={
        handleGuess
      }
      resultAction={
        <div className="grid gap-2 sm:grid-cols-2">
          <Button
            type="button"
            size="lg"
            className="min-h-12 w-full font-semibold"
            onClick={
              handleNewGame
            }
          >
            Jogar novamente
          </Button>

          <Button
            type="button"
            size="lg"
            variant="outline"
            className="min-h-12 w-full font-semibold"
            onClick={
              handleChangeCategory
            }
          >
            Trocar categoria
          </Button>
        </div>
      }
    />
  );
}
