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
      className="relative grid grid-cols-3 rounded-xl bg-muted p-1 transition-colors duration-200 motion-reduce:transition-none"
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
              className={`relative flex min-h-11 items-center justify-center rounded-lg px-2 text-center text-sm transition-[transform,background-color,color,box-shadow,opacity] duration-200 ease-out motion-reduce:transform-none motion-reduce:transition-none ${
                isActive
                  ? "scale-[1.015] bg-background font-semibold text-foreground shadow-sm"
                  : "font-medium text-muted-foreground hover:-translate-y-px hover:bg-background/55 hover:text-foreground active:translate-y-0 active:scale-[0.98]"
              } ${
                isLoading
                  ? "text-foreground"
                  : ""
              }`}
            >
              <span
                className={`transition-opacity duration-150 motion-reduce:transition-none ${
                  isLoading
                    ? "opacity-70"
                    : "opacity-100"
                }`}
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
                  className="absolute bottom-1 size-1.5 animate-pulse rounded-full bg-emerald-500 motion-reduce:animate-none"
                />
              )}
            </button>
          );
        },
      )}
    </nav>
  );
}
