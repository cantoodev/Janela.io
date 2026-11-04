"use client";

import {
  useMemo,
  useState,
} from "react";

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
  GAME_DIFFICULTY_OPTIONS,
  getGameDifficultyOption,
  type GameDifficulty,
} from "@/lib/game/difficulty";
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

function formatMultiplier(
  value:
    number,
): string {
  return value
    .toLocaleString(
      "pt-BR",
      {
        minimumFractionDigits:
          value === 1
            ? 0
            : 2,
        maximumFractionDigits:
          2,
      },
    );
}

function ArrowIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      className="size-4"
    >
      <path
        d="M4 10h11M11 6l4 4-4 4"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow:
    string;
  title:
    string;
  description?:
    string;
}) {
  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        {
          eyebrow
        }
      </p>

      <h2 className="mt-1 text-sm font-semibold tracking-[-0.01em] sm:text-base">
        {
          title
        }
      </h2>

      {description !==
        undefined && (
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          {
            description
          }
        </p>
      )}
    </div>
  );
}

export function QuickBoard({
  players,
}: QuickBoardProps) {
  const [
    selectedDifficulty,
    setSelectedDifficulty,
  ] =
    useState<GameDifficulty>(
      DEFAULT_GAME_DIFFICULTY,
    );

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
      () => {
        if (
          selectedPoolId ===
          null
        ) {
          return [];
        }

        const categoryPlayers =
          filterQuickPlayers(
            players,
            selectedPoolId,
          );

        return filterPlayersByDifficulty(
          categoryPlayers,
          selectedDifficulty,
        );
      },
      [
        players,
        selectedPoolId,
        selectedDifficulty,
      ],
    );

  const targetPlayer =
    progress ===
    null
      ? undefined
      : players.find(
          (player) =>
            player.id ===
            progress.targetPlayerId,
        );

  const difficultyOption =
    getGameDifficultyOption(
      selectedDifficulty,
    );

  function getDifficultyPoolCount(
    poolId:
      QuickPoolId,
  ): number {
    const categoryPlayers =
      filterQuickPlayers(
        players,
        poolId,
      );

    return filterPlayersByDifficulty(
      categoryPlayers,
      selectedDifficulty,
    ).length;
  }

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

    const categoryPlayers =
      filterQuickPlayers(
        players,
        poolId,
      );

    const poolPlayers =
      filterPlayersByDifficulty(
        categoryPlayers,
        selectedDifficulty,
      );

    if (
      poolPlayers.length ===
      0
    ) {
      setErrorMessage(
        "Essa combinação de categoria e dificuldade não possui jogadores disponíveis.",
      );

      return;
    }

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
          selectedDifficulty,
        );

      const targetBelongsToPool =
        poolPlayers.some(
          (player) =>
            player.id ===
            next.targetPlayerId,
        );

      if (
        !targetBelongsToPool ||
        next.difficulty !==
          selectedDifficulty
      ) {
        next =
          await createQuickProgress(
            poolPlayers,
            selectedDifficulty,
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
    playerId:
      string,
  ): Promise<void> {
    if (
      progress ===
        null ||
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
          streak:
            1,
        });

      const score =
        applyDifficultyScore(
          baseScore,
          progress.difficulty,
        );

      await completeQuickProgress(
        {
          runId:
            progress.runId,
          roundId:
            progress.roundId,
          targetPlayerId:
            targetPlayer.id,
          won:
            true,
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
      });

      return;
    }

    if (
      attemptNumber >=
      MAX_ATTEMPTS
    ) {
      await completeQuickProgress(
        {
          runId:
            progress.runId,
          roundId:
            progress.roundId,
          targetPlayerId:
            targetPlayer.id,
          won:
            false,
          attemptsUsed:
            attemptNumber,
          score:
            0,
        },
      );

      setProgress({
        ...progress,
        guesses:
          nextGuesses,
        status:
          "lost",
        score:
          0,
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
          selectedDifficulty,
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

  function handleChangeConfiguration():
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

        <header className="border-b px-4 pb-4 pt-4 sm:px-5 md:px-6 md:pb-5 md:pt-6">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-emerald-600 dark:text-emerald-400">
            Partida rápida
          </p>

          <h1 className="mt-1 text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
            Escolha o desafio
          </h1>

          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
            Defina o nível e o grupo de jogadores. A partida começa assim que você escolher a categoria.
          </p>

          <div className="mt-4">
            <GameModeTabs
              activeMode="quick"
            />
          </div>
        </header>

        <div className="px-4 py-5 sm:px-5 md:px-6">
          <section>
            <div className="flex items-end justify-between gap-3">
              <SectionHeading
                eyebrow="Dificuldade"
                title="Escolha o nível"
                description="O nível altera o pool, as pistas e a pontuação."
              />

              <span className="hidden shrink-0 rounded-full border bg-muted/20 px-2.5 py-1 text-[11px] font-medium text-muted-foreground sm:inline-flex">
                ×
                {
                  formatMultiplier(
                    difficultyOption
                      .scoreMultiplier,
                  )
                }{" "}
                pts
              </span>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2">
              {GAME_DIFFICULTY_OPTIONS.map(
                (
                  option,
                ) => {
                  const active =
                    selectedDifficulty ===
                    option.id;

                  return (
                    <button
                      key={
                        option.id
                      }
                      type="button"
                      aria-pressed={
                        active
                      }
                      disabled={
                        isLoading
                      }
                      onClick={() => {
                        setSelectedDifficulty(
                          option.id,
                        );

                        setErrorMessage(
                          null,
                        );
                      }}
                      className={
                        active
                          ? "relative min-h-[68px] rounded-2xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-3 text-left ring-1 ring-emerald-500/10 transition-colors"
                          : "relative min-h-[68px] rounded-2xl border bg-background px-3 py-3 text-left transition-colors hover:bg-muted/30"
                      }
                    >
                      <span className="block text-sm font-semibold">
                        {
                          option.label
                        }
                      </span>

                      <span
                        className={
                          active
                            ? "mt-1 block text-[11px] font-medium text-emerald-700 dark:text-emerald-400"
                            : "mt-1 block text-[11px] text-muted-foreground"
                        }
                      >
                        ×
                        {
                          formatMultiplier(
                            option
                              .scoreMultiplier,
                          )
                        }{" "}
                        pts
                      </span>
                    </button>
                  );
                },
              )}
            </div>

            <div className="mt-3 rounded-xl bg-muted/25 px-3.5 py-3">
              <p className="text-xs leading-relaxed text-muted-foreground">
                {
                  difficultyOption
                    .description
                }
              </p>
            </div>
          </section>

          <div className="my-5 border-t" />

          <section>
            <SectionHeading
              eyebrow="Categoria"
              title="Quem pode aparecer?"
              description="Escolha um grupo para iniciar a rodada."
            />

            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {primaryOptions.map(
                (
                  option,
                ) => (
                  <button
                    key={
                      option.id
                    }
                    type="button"
                    disabled={
                      isLoading
                    }
                    onClick={() => {
                      void loadPool(
                        option.id,
                      );
                    }}
                    className="group flex min-h-[72px] items-center justify-between gap-3 rounded-2xl border bg-background px-4 py-3 text-left transition-all hover:border-emerald-500/25 hover:bg-muted/25 disabled:pointer-events-none disabled:opacity-60"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-semibold">
                          {
                            option.label
                          }
                        </p>

                        <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium tabular-nums text-muted-foreground">
                          {
                            getDifficultyPoolCount(
                              option.id,
                            )
                          }
                        </span>
                      </div>

                      <p className="mt-1 line-clamp-1 text-[11px] leading-relaxed text-muted-foreground">
                        {
                          option.description
                        }
                      </p>
                    </div>

                    <span className="shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground">
                      <ArrowIcon />
                    </span>
                  </button>
                ),
              )}
            </div>
          </section>

          <div className="my-5 border-t" />

          <section>
            <SectionHeading
              eyebrow="Liga específica"
              title="Escolha uma das cinco grandes ligas"
            />

            <div className="mt-3 flex flex-wrap gap-2">
              {leagueOptions.map(
                (
                  option,
                ) => (
                  <button
                    key={
                      option.id
                    }
                    type="button"
                    disabled={
                      isLoading
                    }
                    onClick={() => {
                      void loadPool(
                        option.id,
                      );
                    }}
                    className="inline-flex min-h-10 items-center gap-2 rounded-xl border bg-background px-3 text-xs font-medium transition-colors hover:border-emerald-500/25 hover:bg-muted/35 disabled:pointer-events-none disabled:opacity-60"
                  >
                    <span>
                      {
                        option.label
                      }
                    </span>

                    <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] tabular-nums text-muted-foreground">
                      {
                        getDifficultyPoolCount(
                          option.id,
                        )
                      }
                    </span>
                  </button>
                ),
              )}
            </div>
          </section>

          <div className="my-5 border-t" />

          <section className="pb-1">
            <SectionHeading
              eyebrow="Nacionalidade"
              title="Filtrar por país"
              description="Use se quiser uma partida focada em jogadores de uma nacionalidade."
            />

            <select
              defaultValue=""
              disabled={
                isLoading
              }
              aria-label="Escolher nacionalidade"
              onChange={(
                event,
              ) => {
                const value =
                  event
                    .currentTarget
                    .value;

                if (
                  value ===
                  ""
                ) {
                  return;
                }

                void loadPool(
                  value as QuickPoolId,
                );
              }}
              className="mt-3 min-h-11 w-full rounded-xl border bg-background px-3 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="">
                Escolha uma nacionalidade
              </option>

              {nationalityOptions.map(
                (
                  option,
                ) => (
                  <option
                    key={
                      option.id
                    }
                    value={
                      option.id
                    }
                  >
                    {
                      option.label
                    } ·{" "}
                    {
                      getDifficultyPoolCount(
                        option.id,
                      )
                    } jogadores
                  </option>
                ),
              )}
            </select>
          </section>
        </div>
      </>
    );
  }

  if (
    isLoading
  ) {
    return (
      <div className="flex min-h-64 items-center justify-center px-5 py-8 text-center">
        <div>
          <span
            aria-hidden="true"
            className="mx-auto block size-2 animate-pulse rounded-full bg-emerald-500"
          />

          <p className="mt-3 text-sm font-medium">
            Preparando partida
          </p>

          <p className="mt-1 text-xs text-muted-foreground">
            {
              selectedPoolOption
                ?.label ??
              "Modo rápido"
            }{" "}
            ·{" "}
            {
              difficultyOption
                .label
            }
          </p>
        </div>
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
      <div className="flex min-h-64 items-center justify-center p-5">
        <div className="w-full max-w-sm text-center">
          <p className="text-base font-semibold">
            Não foi possível carregar a partida
          </p>

          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {errorMessage ??
              "Jogador da rodada não encontrado."}
          </p>

          <div className="mt-4 grid gap-2 sm:grid-cols-2">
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
                handleChangeConfiguration
              }
            >
              Configurar
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const activeDifficultyOption =
    getGameDifficultyOption(
      progress.difficulty,
    );

  return (
    <ModeRound
      activeMode="quick"
      eyebrow="Modo rápido"
      title="Quem é este jogador?"
      description="Descubra o jogador pela trajetória e pelas pistas liberadas."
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
      difficulty={
        progress.difficulty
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
            `${activeDifficultyOption.label} · ×${formatMultiplier(
              activeDifficultyOption
                .scoreMultiplier,
            )}`,
          tone:
            "default",
        },
      ]}
      headerAction={
        <button
          type="button"
          onClick={
            handleChangeConfiguration
          }
          className="inline-flex min-h-9 items-center rounded-xl border bg-background px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Configurar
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
              handleChangeConfiguration
            }
          >
            Configurar
          </Button>
        </div>
      }
    />
  );
}
