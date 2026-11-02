import Link from "next/link";

import {
  getRankingPeriodLabel,
  rankingPeriods,
  type RankingEntry,
  type RankingPeriod,
} from "@/lib/ranking";

type RankingBoardProps = {
  period:
    RankingPeriod;
  entries:
    RankingEntry[];
  me:
    RankingEntry | null;
};

function getMedal(
  position: number,
): string {
  if (
    position ===
    1
  ) {
    return "🥇";
  }

  if (
    position ===
    2
  ) {
    return "🥈";
  }

  if (
    position ===
    3
  ) {
    return "🥉";
  }

  return `#${position}`;
}

function getInitial(
  entry:
    RankingEntry,
): string {
  return entry.display_name
    .charAt(0)
    .toUpperCase();
}

export function RankingBoard({
  period,
  entries,
  me,
}: RankingBoardProps) {
  const podium =
    entries.slice(
      0,
      3,
    );

  const remaining =
    entries.slice(
      3,
    );

  return (
    <div className="mx-auto w-full max-w-5xl">
      <section className="rounded-3xl border bg-background/95 p-5 shadow-xl sm:p-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400">
              Daily
            </p>

            <h1 className="mt-1 text-3xl font-black tracking-[-0.04em] sm:text-4xl">
              Ranking global
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
              Somente pontuações verificadas entram aqui. Empates são ordenados por vitórias e melhor pontuação.
            </p>
          </div>

          <div className="flex rounded-xl bg-muted p-1">
            {rankingPeriods.map(
              (
                item,
              ) => {
                const active =
                  item ===
                  period;

                return (
                  <Link
                    key={
                      item
                    }
                    href={
                      `/ranking?period=${item}`
                    }
                    aria-current={
                      active
                        ? "page"
                        : undefined
                    }
                    className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                      active
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {getRankingPeriodLabel(
                      item,
                    )}
                  </Link>
                );
              },
            )}
          </div>
        </div>

        {me !==
          null && (
          <div className="mt-6 flex items-center gap-4 rounded-2xl border border-emerald-500/20 bg-emerald-500/8 p-4">
            <div className="grid size-12 shrink-0 place-items-center rounded-full bg-emerald-500/15 text-sm font-black text-emerald-700 dark:text-emerald-300">
              {
                me.position
              }º
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-muted-foreground">
                Sua posição
              </p>

              <p className="truncate font-bold">
                {
                  me.display_name
                }
              </p>
            </div>

            <div className="text-right">
              <p className="text-lg font-black">
                {
                  me.total_score
                }
              </p>

              <p className="text-[11px] text-muted-foreground">
                pontos
              </p>
            </div>
          </div>
        )}
      </section>

      {entries.length ===
        0 ? (
        <section className="mt-4 rounded-3xl border bg-background/95 p-8 text-center shadow-lg">
          <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-muted text-2xl">
            🏆
          </div>

          <h2 className="mt-4 text-lg font-bold">
            Ainda não há pontuações verificadas
          </h2>

          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
            Conclua o Daily para inaugurar o ranking deste período.
          </p>

          <Link
            href="/play"
            className="mt-5 inline-flex rounded-xl bg-foreground px-5 py-2.5 text-sm font-semibold text-background"
          >
            Jogar Daily
          </Link>
        </section>
      ) : (
        <>
          <section className="mt-4 grid gap-3 sm:grid-cols-3">
            {podium.map(
              (
                entry,
              ) => (
                <article
                  key={
                    entry.user_id
                  }
                  className="rounded-2xl border bg-background/95 p-4 shadow-lg"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-2xl">
                      {getMedal(
                        entry.position,
                      )}
                    </span>

                    <span className="text-xs font-semibold text-muted-foreground">
                      {
                        entry.wins
                      }{" "}
                      {entry.wins ===
                      1
                        ? "vitória"
                        : "vitórias"}
                    </span>
                  </div>

                  <div className="mt-5 flex items-center gap-3">
                    <span className="grid size-11 place-items-center rounded-full bg-foreground text-sm font-black text-background">
                      {getInitial(
                        entry,
                      )}
                    </span>

                    <div className="min-w-0">
                      <p className="truncate font-bold">
                        {
                          entry.display_name
                        }
                      </p>

                      {entry.username !==
                        null && (
                        <p className="truncate text-xs text-muted-foreground">
                          @
                          {
                            entry.username
                          }
                        </p>
                      )}
                    </div>
                  </div>

                  <p className="mt-5 text-2xl font-black tracking-[-0.03em]">
                    {
                      entry.total_score
                    }
                  </p>

                  <p className="text-xs text-muted-foreground">
                    pontos
                  </p>
                </article>
              ),
            )}
          </section>

          <section className="mt-4 overflow-hidden rounded-3xl border bg-background/95 shadow-lg">
            <div className="grid grid-cols-[54px_minmax(0,1fr)_76px] items-center border-b px-4 py-3 text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground sm:grid-cols-[64px_minmax(0,1fr)_90px_90px_100px]">
              <span>
                Pos.
              </span>
              <span>
                Jogador
              </span>
              <span className="text-right">
                Pontos
              </span>
              <span className="hidden text-right sm:block">
                Vitórias
              </span>
              <span className="hidden text-right sm:block">
                Melhor
              </span>
            </div>

            {remaining.map(
              (
                entry,
              ) => (
                <div
                  key={
                    entry.user_id
                  }
                  className="grid grid-cols-[54px_minmax(0,1fr)_76px] items-center border-b px-4 py-3 last:border-b-0 sm:grid-cols-[64px_minmax(0,1fr)_90px_90px_100px]"
                >
                  <span className="text-sm font-bold text-muted-foreground">
                    #
                    {
                      entry.position
                    }
                  </span>

                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-muted text-xs font-black">
                      {getInitial(
                        entry,
                      )}
                    </span>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">
                        {
                          entry.display_name
                        }
                      </p>

                      {entry.username !==
                        null && (
                        <p className="truncate text-[11px] text-muted-foreground">
                          @
                          {
                            entry.username
                          }
                        </p>
                      )}
                    </div>
                  </div>

                  <span className="text-right text-sm font-black">
                    {
                      entry.total_score
                    }
                  </span>

                  <span className="hidden text-right text-sm text-muted-foreground sm:block">
                    {
                      entry.wins
                    }
                    /
                    {
                      entry.games
                    }
                  </span>

                  <span className="hidden text-right text-sm font-semibold sm:block">
                    {
                      entry.best_score
                    }
                  </span>
                </div>
              ),
            )}
          </section>
        </>
      )}
    </div>
  );
}
