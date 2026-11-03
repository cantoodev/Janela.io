"use client";

import {
  useState,
  type FormEvent,
  type ReactNode,
} from "react";

import { ClueList } from "@/components/game/ClueList";
import { GameModeTabs } from "@/components/game/GameModeTabs";
import { GameFeedback } from "@/components/game/GameFeedback";
import { GuessHistory } from "@/components/game/GuessHistory";
import { GuessInput } from "@/components/game/GuessInput";
import { RouteMapClient } from "@/components/map/RouteMapClient";
import { Button } from "@/components/ui/button";
import {
  type AttemptNumber,
} from "@/lib/game/clues";
import {
  MAX_ATTEMPTS,
} from "@/lib/game/constants";
import {
  getDailyAvailableClues,
} from "@/lib/game/daily-clues";
import type {
  GameMode,
} from "@/lib/game/modes";
import type {
  Player,
} from "@/lib/game/types";

type RoundStatus =
  | "playing"
  | "won"
  | "lost";

type StatusBadge = {
  label: string;
  tone?:
    | "default"
    | "success"
    | "danger";
};

type ModeRoundProps = {
  activeMode: GameMode;
  eyebrow: string;
  title: string;
  description: string;
  players: Player[];
  targetPlayer: Player;
  guesses: string[];
  status: RoundStatus;
  score: number;
  badges?: StatusBadge[];
  headerAction?: ReactNode;
  resultAction?: ReactNode;
  onGuess: (
    playerId: string,
  ) => Promise<void>;
};

function getAttemptNumber(
  guessCount: number,
): AttemptNumber {
  if (guessCount <= 0) {
    return 1;
  }

  if (guessCount === 1) {
    return 2;
  }

  if (guessCount === 2) {
    return 3;
  }

  if (guessCount === 3) {
    return 4;
  }

  if (guessCount === 4) {
    return 5;
  }

  return 6;
}

function getBadgeClassName(
  tone:
    | StatusBadge["tone"]
    | undefined,
): string {
  if (tone === "success") {
    return "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400";
  }

  if (tone === "danger") {
    return "border-red-500/20 bg-red-500/10 text-red-700 dark:text-red-400";
  }

  return "border bg-background text-foreground";
}

export function ModeRound({
  activeMode,
  eyebrow,
  title,
  description,
  players,
  targetPlayer,
  guesses,
  status,
  score,
  badges = [],
  headerAction,
  resultAction,
  onGuess,
}: ModeRoundProps) {
  const [
    selectedPlayerId,
    setSelectedPlayerId,
  ] = useState("");

  const [
    isSubmitting,
    setIsSubmitting,
  ] = useState(false);

  const attempt =
    getAttemptNumber(
      guesses.length,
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

  const availablePlayers =
    players.filter(
      (player) =>
        !guesses.includes(
          player.id,
        ),
    );

  const routePoints =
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
    );

  const displayedAttempt =
    Math.min(
      guesses.length + 1,
      MAX_ATTEMPTS,
    );

  async function handleSubmit(
    event:
      FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();

    if (
      selectedPlayerId === "" ||
      isSubmitting ||
      status !== "playing"
    ) {
      return;
    }

    setIsSubmitting(true);

    try {
      await onGuess(
        selectedPlayerId,
      );

      setSelectedPlayerId("");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <RouteMapClient
        points={routePoints}
      />

      <div className="flex flex-col">
        <header className="border-b px-4 pb-4 pt-4 sm:px-5 md:px-6 md:pb-5 md:pt-6">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-emerald-600 dark:text-emerald-400">
            {eyebrow}
          </p>

          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
            {title}
          </h1>

          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>

          <div className="mt-4">
            <GameModeTabs
              activeMode={
                activeMode
              }
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {status ===
              "playing" && (
              <span className="rounded-full border bg-background px-3 py-1.5 text-xs font-medium">
                Tentativa{" "}
                {displayedAttempt}
                /{MAX_ATTEMPTS}
              </span>
            )}

            {badges.map(
              (
                badge,
                index,
              ) => (
                <span
                  key={`${badge.label}-${index}`}
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium ${getBadgeClassName(badge.tone)}`}
                >
                  {badge.label}
                </span>
              ),
            )}
          </div>

          {headerAction !==
            undefined && (
            <div className="mt-3">
              {headerAction}
            </div>
          )}
        </header>

        <div className="flex flex-col gap-4 p-4 sm:p-5">
          <ClueList
            player={
              targetPlayer
            }
            availableClues={
              availableClues
            }
          />

          {guesses.length >
            0 && (
            <GuessHistory
              guesses={
                guesses
              }
              players={
                players
              }
              targetPlayer={
                targetPlayer
              }
            />
          )}

          {status ===
            "playing" && (
            <form
              className="flex flex-col gap-3"
              onSubmit={
                handleSubmit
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

              <Button
                type="submit"
                size="lg"
                disabled={
                  selectedPlayerId ===
                    "" ||
                  isSubmitting
                }
                className="min-h-12 w-full font-semibold"
              >
                {isSubmitting
                  ? "Salvando palpite..."
                  : "Confirmar palpite"}
              </Button>
            </form>
          )}

          {status !==
            "playing" && (
            <section className="rounded-2xl border bg-background p-4">
              <div className="flex items-center gap-3">
                <div
                  aria-hidden="true"
                  className={`flex size-11 shrink-0 items-center justify-center rounded-full font-bold ${
                    status ===
                    "won"
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {status ===
                  "won"
                    ? "✓"
                    : "×"}
                </div>

                <div>
                  <p className="font-bold">
                    {status ===
                    "won"
                      ? "Você acertou!"
                      : "Fim da rodada"}
                  </p>

                  <p className="mt-0.5 text-sm text-muted-foreground">
                    A resposta era{" "}
                    <span className="font-semibold text-foreground">
                      {targetPlayer.name}
                    </span>
                    .
                  </p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-muted/50 p-3">
                  <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
                    Pontuação
                  </p>

                  <p className="mt-1 text-xl font-bold">
                    {score}
                  </p>
                </div>

                <div className="rounded-xl bg-muted/50 p-3">
                  <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
                    Tentativas
                  </p>

                  <p className="mt-1 text-xl font-bold">
                    {guesses.length}
                    /{MAX_ATTEMPTS}
                  </p>
                </div>
              </div>

              <div className="mt-4">
                <GameFeedback
                  mode={
                    activeMode
                  }
                  playerId={
                    targetPlayer.id
                  }
                  playerName={
                    targetPlayer.name
                  }
                  won={
                    status ===
                    "won"
                  }
                  score={
                    score
                  }
                  attemptsUsed={
                    guesses.length
                  }
                />
              </div>

              {resultAction !==
                undefined && (
                <div className="mt-4">
                  {resultAction}
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </>
  );
}
