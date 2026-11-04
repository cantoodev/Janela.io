"use client";

import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
} from "react";
import {
  usePathname,
} from "next/navigation";
import {
  useTheme,
} from "next-themes";

import {
  logout,
} from "@/app/auth/actions";
import {
  BrandLogo,
} from "@/components/brand/BrandLogo";
import {
  GameChat,
} from "@/components/chat/GameChat";
import {
  AuthenticatedPrimaryNav,
} from "@/components/navigation/AuthenticatedPrimaryNav";
import {
  NotificationBell,
} from "@/components/notifications/NotificationBell";
import {
  APP_NAME,
} from "@/config/app";

type AuthenticatedHeaderClientProps = {
  nickname: string;
  challengeNumber: number;
  avatarUrl: string | null;
};

type IconProps = {
  className?: string;
};

function CompassIcon({
  className,
}: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={
        className
      }
    >
      <circle
        cx="12"
        cy="12"
        r="8.25"
        stroke="currentColor"
        strokeWidth="1.7"
      />

      <path
        d="m14.8 9.2-1.5 4-4 1.5 1.5-4 4-1.5Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function GamepadIcon({
  className,
}: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={
        className
      }
    >
      <path
        d="M7.6 8.7h8.8a4.6 4.6 0 0 1 4.5 5.5l-.5 2.2a2.5 2.5 0 0 1-4.1 1.4l-2-1.7a3.6 3.6 0 0 0-4.6 0l-2 1.7a2.5 2.5 0 0 1-4.1-1.4l-.5-2.2a4.6 4.6 0 0 1 4.5-5.5Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />

      <path
        d="M8.4 11.7v3.2M6.8 13.3H10M15.9 12.1h.01M18.2 14.5h.01"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

function MoonIcon({
  className,
}: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={
        className
      }
    >
      <path
        d="M19.2 15.2A7.5 7.5 0 0 1 8.8 4.8 7.5 7.5 0 1 0 19.2 15.2Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SunIcon({
  className,
}: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={
        className
      }
    >
      <circle
        cx="12"
        cy="12"
        r="3.5"
        stroke="currentColor"
        strokeWidth="1.7"
      />

      <path
        d="M12 2.8v2M12 19.2v2M21.2 12h-2M4.8 12h-2M18.5 5.5l-1.4 1.4M6.9 17.1l-1.4 1.4M18.5 18.5l-1.4-1.4M6.9 6.9 5.5 5.5"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

function TrophyIcon({
  className,
}: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={
        className
      }
    >
      <path
        d="M8 4h8v4.5a4 4 0 0 1-8 0V4Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />

      <path
        d="M8 6H5.5v1.5A3.5 3.5 0 0 0 9 11M16 6h2.5v1.5A3.5 3.5 0 0 1 15 11M12 12.5V17M8.5 20h7M9.5 17h5"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ChevronDownIcon({
  className,
}: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={
        className
      }
    >
      <path
        d="m8 10 4 4 4-4"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ThemeIcons() {
  return (
    <>
      <MoonIcon className="size-4 dark:hidden" />
      <SunIcon className="hidden size-4 dark:block" />
    </>
  );
}

type AccountAvatarProps = {
  nickname: string;
  accountInitial: string;
  avatarUrl: string | null;
  size:
    | "small"
    | "medium";
};

function AccountAvatar({
  nickname,
  accountInitial,
  avatarUrl,
  size,
}: AccountAvatarProps) {
  const sizeClass =
    size ===
      "small"
      ? "size-8"
      : "size-9";

  if (
    avatarUrl !==
    null
  ) {
    return (
      <span
        role="img"
        aria-label={`Foto de perfil de ${nickname}`}
        className={`${sizeClass} shrink-0 rounded-full border bg-muted bg-cover bg-center bg-no-repeat shadow-sm`}
        style={{
          backgroundImage:
            `url("${avatarUrl}")`,
        }}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${sizeClass} grid shrink-0 place-items-center rounded-full bg-foreground text-xs font-bold text-background`}
    >
      {
        accountInitial
      }
    </span>
  );
}

function MobileContextLink({
  pathname,
}: {
  pathname: string;
}) {
  const isExplore =
    pathname ===
      "/explore" ||
    pathname.startsWith(
      "/explore/",
    );

  const isPlay =
    pathname ===
      "/play" ||
    pathname.startsWith(
      "/play/",
    );

  if (
    isExplore
  ) {
    return (
      <Link
        href="/play"
        aria-label="Ir para Jogar"
        title="Jogar"
        className="grid size-8 shrink-0 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <GamepadIcon className="size-4" />
      </Link>
    );
  }

  if (
    isPlay
  ) {
    return (
      <Link
        href="/explore"
        aria-label="Ir para Explorar"
        title="Explorar"
        className="grid size-8 shrink-0 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <CompassIcon className="size-4" />
      </Link>
    );
  }

  return null;
}

type AccountMenuProps = {
  nickname: string;
  accountInitial: string;
  avatarUrl: string | null;
  compact?: boolean;
};

function AccountMenu({
  nickname,
  accountInitial,
  avatarUrl,
  compact = false,
}: AccountMenuProps) {
  const [
    open,
    setOpen,
  ] =
    useState(
      false,
    );

  const containerRef =
    useRef<HTMLDivElement | null>(
      null,
    );

  useEffect(
    () => {
      if (
        !open
      ) {
        return;
      }

      function handlePointerDown(
        event: PointerEvent,
      ): void {
        const target =
          event.target;

        if (
          !(target instanceof Node)
        ) {
          return;
        }

        if (
          containerRef.current
            ?.contains(
              target,
            )
        ) {
          return;
        }

        setOpen(
          false,
        );
      }

      function handleKeyDown(
        event: KeyboardEvent,
      ): void {
        if (
          event.key ===
          "Escape"
        ) {
          setOpen(
            false,
          );
        }
      }

      document.addEventListener(
        "pointerdown",
        handlePointerDown,
      );
      document.addEventListener(
        "keydown",
        handleKeyDown,
      );

      return () => {
        document.removeEventListener(
          "pointerdown",
          handlePointerDown,
        );
        document.removeEventListener(
          "keydown",
          handleKeyDown,
        );
      };
    },
    [
      open,
    ],
  );

  return (
    <div
      ref={
        containerRef
      }
      className="relative"
    >
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={
          open
        }
        aria-label="Abrir menu da conta"
        onClick={() =>
          setOpen(
            (value) =>
              !value,
          )
        }
        className={
          compact
            ? "grid size-8 place-items-center rounded-full transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            : "flex items-center gap-2 rounded-full px-1.5 py-1 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        }
      >
        <AccountAvatar
          nickname={
            nickname
          }
          accountInitial={
            accountInitial
          }
          avatarUrl={
            avatarUrl
          }
          size="small"
        />

        {!compact && (
          <>
            <span className="max-w-28 truncate text-sm font-medium">
              {
                nickname
              }
            </span>

            <ChevronDownIcon
              className={`mr-1 size-4 text-muted-foreground transition-transform ${
                open
                  ? "rotate-180"
                  : ""
              }`}
            />
          </>
        )}
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Menu da conta"
          className="absolute right-0 top-[calc(100%+0.5rem)] z-60 w-56 overflow-hidden rounded-2xl border bg-background/98 p-1.5 shadow-2xl backdrop-blur-xl"
        >
          <div className="flex items-center gap-3 border-b px-3 py-2.5">
            <AccountAvatar
              nickname={
                nickname
              }
              accountInitial={
                accountInitial
              }
              avatarUrl={
                avatarUrl
              }
              size="medium"
            />

            <div className="min-w-0">
              <p className="truncate text-sm font-bold">
                {
                  nickname
                }
              </p>

              <p className="mt-0.5 text-xs text-muted-foreground">
                Sua conta Janela.io
              </p>
            </div>
          </div>

          <div className="py-1">
            <Link
              href="/profile"
              role="menuitem"
              onClick={() =>
                setOpen(
                  false,
                )
              }
              className="flex w-full items-center rounded-xl px-3 py-2.5 text-sm font-medium transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Perfil
            </Link>

            <Link
              href="/ranking"
              role="menuitem"
              onClick={() =>
                setOpen(
                  false,
                )
              }
              className="flex w-full items-center rounded-xl px-3 py-2.5 text-sm font-medium transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Ranking global
            </Link>

            <Link
              href="/explore"
              role="menuitem"
              onClick={() =>
                setOpen(
                  false,
                )
              }
              className="flex w-full items-center rounded-xl px-3 py-2.5 text-sm font-medium transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Explorar
            </Link>
          </div>

          <div className="border-t pt-1">
            <form
              action={
                logout
              }
            >
              <button
                type="submit"
                role="menuitem"
                className="flex w-full items-center rounded-xl px-3 py-2.5 text-left text-sm font-medium text-destructive transition-colors hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Sair
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export function AuthenticatedHeaderClient({
  nickname,
  challengeNumber,
  avatarUrl,
}: AuthenticatedHeaderClientProps) {
  const pathname =
    usePathname();

  const {
    resolvedTheme,
    setTheme,
  } =
    useTheme();

  const accountInitial =
    nickname
      .trim()
      .charAt(0)
      .toUpperCase() ||
    "?";

  const rankingActive =
    pathname ===
      "/ranking" ||
    pathname.startsWith(
      "/ranking/",
    );

  const gameChatVisible =
    pathname ===
      "/play" ||
    pathname.startsWith(
      "/play/",
    );

  function toggleTheme():
    void {
    setTheme(
      resolvedTheme ===
        "dark"
        ? "light"
        : "dark",
    );
  }

  return (
    <>
      <header className="pointer-events-none fixed inset-x-0 top-0 z-50 hidden p-4 md:block">
        <div className="pointer-events-auto mx-auto flex h-14 w-full max-w-[1600px] items-center justify-between rounded-2xl border bg-background/92 px-3 shadow-lg backdrop-blur-xl">
          <div className="flex items-center gap-2">
            <Link
              href="/play"
              aria-label={
                APP_NAME
              }
              title={
                APP_NAME
              }
              className="rounded-xl px-2 py-1.5 transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <BrandLogo
                className="h-7 w-24"
                priority
              />
            </Link>

            <AuthenticatedPrimaryNav />
          </div>

          <div className="flex items-center gap-1">
            <span className="rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-600 dark:text-red-400">
              Desafio #
              {
                challengeNumber
              }
            </span>

            <Link
              href="/ranking"
              aria-current={
                rankingActive
                  ? "page"
                  : undefined
              }
              className={
                rankingActive
                  ? "rounded-lg bg-muted px-3 py-2 text-sm font-semibold text-foreground"
                  : "rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
              }
            >
              Ranking global
            </Link>

            <NotificationBell />

            <button
              type="button"
              onClick={
                toggleTheme
              }
              aria-label="Alternar tema"
              title="Alternar tema"
              className="grid size-9 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ThemeIcons />
            </button>

            <AccountMenu
              nickname={
                nickname
              }
              accountInitial={
                accountInitial
              }
              avatarUrl={
                avatarUrl
              }
            />
          </div>
        </div>
      </header>

      <header className="pointer-events-none fixed inset-x-0 top-0 z-50 p-2.5 md:hidden">
        <div className="pointer-events-auto mx-auto flex h-12 w-full items-center gap-0.5 rounded-2xl border bg-background/95 px-1.5 shadow-lg backdrop-blur-xl min-[360px]:gap-1 min-[360px]:px-2">
          <Link
            href="/play"
            aria-label={
              APP_NAME
            }
            title={
              APP_NAME
            }
            className="flex min-w-0 flex-1 items-center rounded-xl px-1.5 py-1 transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <BrandLogo
              className="h-6 w-[4.5rem] shrink-0 min-[360px]:w-20"
              priority
            />
          </Link>

          <MobileContextLink
            pathname={
              pathname
            }
          />

          <span className="shrink-0 rounded-full border border-red-500/30 bg-red-500/10 px-1.5 py-1 text-[10px] font-bold text-red-600 dark:text-red-400 min-[360px]:px-2 min-[360px]:text-[11px]">
            #
            {
              challengeNumber
            }
          </span>

          <Link
            href="/ranking"
            aria-label="Abrir ranking global"
            title="Ranking global"
            aria-current={
              rankingActive
                ? "page"
                : undefined
            }
            className={
              rankingActive
                ? "grid size-8 shrink-0 place-items-center rounded-xl bg-muted text-foreground"
                : "grid size-8 shrink-0 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            }
          >
            <TrophyIcon className="size-4" />
          </Link>

          <NotificationBell compact />

          <button
            type="button"
            onClick={
              toggleTheme
            }
            aria-label="Alternar tema"
            title="Alternar tema"
            className="grid size-8 shrink-0 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ThemeIcons />
          </button>

          <AccountMenu
            nickname={
              nickname
            }
            accountInitial={
              accountInitial
            }
            avatarUrl={
              avatarUrl
            }
            compact
          />
        </div>
      </header>

      <GameChat
        key={
          pathname
        }
        visible={
          gameChatVisible
        }
      />
    </>
  );
}
