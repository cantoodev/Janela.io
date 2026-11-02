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
    return "rounded-lg bg-muted px-3 py-2 text-sm font-semibold text-foreground shadow-xs transition-[transform,background-color,color,box-shadow] duration-150 ease-out motion-reduce:transform-none motion-reduce:transition-none";
  }

  return "rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-[transform,background-color,color] duration-150 ease-out hover:-translate-y-px hover:bg-muted/60 hover:text-foreground active:translate-y-0 active:scale-[0.98] motion-reduce:transform-none motion-reduce:transition-none";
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
      className="hidden items-center gap-1 animate-in fade-in duration-200 motion-reduce:animate-none md:flex"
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
