"use client";

import Link from "next/link";
import {
  usePathname,
} from "next/navigation";

type NavItemProps = {
  label: string;
  href: string;
  active: boolean;
  icon:
    "explore"
    | "play"
    | "ranking"
    | "profile";
};

function ExploreIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="size-5"
    >
      <circle
        cx="12"
        cy="12"
        r="8.25"
        stroke="currentColor"
        strokeWidth="1.7"
      />

      <path
        d="m14.7 9.3-1.4 4-4 1.4 1.4-4 4-1.4Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PlayIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="size-5"
    >
      <path
        d="M8.5 6.7v10.6L17 12 8.5 6.7Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function RankingIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="size-5"
    >
      <path
        d="M5 18v-5h3v5H5Zm5.5 0V6h3v12h-3Zm5.5 0V9h3v9h-3Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ProfileIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="size-5"
    >
      <circle
        cx="12"
        cy="8"
        r="3.25"
        stroke="currentColor"
        strokeWidth="1.7"
      />

      <path
        d="M5.8 18.5c.8-3.1 3-4.7 6.2-4.7s5.4 1.6 6.2 4.7"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ItemIcon({
  icon,
}: {
  icon:
    NavItemProps["icon"];
}) {
  if (
    icon ===
    "explore"
  ) {
    return (
      <ExploreIcon />
    );
  }

  if (
    icon ===
    "play"
  ) {
    return (
      <PlayIcon />
    );
  }

  if (
    icon ===
    "ranking"
  ) {
    return (
      <RankingIcon />
    );
  }

  return (
    <ProfileIcon />
  );
}

function NavItem({
  label,
  href,
  active,
  icon,
}: NavItemProps) {
  return (
    <Link
      href={
        href
      }
      aria-current={
        active
          ? "page"
          : undefined
      }
      className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-2 py-1.5 text-[10px] font-medium transition-colors ${
        active
          ? "text-emerald-600 dark:text-emerald-400"
          : "text-muted-foreground hover:text-foreground"
      }`}
    >
      <span
        className={`grid size-8 place-items-center rounded-xl transition-colors ${
          active
            ? "bg-emerald-500/10"
            : ""
        }`}
      >
        <ItemIcon
          icon={
            icon
          }
        />
      </span>

      <span className="truncate">
        {label}
      </span>
    </Link>
  );
}

function isSectionActive(
  pathname: string,
  route: string,
): boolean {
  return (
    pathname ===
      route ||
    pathname.startsWith(
      `${route}/`,
    )
  );
}

function isCleanMapRoute(
  pathname: string,
): boolean {
  return (
    pathname ===
      "/explore" ||
    pathname.startsWith(
      "/explore/",
    ) ||
    pathname ===
      "/play" ||
    pathname.startsWith(
      "/play/",
    )
  );
}

export function MobileBottomNav() {
  const pathname =
    usePathname();

  if (
    isCleanMapRoute(
      pathname,
    )
  ) {
    return null;
  }

  return (
    <nav
      aria-label="Navegação mobile"
      className="fixed inset-x-3 bottom-3 z-50 rounded-2xl border bg-background/95 p-1.5 shadow-2xl backdrop-blur-xl md:hidden"
    >
      <div className="flex items-stretch">
        <NavItem
          label="Explorar"
          href="/explore"
          active={
            isSectionActive(
              pathname,
              "/explore",
            )
          }
          icon="explore"
        />

        <NavItem
          label="Jogar"
          href="/play"
          active={
            isSectionActive(
              pathname,
              "/play",
            )
          }
          icon="play"
        />

        <span
          aria-disabled="true"
          title="Ranking em breve"
          className="flex min-w-0 flex-1 cursor-not-allowed flex-col items-center justify-center gap-1 rounded-xl px-2 py-1.5 text-[10px] font-medium text-muted-foreground/45"
        >
          <span className="grid size-8 place-items-center rounded-xl">
            <RankingIcon />
          </span>

          <span className="truncate">
            Ranking
          </span>
        </span>

        <NavItem
          label="Perfil"
          href="/profile"
          active={
            isSectionActive(
              pathname,
              "/profile",
            )
          }
          icon="profile"
        />
      </div>
    </nav>
  );
}
