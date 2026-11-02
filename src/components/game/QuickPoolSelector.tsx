"use client";

import {
  GameModeTabs,
} from "@/components/game/GameModeTabs";
import {
  MIN_QUICK_POOL_SIZE,
  type QuickPoolId,
  type QuickPoolOption,
} from "@/lib/game/quick-pools";

type QuickPoolSelectorProps = {
  primaryOptions:
    QuickPoolOption[];
  leagueOptions:
    QuickPoolOption[];
  nationalityOptions:
    QuickPoolOption[];
  selectedPoolId:
    QuickPoolId | null;
  onSelect: (
    poolId:
      QuickPoolId,
  ) => void;
};

function isUnavailable(
  option:
    QuickPoolOption,
): boolean {
  return (
    option.count <
    MIN_QUICK_POOL_SIZE
  );
}

function getCompactDescription(
  option:
    QuickPoolOption,
): string {
  if (
    option.id ===
    "all"
  ) {
    return `Todos os ${option.count} jogadores.`;
  }

  if (
    option.id ===
    "brazil"
  ) {
    return "Passagem por clubes do Brasil.";
  }

  if (
    option.id ===
    "top-five"
  ) {
    return "Inglaterra, Espanha, Alemanha, Itália e França.";
  }

  if (
    option.id ===
    "big-clubs"
  ) {
    return "Trajetórias pelos gigantes do futebol.";
  }

  return option.description;
}

function PoolCard({
  option,
  selected,
  onSelect,
}: {
  option:
    QuickPoolOption;
  selected: boolean;
  onSelect: (
    poolId:
      QuickPoolId,
  ) => void;
}) {
  const unavailable =
    isUnavailable(
      option,
    );

  return (
    <button
      type="button"
      disabled={
        unavailable
      }
      aria-pressed={
        selected
      }
      onClick={() =>
        onSelect(
          option.id,
        )
      }
      className={`group flex min-h-[112px] flex-col justify-between rounded-2xl border p-3.5 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-45 ${
        selected
          ? "border-emerald-500/40 bg-emerald-500/10"
          : "bg-background hover:border-emerald-500/30 hover:bg-muted/35"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="font-bold tracking-[-0.02em]">
          {
            option.label
          }
        </p>

        <span
          className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
            selected
              ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
              : "bg-muted/30 text-muted-foreground"
          }`}
        >
          {
            option.count
          }
        </span>
      </div>

      <div className="mt-3">
        <p className="text-[11px] leading-5 text-muted-foreground">
          {
            getCompactDescription(
              option,
            )
          }
        </p>

        {unavailable && (
          <p className="mt-1 text-[10px] font-semibold text-amber-600 dark:text-amber-400">
            Pool insuficiente
          </p>
        )}
      </div>
    </button>
  );
}

export function QuickPoolSelector({
  primaryOptions,
  leagueOptions,
  nationalityOptions,
  selectedPoolId,
  onSelect,
}: QuickPoolSelectorProps) {
  const selectedNationality =
    selectedPoolId
      ?.startsWith(
        "nationality:",
      )
      ? selectedPoolId
      : "";

  return (
    <div className="flex flex-col">
      <header className="border-b px-4 pb-4 pt-4 sm:px-5 md:px-6 md:pb-5 md:pt-6">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-emerald-600 dark:text-emerald-400">
          Partida rápida
        </p>

        <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
          Escolha o desafio
        </h1>

        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Escolha quem pode aparecer no sorteio. A trajetória do jogador continua completa.
        </p>

        <div className="mt-4">
          <GameModeTabs
            activeMode="quick"
          />
        </div>
      </header>

      <div className="flex flex-col gap-5 p-4 sm:p-5">
        <section>
          <div className="grid grid-cols-2 gap-2">
            {primaryOptions.map(
              (option) => (
                <PoolCard
                  key={
                    option.id
                  }
                  option={
                    option
                  }
                  selected={
                    selectedPoolId ===
                    option.id
                  }
                  onSelect={
                    onSelect
                  }
                />
              ),
            )}
          </div>
        </section>

        <section className="border-t pt-4">
          <h2 className="text-sm font-bold">
            Liga específica
          </h2>

          <p className="mt-0.5 text-xs text-muted-foreground">
            Escolha uma das cinco grandes ligas.
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            {leagueOptions.map(
              (option) => {
                const selected =
                  selectedPoolId ===
                  option.id;

                const unavailable =
                  isUnavailable(
                    option,
                  );

                return (
                  <button
                    key={
                      option.id
                    }
                    type="button"
                    disabled={
                      unavailable
                    }
                    aria-pressed={
                      selected
                    }
                    title={
                      unavailable
                        ? `Mínimo de ${MIN_QUICK_POOL_SIZE} jogadores necessário`
                        : option.description
                    }
                    onClick={() =>
                      onSelect(
                        option.id,
                      )
                    }
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-45 ${
                      selected
                        ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                        : "bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`}
                  >
                    {
                      option.label
                    }
                    {" · "}
                    {
                      option.count
                    }
                  </button>
                );
              },
            )}
          </div>
        </section>

        <section className="border-t pt-4">
          <label
            htmlFor="quick-nationality"
            className="text-sm font-bold"
          >
            Nacionalidade
          </label>

          <p className="mt-0.5 text-xs text-muted-foreground">
            Filtre pelo país do jogador.
          </p>

          <select
            id="quick-nationality"
            value={
              selectedNationality
            }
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

              const option =
                nationalityOptions.find(
                  (
                    candidate,
                  ) =>
                    candidate.id ===
                    value,
                );

              if (
                option !==
                undefined
              ) {
                onSelect(
                  option.id,
                );
              }
            }}
            className="mt-3 min-h-11 w-full rounded-xl border bg-background px-3 text-sm outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="">
              Escolher nacionalidade
            </option>

            {nationalityOptions.map(
              (option) => (
                <option
                  key={
                    option.id
                  }
                  value={
                    option.id
                  }
                >
                  {option.label}
                  {" · "}
                  {option.count}
                  {" jogadores"}
                </option>
              ),
            )}
          </select>
        </section>
      </div>
    </div>
  );
}
