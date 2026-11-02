import type {
  ProfileProgressStats,
} from "@/lib/supabase/profile-progress";

type ProfileStatsProps = {
  stats:
    | ProfileProgressStats
    | null;
};

function formatDateKey(
  dateKey: string,
): string {
  const [
    year,
    month,
    day,
  ] =
    dateKey.split("-");

  if (
    year === undefined ||
    month === undefined ||
    day === undefined
  ) {
    return dateKey;
  }

  return `${day}/${month}/${year}`;
}

export function ProfileStats({
  stats,
}: ProfileStatsProps) {
  return (
    <section
      aria-labelledby="profile-stats-title"
      className="flex flex-col gap-4"
    >
      <div>
        <h2
          id="profile-stats-title"
          className="text-lg font-bold"
        >
          Estatísticas
        </h2>

        <p className="mt-1 text-sm text-muted-foreground">
          Seu desempenho no
          desafio diário.
        </p>
      </div>

      {stats === null ? (
        <div className="rounded-2xl border bg-background px-4 py-8 text-center">
          <p className="text-sm font-semibold">
            Estatísticas indisponíveis
          </p>

          <p className="mt-1 text-xs text-muted-foreground">
            Não foi possível carregar
            seu progresso sincronizado.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="rounded-2xl border bg-background p-4">
              <p className="text-xs text-muted-foreground">
                Streak
              </p>

              <p className="mt-1 text-2xl font-bold">
                🔥 {stats.streak}
              </p>

              <p className="mt-1 text-xs text-muted-foreground">
                dias
              </p>
            </div>

            <div className="rounded-2xl border bg-background p-4">
              <p className="text-xs text-muted-foreground">
                Partidas
              </p>

              <p className="mt-1 text-2xl font-bold">
                {
                  stats.totalGames
                }
              </p>

              <p className="mt-1 text-xs text-muted-foreground">
                concluídas
              </p>
            </div>

            <div className="rounded-2xl border bg-background p-4">
              <p className="text-xs text-muted-foreground">
                Vitórias
              </p>

              <p className="mt-1 text-2xl font-bold">
                {stats.wins}
              </p>

              <p className="mt-1 text-xs text-muted-foreground">
                {stats.winRate}%
                de acerto
              </p>
            </div>

            <div className="rounded-2xl border bg-background p-4">
              <p className="text-xs text-muted-foreground">
                Melhor
              </p>

              <p className="mt-1 text-2xl font-bold">
                {
                  stats.bestScore
                }
              </p>

              <p className="mt-1 text-xs text-muted-foreground">
                pontos
              </p>
            </div>
          </div>

          <div className="rounded-2xl border bg-background">
            <div className="border-b px-4 py-3">
              <h3 className="text-sm font-semibold">
                Partidas recentes
              </h3>
            </div>

            {stats
              .recentGames
              .length === 0 ? (
              <div className="px-4 py-8 text-center">
                <p className="text-sm font-medium">
                  Nenhuma partida
                  ainda
                </p>

                <p className="mt-1 text-xs text-muted-foreground">
                  Seu histórico
                  aparecerá aqui
                  depois que você
                  concluir um
                  desafio.
                </p>
              </div>
            ) : (
              <div className="divide-y">
                {stats.recentGames.map(
                  (
                    game,
                  ) => (
                    <div
                      key={`${game.dateKey}-${game.edition}`}
                      className="flex items-center gap-3 px-4 py-3"
                    >
                      <div
                        aria-hidden="true"
                        className={`flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                          game.won
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {game.won
                          ? "✓"
                          : "×"}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold">
                          Desafio #
                          {
                            game.edition
                          }
                        </p>

                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {formatDateKey(
                            game.dateKey,
                          )}
                        </p>
                      </div>

                      <div className="shrink-0 text-right">
                        <p className="text-sm font-bold">
                          {
                            game.score
                          }
                        </p>

                        <p className="text-[11px] text-muted-foreground">
                          {
                            game.attemptsUsed
                          }
                          /6
                          tentativas
                        </p>
                      </div>
                    </div>
                  ),
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 px-3 py-2.5">
            <span
              aria-hidden="true"
              className="size-2 rounded-full bg-emerald-500"
            />

            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              Progresso sincronizado
              com sua conta
            </p>
          </div>
        </>
      )}
    </section>
  );
}