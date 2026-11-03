"use client";

import {
  useEffect,
  useState,
} from "react";

import { ModeRound } from "@/components/game/ModeRound";
import { Button } from "@/components/ui/button";
import {
  MAX_ATTEMPTS,
} from "@/lib/game/constants";
import type {
  AttemptNumber,
} from "@/lib/game/clues";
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

  useEffect(
    () => {
      let cancelled =
        false;

      async function load():
        Promise<void> {
        try {
          const next =
            await ensureSurvivalProgress(
              players,
            );

          if (
            cancelled
          ) {
            return;
          }

          setProgress(
            next,
          );

          setErrorMessage(
            null,
          );
        } catch {
          if (
            cancelled
          ) {
            return;
          }

          setErrorMessage(
            "Não foi possível carregar o modo Sobrevivência.",
          );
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

      void load();

      return () => {
        cancelled =
          true;
      };
    },
    [
      players,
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

      const roundScore =
        calculateScore({
          attempt:
            successfulAttempt,
          fame:
            targetPlayer.fame,
          streak: 1,
        });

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
        dailyScore:
          result.dailyScore,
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
        dailyScore:
          result.dailyScore,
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
            )
          : await startNextSurvivalRound(
              {
                runId:
                  progress.runId,
                roundNumber:
                  progress.roundNumber +
                  1,
                players,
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

  if (isLoading) {
    return (
      <div className="p-6 text-sm text-muted-foreground">
        Carregando
        Sobrevivência…
      </div>
    );
  }

  if (
    errorMessage !==
      null &&
    progress === null
  ) {
    return (
      <div className="flex flex-col gap-3 p-6">
        <p className="font-semibold">
          Não foi possível
          carregar a partida.
        </p>

        <p className="text-sm text-muted-foreground">
          {errorMessage}
        </p>

        <Button
          type="button"
          onClick={
            handleContinue
          }
        >
          Tentar novamente
        </Button>
      </div>
    );
  }

  if (
    progress === null ||
    targetPlayer ===
      undefined
  ) {
    return (
      <div className="p-6">
        Jogador da rodada
        não encontrado.
      </div>
    );
  }

  return (
    <ModeRound
      activeMode="survival"
      eyebrow="Modo sobrevivência"
      title="Até onde você consegue chegar?"
      description="Você começa com três vidas. Descubra os jogadores em sequência e tente sobreviver pelo maior número de rodadas."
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
      badges={[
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
          label: `Hoje: ${progress.dailyScore} pts`,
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
                pontos nesta sequência.
                Hoje você soma{" "}
                {
                  progress.dailyScore
                }{" "}
                pontos no Survival.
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
        </div>
      }
    />
  );
}