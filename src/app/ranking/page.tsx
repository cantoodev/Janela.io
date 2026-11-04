import {
  redirect,
} from "next/navigation";
import {
  connection,
} from "next/server";

import {
  AuthenticatedHeader,
} from "@/components/navigation/AuthenticatedHeader";
import playersData from "@/data/players.json";
import {
  GAME_LAUNCH_DATE,
} from "@/lib/game/constants";
import {
  getDailySelection,
} from "@/lib/game/daily";
import {
  playersSchema,
} from "@/lib/game/schema";
import {
  getRankingMonthContext,
  parseMonthlyLeaderboard,
  parseMyMonthlyRank,
} from "@/lib/ranking/monthly";
import type {
  MonthlyRankRow,
} from "@/lib/ranking/monthly";
import {
  createClient,
} from "@/lib/supabase/server";

export const instant =
  false;

const DAILY_POOL_SIZE =
  30;

type RankedPlayer = {
  row:
    MonthlyRankRow;
  avatarUrl:
    string | null;
};

function getAvatarUrl(
  supabase:
    Awaited<
      ReturnType<
        typeof createClient
      >
    >,
  avatarPath:
    string | null,
): string | null {
  if (
    avatarPath ===
    null
  ) {
    return null;
  }

  const {
    data,
  } =
    supabase.storage
      .from(
        "avatars",
      )
      .getPublicUrl(
        avatarPath,
      );

  return data.publicUrl;
}

function RankAvatar({
  player,
  size =
    "medium",
}: {
  player:
    RankedPlayer;
  size?:
    | "small"
    | "medium"
    | "large";
}) {
  const sizeClass =
    size ===
      "large"
      ? "size-16 text-xl"
      : size ===
          "small"
        ? "size-9 text-xs"
        : "size-11 text-sm";

  if (
    player.avatarUrl !==
    null
  ) {
    return (
      <span
        role="img"
        aria-label={`Foto de ${player.row.display_name}`}
        className={`${sizeClass} block shrink-0 rounded-full border bg-muted bg-cover bg-center bg-no-repeat shadow-sm`}
        style={{
          backgroundImage:
            `url("${player.avatarUrl}")`,
        }}
      />
    );
  }

  const initial =
    player.row
      .display_name
      .trim()
      .charAt(0)
      .toUpperCase() ||
    "?";

  return (
    <span
      aria-hidden="true"
      className={`${sizeClass} grid shrink-0 place-items-center rounded-full border bg-foreground font-semibold text-background shadow-sm`}
    >
      {
        initial
      }
    </span>
  );
}

function podiumLabel(
  position: number,
): string {
  if (
    position ===
    1
  ) {
    return "1º";
  }

  if (
    position ===
    2
  ) {
    return "2º";
  }

  return "3º";
}

function PodiumCard({
  player,
}: {
  player:
    RankedPlayer;
}) {
  const position =
    player.row
      .position ??
    0;

  const first =
    position ===
    1;

  return (
    <article
      className={
        first
          ? "relative overflow-hidden rounded-3xl border border-emerald-500/30 bg-emerald-500/10 p-5 shadow-lg sm:p-6"
          : "relative overflow-hidden rounded-3xl border bg-background p-5 shadow-sm sm:p-6"
      }
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <RankAvatar
            player={
              player
            }
            size="large"
          />

          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.15em] text-muted-foreground">
              {
                podiumLabel(
                  position,
                )
              }
              {" lugar"}
            </p>

            <h2 className="mt-1 truncate text-xl font-semibold tracking-[-0.03em]">
              {
                player.row
                  .display_name
              }
            </h2>

            {player.row
              .username !==
              null && (
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                @
                {
                  player.row
                    .username
                }
              </p>
            )}
          </div>
        </div>

        <span className="text-3xl font-semibold tracking-[-0.05em] text-emerald-600 dark:text-emerald-400">
          {
            position
          }
        </span>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-3 border-t pt-4">
        <div>
          <p className="text-lg font-semibold">
            {player.row
              .total_score
              .toLocaleString(
                "pt-BR",
              )}
          </p>

          <p className="mt-0.5 text-[11px] text-muted-foreground">
            pontos
          </p>
        </div>

        <div>
          <p className="text-lg font-semibold">
            {
              player.row
                .wins
            }
          </p>

          <p className="mt-0.5 text-[11px] text-muted-foreground">
            vitórias
          </p>
        </div>

        <div>
          <p className="text-lg font-semibold">
            {
              player.row
                .best_score
            }
          </p>

          <p className="mt-0.5 text-[11px] text-muted-foreground">
            melhor
          </p>
        </div>
      </div>
    </article>
  );
}

export default async function RankingPage() {
  await connection();

  const supabase =
    await createClient();

  const {
    data: {
      user,
    },
  } =
    await supabase.auth
      .getUser();

  if (
    user ===
    null
  ) {
    redirect(
      "/login?next=/ranking",
    );
  }

  const {
    data:
      profile,
  } =
    await supabase
      .from(
        "profiles",
      )
      .select(
        "username, display_name",
      )
      .eq(
        "id",
        user.id,
      )
      .maybeSingle();

  if (
    profile ===
      null ||
    profile.username ===
      null
  ) {
    redirect(
      "/onboarding",
    );
  }

  const players =
    playersSchema.parse(
      playersData,
    );

  const dailyPoolSize =
    Math.min(
      DAILY_POOL_SIZE,
      players.length,
    );

  const dailySelection =
    getDailySelection({
      date:
        new Date(),
      launchDateKey:
        GAME_LAUNCH_DATE,
      totalPlayers:
        dailyPoolSize,
    });

  const [
    leaderboardResult,
    myRankResult,
  ] =
    await Promise.all([
      supabase.rpc(
        "get_monthly_leaderboard",
      ),
      supabase.rpc(
        "get_my_monthly_rank",
      ),
    ]);

  const leaderboard =
    parseMonthlyLeaderboard(
      leaderboardResult.data,
    );

  const myRank =
    parseMyMonthlyRank(
      myRankResult.data,
    );

  const rankedPlayers:
    RankedPlayer[] =
    leaderboard.map(
      (row) => ({
        row,
        avatarUrl:
          getAvatarUrl(
            supabase,
            row.avatar_path,
          ),
      }),
    );

  const topThree =
    rankedPlayers.slice(
      0,
      3,
    );

  const remaining =
    rankedPlayers.slice(
      3,
    );

  const month =
    getRankingMonthContext(
      new Date(),
    );

  const nickname =
    profile.display_name
      ?.trim() ||
    profile.username;

  const myAvatarUrl =
    getAvatarUrl(
      supabase,
      myRank?.avatar_path ??
        null,
    );

  const myWinRate =
    myRank !==
      null &&
    myRank.games >
      0
      ? Math.round(
          myRank.wins /
            myRank.games *
            100,
        )
      : 0;

  return (
    <main className="min-h-dvh bg-muted/20 pb-16 pt-24 text-foreground">
      <AuthenticatedHeader
        nickname={
          nickname
        }
        challengeNumber={
          dailySelection
            .edition
        }
      />

      <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <section className="flex flex-col gap-4 rounded-3xl border bg-background p-5 shadow-sm sm:p-7 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400">
              Ranking global mensal
            </p>

            <h1 className="mt-2 text-3xl font-semibold tracking-[-0.045em] sm:text-4xl">
              {
                month.label
              }
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
              Somamos apenas os scores verificados dos Dailies deste mês. O próximo ciclo começa automaticamente em{" "}
              {
                month.nextResetLabel
              }
              , sem apagar o histórico anterior.
            </p>
          </div>

          <div className="rounded-2xl border bg-muted/20 px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Participantes com pontos
            </p>

            <p className="mt-1 text-2xl font-semibold">
              {
                rankedPlayers.length
              }
            </p>
          </div>
        </section>

        {myRank !==
          null && (
          <section className="mt-5 rounded-3xl border bg-background p-5 shadow-sm sm:p-6">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-3">
                <RankAvatar
                  player={{
                    row:
                      myRank,
                    avatarUrl:
                      myAvatarUrl,
                  }}
                  size="medium"
                />

                <div className="min-w-0">
                  <p className="text-xs font-regular uppercase tracking-[0.14em] text-muted-foreground">
                    Sua temporada
                  </p>

                  <p className="mt-1 truncate text-lg font-semibold">
                    {
                      myRank.display_name
                    }
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl bg-muted/40 px-4 py-3">
                  <p className="text-xs text-muted-foreground">
                    Posição
                  </p>

                  <p className="mt-1 text-xl font-semibold">
                    {myRank.position ===
                    null
                      ? "—"
                      : `#${myRank.position}`}
                  </p>
                </div>

                <div className="rounded-xl bg-muted/40 px-4 py-3">
                  <p className="text-xs text-muted-foreground">
                    Pontos
                  </p>

                  <p className="mt-1 text-xl font-semibold">
                    {myRank.total_score.toLocaleString(
                      "pt-BR",
                    )}
                  </p>
                </div>

                <div className="rounded-xl bg-muted/40 px-4 py-3">
                  <p className="text-xs text-muted-foreground">
                    Vitórias
                  </p>

                  <p className="mt-1 text-xl font-semibold">
                    {
                      myRank.wins
                    }
                  </p>
                </div>

                <div className="rounded-xl bg-muted/40 px-4 py-3">
                  <p className="text-xs text-muted-foreground">
                    Aproveitamento
                  </p>

                  <p className="mt-1 text-xl font-semibold">
                    {
                      myWinRate
                    }
                    %
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        {topThree.length >
        0 ? (
          <>
            <section className="mt-5 grid gap-3 lg:grid-cols-3">
              {topThree.map(
                (player) => (
                  <PodiumCard
                    key={
                      player.row
                        .user_id
                    }
                    player={
                      player
                    }
                  />
                ),
              )}
            </section>

            {remaining.length >
              0 && (
              <section className="mt-5 overflow-hidden rounded-3xl border bg-background shadow-sm">
                <div className="border-b px-5 py-4 sm:px-6">
                  <h2 className="text-lg font-semibold tracking-[-0.025em]">
                    Classificação completa
                  </h2>

                  <p className="mt-1 text-xs text-muted-foreground">
                    Todos os jogadores que pontuaram no mês atual.
                  </p>
                </div>

                <div className="divide-y">
                  {remaining.map(
                    (player) => (
                      <article
                        key={
                          player.row
                            .user_id
                        }
                        className="grid grid-cols-[44px_minmax(0,1fr)] items-center gap-3 px-4 py-3 sm:grid-cols-[56px_minmax(0,1fr)_110px_88px_88px] sm:px-6"
                      >
                        <span className="text-center text-sm font-semibold text-muted-foreground">
                          #
                          {
                            player.row
                              .position
                          }
                        </span>

                        <div className="flex min-w-0 items-center gap-3">
                          <RankAvatar
                            player={
                              player
                            }
                            size="small"
                          />

                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold">
                              {
                                player.row
                                  .display_name
                              }
                            </p>

                            <p className="truncate text-xs text-muted-foreground sm:hidden">
                              {player.row
                                .total_score
                                .toLocaleString(
                                  "pt-BR",
                                )}
                              {" pts · "}
                              {
                                player.row
                                  .wins
                              }
                              {" vitórias"}
                            </p>

                            {player.row
                              .username !==
                              null && (
                              <p className="hidden truncate text-xs text-muted-foreground sm:block">
                                @
                                {
                                  player.row
                                    .username
                                }
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="hidden text-right sm:block">
                          <p className="text-sm font-semibold">
                            {player.row
                              .total_score
                              .toLocaleString(
                                "pt-BR",
                              )}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            pontos
                          </p>
                        </div>

                        <div className="hidden text-right sm:block">
                          <p className="text-sm font-bold">
                            {
                              player.row
                                .wins
                            }
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            vitórias
                          </p>
                        </div>

                        <div className="hidden text-right sm:block">
                          <p className="text-sm font-bold">
                            {
                              player.row
                                .best_score
                            }
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            melhor
                          </p>
                        </div>
                      </article>
                    ),
                  )}
                </div>
              </section>
            )}
          </>
        ) : (
          <section className="mt-5 rounded-3xl border bg-background p-8 text-center shadow-sm">
            <p className="text-lg font-semibold">
              O ranking deste mês ainda está vazio.
            </p>

            <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
              Assim que alguém concluir um Daily com pontuação válida, o leaderboard mensal começa a aparecer aqui.
            </p>
          </section>
        )}

        <section className="mt-5 rounded-2xl border bg-background/70 p-4 text-xs leading-5 text-muted-foreground">
          <strong className="text-foreground">
            Critérios de desempate:
          </strong>
          {" "}
          pontuação total, vitórias, melhor score e quantidade de Dailies disputados. A pontuação é calculada e validada no servidor antes de entrar no ranking.
        </section>
      </div>
    </main>
  );
}
