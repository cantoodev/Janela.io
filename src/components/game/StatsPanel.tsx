import { APP_NAME } from "@/config/app";
import type {
  HistoryEntry,
  StatsStorageState,
} from "@/lib/storage";

type StatsPanelProps = {
  stats: StatsStorageState;
};

function getBestScore(
  history: HistoryEntry[],
): number {
  return history.reduce(
    (best, entry) =>
      Math.max(best, entry.score),
    0,
  );
}

function getWins(
  history: HistoryEntry[],
): number {
  return history.filter(
    (entry) => entry.won,
  ).length;
}

export function StatsPanel({
  stats,
}: StatsPanelProps) {
  const totalGames =
    stats.history.length;

  const wins =
    getWins(stats.history);

  const losses =
    totalGames - wins;

  const bestScore =
    getBestScore(stats.history);

  const recentHistory =
    [...stats.history]
      .reverse()
      .slice(0, 10);

  return (
    <section className="rounded-xl border p-4">
      <div className="flex flex-col gap-1">
        <h2 className="font-semibold">
          Estatísticas
        </h2>

        <p className="text-sm text-muted-foreground">
          Histórico salvo neste navegador.
        </p>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-lg border p-3">
          <p className="text-xs text-muted-foreground">
            Streak
          </p>

          <p className="mt-1 text-2xl font-bold">
            🔥 {stats.streak}
          </p>
        </div>

        <div className="rounded-lg border p-3">
          <p className="text-xs text-muted-foreground">
            Partidas
          </p>

          <p className="mt-1 text-2xl font-bold">
            {totalGames}
          </p>
        </div>

        <div className="rounded-lg border p-3">
          <p className="text-xs text-muted-foreground">
            Vitórias
          </p>

          <p className="mt-1 text-2xl font-bold">
            {wins}
          </p>
        </div>

        <div className="rounded-lg border p-3">
          <p className="text-xs text-muted-foreground">
            Melhor pontuação
          </p>

          <p className="mt-1 text-2xl font-bold">
            {bestScore}
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-4 text-sm text-muted-foreground">
        <p>
          Vitórias: {wins}
        </p>

        <p>
          Derrotas: {losses}
        </p>
      </div>

      <div className="mt-5">
        <h3 className="text-sm font-semibold">
          Histórico recente
        </h3>

        {recentHistory.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">
            Nenhuma partida concluída ainda.
          </p>
        ) : (
          <div className="mt-3 flex flex-col gap-2">
            {recentHistory.map(
              (entry) => (
                <div
                  key={entry.dateKey}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border px-3 py-2"
                >
                  <div>
                    <p className="text-sm font-medium">
                      {APP_NAME} #{entry.edition}
                    </p>

                    <p className="text-xs text-muted-foreground">
                      {entry.dateKey}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-sm font-medium">
                      {entry.won
                        ? `${entry.attemptsUsed}/6`
                        : "X/6"}
                    </p>

                    <p className="text-xs text-muted-foreground">
                      {entry.score} pts
                    </p>
                  </div>
                </div>
              ),
            )}
          </div>
        )}
      </div>
    </section>
  );
}