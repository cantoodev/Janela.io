import type {
  DailyComparisonStatus,
  DailyGuessHistoryItem,
} from "@/lib/game/daily-game";

type DailyGuessHistoryProps = {
  history:
    DailyGuessHistoryItem[];
};

function getStatusLabel(
  status:
    DailyComparisonStatus,
): string {
  if (
    status ===
      "green"
  ) {
    return "Mesmo clube na mesma posição da carreira";
  }

  if (
    status ===
      "yellow"
  ) {
    return "Clube presente em outra posição da carreira";
  }

  return "Clube não aparece na carreira";
}

function getStatusClassName(
  status:
    DailyComparisonStatus,
): string {
  if (
    status ===
      "green"
  ) {
    return "border-emerald-600/30 bg-emerald-500 text-white";
  }

  if (
    status ===
      "yellow"
  ) {
    return "border-amber-500/30 bg-amber-400 text-amber-950";
  }

  return "border-border bg-muted text-muted-foreground";
}

export function DailyGuessHistory({
  history,
}: DailyGuessHistoryProps) {
  if (
    history.length ===
    0
  ) {
    return null;
  }

  return (
    <section
      aria-labelledby="guess-history-title"
      className="flex flex-col gap-3"
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2
            id="guess-history-title"
            className="text-sm font-semibold"
          >
            Seus palpites
          </h2>

          <p className="mt-0.5 text-xs text-muted-foreground">
            Compare a carreira de cada jogador com a rota correta.
          </p>
        </div>

        <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
          {history.length}/6
        </span>
      </div>

      <div className="flex flex-col gap-2">
        {history.map(
          (
            item,
            index,
          ) => (
            <article
              key={`${item.playerId}-${index}`}
              className="rounded-xl bg-muted/40 p-3"
            >
              <div className="flex items-start gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-background text-xs font-bold shadow-sm">
                  {index + 1}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">
                        {item.playerName}
                      </p>

                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {item.career.length}{" "}
                        {item.career.length ===
                        1
                          ? "passagem"
                          : "passagens"}
                      </p>
                    </div>
                  </div>

                  <div
                    className="mt-3 flex flex-wrap gap-1.5"
                    aria-label={`Comparação da carreira de ${item.playerName}`}
                  >
                    {item.career.map(
                      (
                        stop,
                        stopIndex,
                      ) => (
                        <span
                          key={`${item.playerId}-${stopIndex}`}
                          title={getStatusLabel(
                            stop.status,
                          )}
                          aria-label={`${stopIndex + 1}: ${getStatusLabel(stop.status)}`}
                          className={`flex size-7 items-center justify-center rounded-md border text-[11px] font-bold ${getStatusClassName(stop.status)}`}
                        >
                          {stopIndex +
                            1}
                        </span>
                      ),
                    )}
                  </div>

                  <ol className="mt-3 flex flex-col gap-1.5">
                    {item.career.map(
                      (
                        stop,
                        stopIndex,
                      ) => (
                        <li
                          key={`${item.playerId}-${stop.clubName}-${stopIndex}`}
                          className="flex items-center gap-2"
                        >
                          <span
                            aria-hidden="true"
                            className={`size-2 shrink-0 rounded-full ${
                              stop.status ===
                              "green"
                                ? "bg-emerald-500"
                                : stop.status ===
                                    "yellow"
                                  ? "bg-amber-400"
                                  : "bg-muted-foreground/30"
                            }`}
                          />

                          <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
                            {stop.clubName}
                          </span>
                        </li>
                      ),
                    )}
                  </ol>
                </div>
              </div>
            </article>
          ),
        )}
      </div>

      <div className="grid grid-cols-3 gap-1.5 text-[10px] text-muted-foreground">
        <div className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="size-2.5 rounded-sm bg-emerald-500"
          />

          <span>
            Posição certa
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="size-2.5 rounded-sm bg-amber-400"
          />

          <span>
            Outro ponto
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="size-2.5 rounded-sm bg-muted-foreground/30"
          />

          <span>
            Não aparece
          </span>
        </div>
      </div>
    </section>
  );
}
