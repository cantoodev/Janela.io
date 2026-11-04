"use client";

import {
  GAME_DIFFICULTY_OPTIONS,
  type GameDifficulty,
} from "@/lib/game/difficulty";

type DifficultySelectorProps = {
  value: GameDifficulty;
  onChange: (
    difficulty:
      GameDifficulty,
  ) => void;
  disabled?: boolean;
  compact?: boolean;
};

function formatMultiplier(
  value: number,
): string {
  return `×${value
    .toFixed(2)
    .replace(
      ".00",
      "",
    )
    .replace(
      ".50",
      ".5",
    )}`;
}

export function DifficultySelector({
  value,
  onChange,
  disabled = false,
  compact = false,
}: DifficultySelectorProps) {
  return (
    <section
      className={
        compact
          ? "rounded-2xl border bg-muted/15 p-3"
          : "border-b px-4 py-4 sm:px-5"
      }
    >
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-600 dark:text-emerald-400">
            Dificuldade
          </p>

          {!compact && (
            <p className="mt-1 text-xs text-muted-foreground">
              Pool, pistas e pontuação mudam de acordo com o nível.
            </p>
          )}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2">
        {GAME_DIFFICULTY_OPTIONS.map(
          (
            option,
          ) => {
            const active =
              value ===
              option.id;

            return (
              <button
                key={
                  option.id
                }
                type="button"
                disabled={
                  disabled
                }
                aria-pressed={
                  active
                }
                onClick={() => {
                  onChange(
                    option.id,
                  );
                }}
                className={
                  active
                    ? "rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-2.5 text-left ring-1 ring-emerald-500/10 transition-colors disabled:opacity-60"
                    : "rounded-xl border bg-background px-2.5 py-2.5 text-left transition-colors hover:bg-muted/40 disabled:opacity-60"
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
                      ? "mt-0.5 block text-[11px] font-medium text-emerald-700 dark:text-emerald-400"
                      : "mt-0.5 block text-[11px] text-muted-foreground"
                  }
                >
                  {formatMultiplier(
                    option
                      .scoreMultiplier,
                  )} pts
                </span>
              </button>
            );
          },
        )}
      </div>

      {(() => {
        const option =
          GAME_DIFFICULTY_OPTIONS
            .find(
              (item) =>
                item.id ===
                value,
            );

        if (
          option ===
          undefined
        ) {
          return null;
        }

        return (
          <div className="mt-2.5 rounded-xl bg-muted/30 px-3 py-2.5">
            <p className="text-xs leading-relaxed text-muted-foreground">
              {
                option.description
              }
            </p>

            <p className="mt-1 text-[11px] font-medium leading-relaxed text-foreground/80">
              {
                option.clueDescription
              }
            </p>
          </div>
        );
      })()}
    </section>
  );
}
