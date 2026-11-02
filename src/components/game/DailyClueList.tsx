import type {
  Clue,
} from "@/lib/game/clues";
import type {
  DailyClueData,
} from "@/lib/game/daily-game";

type DailyClueListProps = {
  clues: DailyClueData;
  availableClues:
    readonly Clue[];
};

export function DailyClueList({
  clues,
  availableClues,
}: DailyClueListProps) {
  const hasClubs =
    availableClues.includes(
      "clubs",
    );

  const hasYears =
    availableClues.includes(
      "years",
    );

  const hasNationality =
    availableClues.includes(
      "nationality",
    );

  const hasPosition =
    availableClues.includes(
      "position",
    );

  const hasDebutDecade =
    availableClues.includes(
      "debut-decade",
    );

  const onlyRouteAvailable =
    availableClues.length ===
    1;

  return (
    <section
      aria-labelledby="clues-title"
      className="flex flex-col gap-3"
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2
            id="clues-title"
            className="text-sm font-semibold"
          >
            Pistas
          </h2>

          <p className="mt-0.5 text-xs text-muted-foreground">
            Novas informações aparecem após cada erro.
          </p>
        </div>

        <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
          {availableClues.length}/6
        </span>
      </div>

      {onlyRouteAvailable && (
        <div className="rounded-xl bg-muted/50 p-3">
          <div className="flex items-start gap-3">
            <div
              aria-hidden="true"
              className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-background text-base shadow-sm"
            >
              ◎
            </div>

            <div className="min-w-0">
              <p className="text-sm font-medium">
                Observe a rota
              </p>

              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                Por enquanto, sua única pista é a trajetória desenhada no mapa.
              </p>
            </div>
          </div>
        </div>
      )}

      {hasClubs &&
        clues.career !==
          null && (
          <div className="rounded-xl bg-muted/40 p-3">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Carreira
            </p>

            <ol className="flex flex-col gap-2">
              {clues.career.map(
                (
                  stop,
                  index,
                ) => (
                  <li
                    key={`${stop.clubName}-${index}`}
                    className="flex items-center gap-3"
                  >
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-foreground text-[11px] font-bold text-background">
                      {index + 1}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {stop.clubName}
                      </p>

                      {hasYears &&
                        stop.startYear !==
                          undefined && (
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {stop.endYear ===
                            null
                              ? `${stop.startYear} – atual`
                              : `${stop.startYear} – ${stop.endYear}`}
                          </p>
                        )}
                    </div>
                  </li>
                ),
              )}
            </ol>
          </div>
        )}

      {(hasNationality ||
        hasPosition ||
        hasDebutDecade) && (
        <div className="grid grid-cols-2 gap-2">
          {hasNationality &&
            clues.nationality !==
              null && (
              <div className="rounded-xl bg-muted/40 p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Nacionalidade
                </p>

                <p className="mt-1 text-sm font-semibold">
                  {clues.nationality}
                </p>
              </div>
            )}

          {hasPosition &&
            clues.position !==
              null && (
              <div className="rounded-xl bg-muted/40 p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Posição
                </p>

                <p className="mt-1 text-sm font-semibold">
                  {clues.position}
                </p>
              </div>
            )}

          {hasDebutDecade &&
            clues.debutDecade !==
              null && (
              <div className="rounded-xl bg-muted/40 p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Estreia
                </p>

                <p className="mt-1 text-sm font-semibold">
                  Anos{" "}
                  {clues.debutDecade}
                </p>
              </div>
            )}
        </div>
      )}
    </section>
  );
}
