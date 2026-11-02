"use client";

import Link from "next/link";
import {
  usePathname,
} from "next/navigation";

function isExploreActive(
  pathname: string,
): boolean {
  return (
    pathname ===
      "/explore" ||
    pathname.startsWith(
      "/explore/",
    )
  );
}

function isPlayActive(
  pathname: string,
): boolean {
  return (
    pathname ===
      "/play" ||
    pathname.startsWith(
      "/play/",
    )
  );
}

function getLinkClassName(
  active: boolean,
): string {
  if (
    active
  ) {
    return "rounded-lg bg-muted px-3 py-2 text-sm font-semibold text-foreground";
  }

  return "rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground";
}

export function AuthenticatedPrimaryNav() {
  const pathname =
    usePathname();

  const exploreActive =
    isExploreActive(
      pathname,
    );

  const playActive =
    isPlayActive(
      pathname,
    );

  return (
    <nav
      aria-label="Navegação principal"
      className="hidden items-center gap-1 md:flex"
    >
      <Link
        href="/explore"
        aria-current={
          exploreActive
            ? "page"
            : undefined
        }
        className={
          getLinkClassName(
            exploreActive,
          )
        }
      >
        Explorar
      </Link>

      <Link
        href="/play"
        aria-current={
          playActive
            ? "page"
            : undefined
        }
        className={
          getLinkClassName(
            playActive,
          )
        }
      >
        Jogar
      </Link>
    </nav>
  );
}
