"use client";

import {
  useEffect,
  useState,
  useTransition,
} from "react";
import {
  usePathname,
  useRouter,
} from "next/navigation";

import {
  GAME_MODE_LABELS,
  GAME_MODE_ROUTES,
  type GameMode,
} from "@/lib/game/modes";

type GameModeTabsProps = {
  activeMode: GameMode;
};

const MODES: GameMode[] = [
  "daily",
  "quick",
  "survival",
];

export function GameModeTabs({
  activeMode,
}: GameModeTabsProps) {
  const router =
    useRouter();

  const pathname =
    usePathname();

  const [
    isPending,
    startTransition,
  ] =
    useTransition();

  const [
    pendingMode,
    setPendingMode,
  ] =
    useState<GameMode | null>(
      null,
    );

  useEffect(() => {
    for (const mode of MODES) {
      const route =
        GAME_MODE_ROUTES[
          mode
        ];

      if (
        route !== pathname
      ) {
        router.prefetch(
          route,
        );
      }
    }
  }, [
    pathname,
    router,
  ]);

  function preloadMode(
    mode: GameMode,
  ): void {
    const route =
      GAME_MODE_ROUTES[
        mode
      ];

    if (
      route === pathname
    ) {
      return;
    }

    router.prefetch(
      route,
    );
  }

  function handleModeChange(
    mode: GameMode,
  ): void {
    if (
      mode === activeMode ||
      isPending
    ) {
      return;
    }

    setPendingMode(
      mode,
    );

    startTransition(
      () => {
        router.push(
          GAME_MODE_ROUTES[
            mode
          ],
        );
      },
    );
  }

  return (
    <nav
      aria-label="Modos de jogo"
      className="relative grid grid-cols-3 rounded-xl bg-muted p-1"
    >
      {MODES.map(
        (mode) => {
          const isActive =
            mode ===
            activeMode;

          const isLoading =
            isPending &&
            pendingMode ===
              mode;

          return (
            <button
              key={
                mode
              }
              type="button"
              aria-current={
                isActive
                  ? "page"
                  : undefined
              }
              aria-pressed={
                isActive
              }
              disabled={
                isPending &&
                !isLoading
              }
              onMouseEnter={() =>
                preloadMode(
                  mode,
                )
              }
              onFocus={() =>
                preloadMode(
                  mode,
                )
              }
              onClick={() =>
                handleModeChange(
                  mode,
                )
              }
              className={`relative flex min-h-11 items-center justify-center rounded-lg px-2 text-center text-sm transition-all ${
                isActive
                  ? "bg-background font-semibold text-foreground shadow-sm"
                  : "font-medium text-muted-foreground hover:bg-background/50 hover:text-foreground"
              } ${
                isLoading
                  ? "text-foreground"
                  : ""
              }`}
            >
              <span
                className={
                  isLoading
                    ? "opacity-70"
                    : undefined
                }
              >
                {
                  GAME_MODE_LABELS[
                    mode
                  ]
                }
              </span>

              {isLoading && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-1 size-1.5 animate-pulse rounded-full bg-emerald-500"
                />
              )}
            </button>
          );
        },
      )}
    </nav>
  );
}