"use client";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  DifficultySelector,
} from "@/components/game/DifficultySelector";
import {
  GameModeTabs,
} from "@/components/game/GameModeTabs";
import {
  ModeRound,
} from "@/components/game/ModeRound";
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
  applyDifficultyScore,
  DEFAULT_GAME_DIFFICULTY,
  filterPlayersByDifficulty,
  getGameDifficultyOption,
  type GameDifficulty,
} from "@/lib/game/difficulty";
import {
  calculateScore,
} from "@/lib/game/scoring";
import type {
  Player,
} from "@/lib/game/types";
import {
  completeSurvivalRound,
  createNewSurvivalProgress,
  ensureSurvivalProgress,
  loadExistingSurvivalProgress,
  saveCasualGuess,
  startNextSurvivalRound,
  type SurvivalProgress,
} from "@/lib/supabase/casual-progress";

type SurvivalBoardProps = {
  players: Player[];
};

export function SurvivalBoard({
  players,
}: SurvivalBoardProps) {
  const [
    selectedDifficulty,
    setSelectedDifficulty,
  ] =
    useState<GameDifficulty>(
      DEFAULT_GAME_DIFFICULTY,
    );

  const [
    progress,
    setProgress,
  ] =
    useState<SurvivalProgress | null>(
      null,
    );

  const [
    isLoading,
    setIsLoading,
  ] =
    useState(true);

  const [
    isChangingRound,
    setIsChangingRound,
  ] =
    useState(false);

  const [
    errorMessage,
    setErrorMessage,
  ] =
    useState<string | null>(
      null,
    );

  const difficultyPlayers =
    useMemo(
      () =>
        filterPlayersByDifficulty(
          players,
          selectedDifficulty,
        ),
      [
        players,
        selectedDifficulty,
      ],
    );

  const difficultyOption =
    getGameDifficultyOption(
      selectedDifficulty,
    );

  const targetPlayer =
    progress === null
      ? undefined
      : players.find(
          (player) =>
            player.id ===
            progress.targetPlayerId,
        );

  useEffect(
    () => {
      let cancelled =
        false;

      async function resume():
        Promise<void> {
        try {
          const existing =
            await loadExistingSurvivalProgress(
              players,
            );

          if (
            cancelled
          ) {
            return;
          }

          if (
            existing !==
            null
          ) {
            setSelectedDifficulty(
              existing.difficulty,
            );

            setProgress(
              existing,
            );
          }

          setErrorMessage(
            null,
          );
        } catch {
          if (
            !cancelled
          ) {
            setErrorMessage(
              "Não foi possível restaurar a sequência de Sobrevivência.",
            );
          }
        } finally {
          if (
            !cancelled
          ) {
            setIsLoading(
              false,
            );
          }
        }
      }

      void resume();

      return () => {
        cancelled =
          true;
      };
    },
    [
      players,
    ],
  );

  async function handleStart():
    Promise<void> {
    if (
      difficultyPlayers.length ===
      0
    ) {
      setErrorMessage(
        "Não há jogadores disponíveis para essa dificuldade.",
      );

      return;
    }

    setIsLoading(
      true,
    );

    setErrorMessage(
      null,
    );

    try {
      const next =
        await ensureSurvivalProgress(
          players,
          selectedDifficulty,
        );

      setSelectedDifficulty(
        next.difficulty,
      );

      setProgress(
        next,
      );
    } catch {
      setErrorMessage(
        "Não foi possível carregar o modo Sobrevivência.",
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

      const baseScore =
        calculateScore({
          attempt:
            successfulAttempt,
          fame:
            targetPlayer.fame,
          streak: 1,
        });

      const roundScore =
        applyDifficultyScore(
          baseScore,
          progress.difficulty,
        );

      const result =
        await completeSurvivalRound(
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
            score:
              roundScore,
          },
        );

      setProgress({
        ...progress,
        guesses:
          nextGuesses,
        status:
          "won",
        roundScore,
        totalScore:
          result.totalScore,
        livesRemaining:
          result.livesRemaining,
        runCompleted:
          result.runCompleted,
      });

      return;
    }

    if (
      attemptNumber >=
      MAX_ATTEMPTS
    ) {
      const result =
        await completeSurvivalRound(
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
        roundScore: 0,
        totalScore:
          result.totalScore,
        livesRemaining:
          result.livesRemaining,
        runCompleted:
          result.runCompleted,
      });

      return;
    }

    setProgress({
      ...progress,
      guesses:
        nextGuesses,
    });
  }

  async function handleContinue():
    Promise<void> {
    if (
      progress === null
    ) {
      return;
    }

    setIsChangingRound(
      true,
    );

    try {
      const next =
        progress.runCompleted
          ? await createNewSurvivalProgress(
              players,
              selectedDifficulty,
            )
          : await startNextSurvivalRound(
              {
                runId:
                  progress.runId,
                roundNumber:
                  progress.roundNumber +
                  1,
                players,
                difficulty:
                  selectedDifficulty,
              },
            );

      setProgress(
        next,
      );

      setErrorMessage(
        null,
      );
    } catch {
      setErrorMessage(
        "Não foi possível iniciar a próxima rodada.",
      );
    } finally {
      setIsChangingRound(
        false,
      );
    }
  }

  function handleChangeDifficulty():
    void {
    if (
      progress !==
        null &&
      !progress.runCompleted
    ) {
      return;
    }

    setProgress(
      null,
    );

    setErrorMessage(
      null,
    );
  }

  if (
    isLoading
  ) {
    return (
      <div className="p-6 text-sm text-muted-foreground">
        Verificando sequência
        de Sobrevivência…
      </div>
    );
  }

  if (
    progress ===
    null
  ) {
    return (
      <div className="flex flex-col">
        <header className="border-b px-4 pb-4 pt-4 sm:px-5 md:px-6 md:pb-5 md:pt-6">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-emerald-600 dark:text-emerald-400">
            Modo sobrevivência
          </p>

          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
            Escolha a dificuldade
          </h1>

          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            A dificuldade fica travada durante toda a sequência de três vidas.
          </p>

          <div className="mt-4">
            <GameModeTabs
              activeMode="survival"
            />
          </div>
        </header>

        {errorMessage !==
          null && (
          <div className="border-b border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-400 sm:px-5">
            {
              errorMessage
            }
          </div>
        )}

        <DifficultySelector
          value={
            selectedDifficulty
          }
          onChange={
            setSelectedDifficulty
          }
          disabled={
            isLoading
          }
        />

        <div className="p-4 sm:p-5">
          <div className="rounded-2xl border bg-muted/15 p-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold">
                  {
                    difficultyOption
                      .label
                  }
                </p>

                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {
                    difficultyPlayers
                      .length
                  } jogadores no pool · pontuação {
                    difficultyOption
                      .scoreMultiplier >
                    1
                      ? "aumentada"
                      : difficultyOption
                            .scoreMultiplier <
                          1
                        ? "reduzida"
                        : "padrão"
                  }.
                </p>
              </div>

              <span className="shrink-0 rounded-full border bg-background px-3 py-1.5 text-xs font-semibold">
                ×
                {
                  difficultyOption
                    .scoreMultiplier
                }
              </span>
            </div>
          </div>

          <Button
            type="button"
            size="lg"
            disabled={
              isLoading
            }
            onClick={() => {
              void handleStart();
            }}
            className="mt-3 min-h-12 w-full font-semibold"
          >
            {isLoading
              ? "Preparando..."
              : `Começar no ${difficultyOption.label}`}
          </Button>
        </div>
      </div>
    );
  }

  if (
    targetPlayer ===
      undefined
  ) {
    return (
      <div className="flex flex-col gap-3 p-6">
        <p className="font-semibold">
          Jogador da rodada
          não encontrado.
        </p>

        <Button
          type="button"
          onClick={
            handleChangeDifficulty
          }
        >
          Voltar
        </Button>
      </div>
    );
  }

  return (
    <ModeRound
      activeMode="survival"
      eyebrow="Modo sobrevivência"
      title="Até onde você consegue chegar?"
      description="Você começa com três vidas. A dificuldade escolhida permanece até o fim da sequência."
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
        progress.roundScore
      }
      difficulty={
        progress.difficulty
      }
      badges={[
        {
          label:
            getGameDifficultyOption(
              progress.difficulty,
            ).label,
        },
        {
          label: `Rodada ${progress.roundNumber}`,
        },
        {
          label: `❤️ ${progress.livesRemaining}`,
          tone:
            progress.livesRemaining ===
            1
              ? "danger"
              : "default",
        },
        {
          label: `${progress.totalScore} pts`,
          tone:
            "success",
        },
      ]}
      onGuess={
        handleGuess
      }
      resultAction={
        <div className="flex flex-col gap-2">
          {errorMessage !==
            null && (
            <p className="text-center text-xs text-destructive">
              {errorMessage}
            </p>
          )}

          {progress.runCompleted && (
            <div className="rounded-xl bg-muted/50 p-3 text-center">
              <p className="text-sm font-semibold">
                Fim da sequência
              </p>

              <p className="mt-1 text-xs text-muted-foreground">
                Você chegou até
                a rodada{" "}
                {
                  progress.roundNumber
                }{" "}
                com{" "}
                {
                  progress.totalScore
                }{" "}
                pontos no nível{" "}
                {
                  getGameDifficultyOption(
                    progress.difficulty,
                  ).label
                }.
              </p>
            </div>
          )}

          <Button
            type="button"
            size="lg"
            disabled={
              isChangingRound
            }
            className="min-h-12 w-full font-semibold"
            onClick={
              handleContinue
            }
          >
            {isChangingRound
              ? "Carregando..."
              : progress.runCompleted
                ? "Novo Survival"
                : "Próxima rodada"}
          </Button>

          {progress.runCompleted && (
            <Button
              type="button"
              size="lg"
              variant="outline"
              disabled={
                isChangingRound
              }
              className="min-h-12 w-full font-semibold"
              onClick={
                handleChangeDifficulty
              }
            >
              Trocar dificuldade
            </Button>
          )}
        </div>
      }
    />
  );
}
