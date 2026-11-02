"use client";

import {
  useMemo,
  useState,
  type FormEvent,
} from "react";

import {
  submitDailyGuessAction,
} from "@/app/play/actions";
import {
  DailyClueList,
} from "@/components/game/DailyClueList";
import {
  DailyGuessHistory,
} from "@/components/game/DailyGuessHistory";
import {
  GameModeTabs,
} from "@/components/game/GameModeTabs";
import {
  GuessInput,
} from "@/components/game/GuessInput";
import {
  ResultDialog,
} from "@/components/game/ResultDialog";
import {
  RouteMapClient,
} from "@/components/map/RouteMapClient";
import {
  Button,
} from "@/components/ui/button";
import {
  APP_URL,
} from "@/config/app";
import {
  MAX_ATTEMPTS,
} from "@/lib/game/constants";
import type {
  DailyGameView,
  GuessPlayer,
} from "@/lib/game/daily-game";
import {
  createShareText,
} from "@/lib/game/share";

type BoardProps = {
  players: GuessPlayer[];
  initialGame:
    DailyGameView;
};

export function Board({
  players,
  initialGame,
}: BoardProps) {
  const [
    selectedPlayerId,
    setSelectedPlayerId,
  ] =
    useState("");

  const [
    game,
    setGame,
  ] =
    useState<DailyGameView>(
      initialGame,
    );

  const [
    isSubmitting,
    setIsSubmitting,
  ] =
    useState(false);

  const [
    errorMessage,
    setErrorMessage,
  ] =
    useState<string | null>(
      null,
    );

  const [
    showResultDialog,
    setShowResultDialog,
  ] =
    useState(false);

  const availablePlayers =
    useMemo(
      () =>
        players.filter(
          (player) =>
            !game.guesses.includes(
              player.id,
            ),
        ),
      [
        game.guesses,
        players,
      ],
    );

  const displayedAttempt =
    Math.min(
      game.guesses.length + 1,
      MAX_ATTEMPTS,
    );

  const shareText =
    createShareText({
      edition:
        game.edition,
      won:
        game.status ===
        "won",
      attemptsUsed:
        game.guesses.length,
      maxAttempts:
        MAX_ATTEMPTS,
      score:
        game.score ?? 0,
      streak:
        game.streak,
      url:
        APP_URL,
    });

  async function handleGuess(
    event:
      FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();

    if (
      game.status !==
        "playing" ||
      selectedPlayerId ===
        "" ||
      isSubmitting ||
      game.guesses.includes(
        selectedPlayerId,
      )
    ) {
      return;
    }

    const guessedPlayerId =
      selectedPlayerId;

    setIsSubmitting(
      true,
    );

    setErrorMessage(
      null,
    );

    try {
      const nextGame =
        await submitDailyGuessAction(
          guessedPlayerId,
        );

      setGame(
        nextGame,
      );

      setSelectedPlayerId(
        "",
      );

      if (
        nextGame.status !==
          "playing"
      ) {
        setShowResultDialog(
          true,
        );
      }
    } catch {
      setErrorMessage(
        "Não foi possível registrar o palpite. Tente novamente.",
      );
    } finally {
      setIsSubmitting(
        false,
      );
    }
  }

  return (
    <>
      <RouteMapClient
        points={
          game.routePoints
        }
      />

      <div className="flex flex-col">
        <header className="border-b px-4 pb-4 pt-4 sm:px-5 md:px-6 md:pb-5 md:pt-6">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-emerald-600 dark:text-emerald-400">
            Desafio diário #
            {game.edition}
          </p>

          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
            Quem é este jogador?
          </h1>

          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Descubra o jogador usando a rota da carreira e as pistas liberadas a cada tentativa.
          </p>

          <div className="mt-4">
            <GameModeTabs activeMode="daily" />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="rounded-full border bg-background px-3 py-1.5 text-xs font-medium">
              Tentativa{" "}
              {displayedAttempt}
              /{MAX_ATTEMPTS}
            </span>

            <span className="rounded-full border bg-background px-3 py-1.5 text-xs font-medium">
              🔥{" "}
              {game.streak}{" "}
              {game.streak ===
              1
                ? "dia"
                : "dias"}
            </span>

            {game.guesses.length >
              0 && (
              <span className="rounded-full border bg-background px-3 py-1.5 text-xs text-muted-foreground">
                {game.guesses.length}{" "}
                {game.guesses.length ===
                1
                  ? "palpite"
                  : "palpites"}
              </span>
            )}

            <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              ✓ Validado no servidor
            </span>
          </div>
        </header>

        <div className="flex flex-col gap-4 p-4 sm:p-5">
          <DailyClueList
            clues={
              game.clues
            }
            availableClues={
              game.availableClues
            }
          />

          {game.history.length >
            0 && (
            <DailyGuessHistory
              history={
                game.history
              }
            />
          )}

          {game.status ===
            "playing" && (
            <form
              className="flex flex-col gap-3"
              onSubmit={
                handleGuess
              }
            >
              <div>
                <label
                  htmlFor="player-guess"
                  className="text-sm font-semibold"
                >
                  Seu palpite
                </label>

                <p className="mt-1 text-xs text-muted-foreground">
                  Procure pelo nome ou apelido do jogador.
                </p>
              </div>

              <GuessInput
                players={
                  availablePlayers
                }
                selectedPlayerId={
                  selectedPlayerId
                }
                onSelectPlayer={
                  setSelectedPlayerId
                }
              />

              {errorMessage !==
                null && (
                <p
                  role="alert"
                  className="text-sm font-medium text-destructive"
                >
                  {errorMessage}
                </p>
              )}

              <Button
                type="submit"
                size="lg"
                disabled={
                  selectedPlayerId ===
                    "" ||
                  isSubmitting
                }
                className="min-h-12 w-full text-sm font-semibold"
              >
                {isSubmitting
                  ? "Validando palpite..."
                  : "Confirmar palpite"}
              </Button>
            </form>
          )}

          {game.status !==
            "playing" && (
            <div className="rounded-xl border bg-muted/40 p-4">
              <p className="font-semibold">
                Desafio concluído
              </p>

              <p className="mt-1 text-sm text-muted-foreground">
                {game.status ===
                "won"
                  ? `Você acertou em ${game.guesses.length} tentativa${game.guesses.length === 1 ? "" : "s"}.`
                  : "As seis tentativas foram utilizadas."}
              </p>
            </div>
          )}
        </div>
      </div>

      {showResultDialog &&
        game.status !==
          "playing" &&
        game.resultPlayerName !==
          null && (
          <ResultDialog
            won={
              game.status ===
              "won"
            }
            playerName={
              game.resultPlayerName
            }
            score={
              game.score ?? 0
            }
            attemptsUsed={
              game.guesses.length
            }
            maxAttempts={
              MAX_ATTEMPTS
            }
            shareText={
              shareText
            }
          />
        )}
    </>
  );
}
