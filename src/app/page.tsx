import Link from "next/link";
import {
  connection,
} from "next/server";

import {
  HomeAuthButton,
  HomeAuthProvider,
} from "@/components/auth/HomeAuth";
import {
  BrandLogo,
} from "@/components/brand/BrandLogo";
import {
  LandingMapBackground,
} from "@/components/landing/LandingMapBackground";
import {
  APP_NAME,
} from "@/config/app";
import {
  GAME_LAUNCH_DATE,
} from "@/lib/game/constants";
import {
  getDailySelection,
} from "@/lib/game/daily";
import {
  createClient,
} from "@/lib/supabase/server";
import {
  OnlinePlayersCount,
} from "@/components/presence/OnlinePlayersCount";

export const instant =
  false;

const DAILY_POOL_SIZE =
  30;

type HomeAccountState =
  | {
      kind: "visitor";
    }
  | {
      kind: "incomplete";
    }
  | {
      kind: "player";
      nickname: string;
      dailyCompleted: boolean;
    };

const GAME_MODES = [
  {
    label: "Daily",
    description:
      "Um jogador por dia. Seis tentativas e a mesma rota para todo mundo.",
    href: "/play",
    eyebrow: "Todo dia",
    icon: "01",
  },
  {
    label: "Rápido",
    description:
      "Uma nova trajetória sempre que quiser jogar. Direto ao ponto.",
    href: "/play/quick",
    eyebrow: "Sem limite",
    icon: "∞",
  },
  {
    label:
      "Sobrevivência",
    description:
      "Três vidas. Continue acertando e veja até onde sua sequência chega.",
    href:
      "/play/survival",
    eyebrow:
      "3 vidas",
    icon:
      "03",
  },
] as const;

type GameMode =
  (typeof GAME_MODES)[number];

const MINI_STATS = [
  "300 jogadores",
  "6 tentativas",
  "3 modos",
  "Pistas progressivas",
] as const;

function ArrowIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      className="size-4"
    >
      <path
        d="M4 10h11M11 6l4 4-4 4"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function GameModeCardContent({
  mode,
}: {
  mode:
    GameMode;
}) {
  return (
    <>
      <div className="absolute -right-8 -top-8 size-24 rounded-full bg-emerald-500/10 blur-2xl transition-transform duration-300 ease-out group-hover:scale-110 motion-reduce:transform-none motion-reduce:transition-none" />

      <div className="relative flex items-center gap-3 sm:items-start sm:justify-between">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl border bg-background/80 font-mono text-xs font-bold text-muted-foreground shadow-sm transition-[transform,border-color,color,box-shadow] duration-200 ease-out group-hover:-translate-y-0.5 group-hover:border-emerald-500/25 group-hover:text-foreground group-hover:shadow-md motion-reduce:transform-none motion-reduce:transition-none sm:order-2">
          {
            mode.icon
          }
        </span>

        <div className="min-w-0 flex-1 sm:order-1">
          <div className="flex items-center gap-2 sm:block">
            <p className="shrink-0 text-[9px] font-bold uppercase tracking-[0.14em] text-emerald-600 dark:text-emerald-400 sm:text-[10px]">
              {
                mode.eyebrow
              }
            </p>

            <h2 className="truncate text-base font-bold tracking-[-0.03em] sm:mt-1 sm:text-lg">
              {
                mode.label
              }
            </h2>
          </div>

          <p className="mt-1 line-clamp-1 text-[11px] leading-5 text-muted-foreground sm:mt-3 sm:line-clamp-2 sm:text-xs lg:text-sm">
            {
              mode.description
            }
          </p>
        </div>

        <span className="ml-auto shrink-0 text-muted-foreground transition-transform duration-200 ease-out group-hover:translate-x-1 motion-reduce:transform-none motion-reduce:transition-none sm:hidden">
          <ArrowIcon />
        </span>
      </div>

      <div className="relative mt-3 hidden items-center gap-2 text-xs font-semibold sm:flex">
        Jogar

        <span className="transition-transform duration-200 ease-out group-hover:translate-x-1 motion-reduce:transform-none motion-reduce:transition-none">
          <ArrowIcon />
        </span>
      </div>
    </>
  );
}

export default async function Home() {
  await connection();

  const dailySelection =
    getDailySelection({
      date:
        new Date(),
      launchDateKey:
        GAME_LAUNCH_DATE,
      totalPlayers:
        DAILY_POOL_SIZE,
    });

  const supabase =
    await createClient();

  const {
    data: {
      user,
    },
  } =
    await supabase.auth.getUser();

  let accountState:
    HomeAccountState = {
      kind:
        "visitor",
    };

  if (
    user !==
    null
  ) {
    const {
      data:
        profile,
    } =
      await supabase
        .from(
          "profiles",
        )
        .select(
          "username, display_name",
        )
        .eq(
          "id",
          user.id,
        )
        .maybeSingle();

    if (
      profile ===
        null ||
      profile.username ===
        null ||
      profile.username
        .trim()
        .length ===
        0
    ) {
      accountState = {
        kind:
          "incomplete",
      };
    } else {
      const nickname =
        profile.display_name
          ?.trim() ||
        profile.username;

      const {
        data:
          todayRanking,
      } =
        await supabase.rpc(
          "get_my_daily_rank",
          {
            p_period:
              "today",
          },
        );

      accountState = {
        kind:
          "player",
        nickname,
        dailyCompleted:
          Array.isArray(
            todayRanking,
          ) &&
          todayRanking.length >
            0,
      };
    }
  }

  const isVisitor =
    accountState.kind ===
    "visitor";

  const primaryHref =
    accountState.kind ===
      "player" &&
    accountState.dailyCompleted
      ? "/play/quick"
      : "/play";

  const primaryLabel =
    accountState.kind ===
      "player" &&
    accountState.dailyCompleted
      ? "Jogar partida rápida"
      : "Jogar desafio de hoje";

  const secondaryHref =
    accountState.kind ===
      "player" &&
    accountState.dailyCompleted
      ? "/ranking"
      : "/play/quick";

  const secondaryLabel =
    accountState.kind ===
      "player" &&
    accountState.dailyCompleted
      ? "Ver ranking"
      : "Partida rápida";

  return (
    <HomeAuthProvider
      initialMode={
        null
      }
      initialNextPath={
        null
      }
    >
      <main className="dark relative h-svh overflow-hidden bg-background text-foreground">
        <LandingMapBackground />

        <div className="relative z-10 mx-auto flex h-svh w-full max-w-[1440px] flex-col px-4 sm:px-6 lg:px-10">
          <header className="relative flex h-16 shrink-0 items-center justify-between animate-in fade-in slide-in-from-top-1 duration-300 motion-reduce:animate-none sm:h-[72px]">
            <Link
              href="/"
              className="flex items-center gap-3 rounded-xl transition-transform duration-200 ease-out hover:scale-[1.015] active:scale-[0.99] motion-reduce:transform-none motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <BrandLogo
                className="h-9 w-32 sm:h-10 sm:w-36"
                priority
              />
            </Link>

            <div className="pointer-events-none absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 lg:block">
              <OnlinePlayersCount />
            </div>

            <nav
              aria-label="Navegação principal"
              className="flex min-w-0 items-center gap-2"
            >
              {accountState.kind ===
              "visitor" ? (
                <>
                  <div className="hidden text-right md:block">
                    <p className="text-xs font-bold">
                      Olá, visitante 👋
                    </p>

                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      Cadastre-se e salve seu progresso.
                    </p>
                  </div>

                  <span className="max-w-24 truncate text-xs font-semibold text-muted-foreground md:hidden">
                    Olá, visitante
                  </span>

                  <HomeAuthButton
                    mode="login"
                    className="hidden rounded-xl px-3 py-2 text-sm font-semibold text-muted-foreground transition-[transform,background-color,color] duration-150 ease-out hover:-translate-y-px hover:bg-muted/60 hover:text-foreground active:translate-y-0 active:scale-[0.98] motion-reduce:transform-none motion-reduce:transition-none sm:inline-flex"
                  >
                    Entrar
                  </HomeAuthButton>

                  <HomeAuthButton
                    mode="register"
                    className="inline-flex min-h-10 items-center rounded-xl bg-foreground px-3.5 text-xs font-bold text-background shadow-lg shadow-foreground/5 transition-[transform,box-shadow] duration-150 ease-out hover:-translate-y-0.5 hover:shadow-xl active:translate-y-0 active:scale-[0.98] motion-reduce:transform-none motion-reduce:transition-none sm:px-4 sm:text-sm"
                  >
                    Criar conta
                  </HomeAuthButton>
                </>
              ) : accountState.kind ===
                "incomplete" ? (
                <>
                  <div className="hidden text-right sm:block">
                    <p className="text-xs font-bold">
                      Olá! 👋
                    </p>

                    <p className="mt-0.5 text-[11px] text-amber-600 dark:text-amber-400">
                      Falta escolher seu nome de jogador.
                    </p>
                  </div>

                  <Link
                    href="/onboarding"
                    className="group inline-flex min-h-10 items-center gap-2 rounded-xl bg-foreground px-3.5 text-xs font-bold text-background shadow-lg shadow-foreground/5 transition-[transform,box-shadow] duration-150 ease-out hover:-translate-y-0.5 hover:shadow-xl active:translate-y-0 active:scale-[0.98] motion-reduce:transform-none motion-reduce:transition-none sm:px-4 sm:text-sm"
                  >
                    Completar perfil
                    <ArrowIcon />
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    href="/profile"
                    className="min-w-0 rounded-xl px-2 py-1.5 text-right transition-[transform,background-color] duration-150 ease-out hover:-translate-y-px hover:bg-muted/60 active:translate-y-0 motion-reduce:transform-none motion-reduce:transition-none"
                  >
                    <p className="max-w-28 truncate text-xs font-bold sm:max-w-40">
                      Olá,{" "}
                      {
                        accountState.nickname
                      }{" "}
                      👋
                    </p>

                    <p
                      className={`mt-0.5 hidden items-center justify-end gap-1.5 text-[11px] font-medium sm:flex ${
                        accountState.dailyCompleted
                          ? "text-muted-foreground"
                          : "text-emerald-600 dark:text-emerald-400"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`size-1.5 rounded-full ${
                          accountState.dailyCompleted
                            ? "bg-muted-foreground/50"
                            : "bg-emerald-500"
                        }`}
                      />

                      {accountState.dailyCompleted
                        ? `Daily #${dailySelection.edition} concluído`
                        : `Daily #${dailySelection.edition} disponível`}
                    </p>
                  </Link>

                  <Link
                    href={
                      accountState.dailyCompleted
                        ? "/play/quick"
                        : "/play"
                    }
                    className="group inline-flex min-h-10 items-center gap-2 rounded-xl bg-foreground px-3.5 text-xs font-bold text-background shadow-lg shadow-foreground/5 transition-[transform,box-shadow] duration-150 ease-out hover:-translate-y-0.5 hover:shadow-xl active:translate-y-0 active:scale-[0.98] motion-reduce:transform-none motion-reduce:transition-none sm:px-4 sm:text-sm"
                  >
                    {accountState.dailyCompleted
                      ? "Jogar rápido"
                      : "Jogar"}

                    {!accountState.dailyCompleted && (
                      <span
                        aria-hidden="true"
                        className="size-1.5 rounded-full bg-emerald-400 sm:hidden"
                      />
                    )}

                    <span className="hidden sm:inline">
                      <ArrowIcon />
                    </span>
                  </Link>
                </>
              )}
            </nav>
          </header>

          <section className="flex min-h-0 flex-1 flex-col justify-center py-2 sm:py-4">
            <div className="mx-auto flex w-full max-w-5xl flex-col items-center text-center">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-background/65 px-3 py-1.5 text-[11px] font-semibold text-emerald-700 shadow-sm backdrop-blur-md animate-in fade-in slide-in-from-bottom-1 duration-300 motion-reduce:animate-none dark:text-emerald-300 sm:mb-4 sm:text-xs">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-60 motion-reduce:animate-none" />
                  <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
                </span>

                Futebol, memória e geografia
              </div>

              <h1 className="max-w-4xl text-balance text-[clamp(2.35rem,6.2vw,5.6rem)] font-black leading-[0.91] tracking-[-0.06em] animate-in fade-in slide-in-from-bottom-2 duration-500 motion-reduce:animate-none">
                Reconheça o craque

                <span className="block text-muted-foreground">
                  só pelo caminho.
                </span>
              </h1>

              <p className="mt-3 max-w-2xl text-pretty text-sm leading-6 text-muted-foreground animate-in fade-in slide-in-from-bottom-2 duration-500 delay-75 motion-reduce:animate-none sm:mt-4 sm:text-base sm:leading-7 lg:text-lg">
                Você recebe a trajetória entre clubes no mapa.
                Descubra quem é o jogador antes que as pistas entreguem tudo.
              </p>

              <div className="mt-4 flex w-full max-w-[560px] gap-2 animate-in fade-in slide-in-from-bottom-2 duration-500 delay-100 motion-reduce:animate-none sm:mt-5 sm:w-auto">
                {isVisitor ? (
                  <HomeAuthButton
                    mode="login"
                    nextPath={
                      primaryHref
                    }
                    className="group inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 text-xs font-bold text-white shadow-[0_14px_40px_-14px_rgba(16,185,129,0.7)] transition-[transform,background-color,box-shadow] duration-150 ease-out hover:-translate-y-0.5 hover:bg-emerald-600 hover:shadow-[0_18px_44px_-14px_rgba(16,185,129,0.78)] active:translate-y-0 active:scale-[0.98] motion-reduce:transform-none motion-reduce:transition-none sm:flex-none sm:px-6 sm:text-sm"
                  >
                    {
                      primaryLabel
                    }

                    <span className="hidden transition-transform duration-150 ease-out group-hover:translate-x-0.5 motion-reduce:transform-none motion-reduce:transition-none sm:inline">
                      <ArrowIcon />
                    </span>
                  </HomeAuthButton>
                ) : (
                  <Link
                    href={
                      primaryHref
                    }
                    className="group inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 text-xs font-bold text-white shadow-[0_14px_40px_-14px_rgba(16,185,129,0.7)] transition-[transform,background-color,box-shadow] duration-150 ease-out hover:-translate-y-0.5 hover:bg-emerald-600 hover:shadow-[0_18px_44px_-14px_rgba(16,185,129,0.78)] active:translate-y-0 active:scale-[0.98] motion-reduce:transform-none motion-reduce:transition-none sm:flex-none sm:px-6 sm:text-sm"
                  >
                    {
                      primaryLabel
                    }

                    <span className="hidden transition-transform duration-150 ease-out group-hover:translate-x-0.5 motion-reduce:transform-none motion-reduce:transition-none sm:inline">
                      <ArrowIcon />
                    </span>
                  </Link>
                )}

                {isVisitor ? (
                  <HomeAuthButton
                    mode="login"
                    nextPath={
                      secondaryHref
                    }
                    className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl border bg-background/65 px-4 text-xs font-semibold shadow-sm backdrop-blur-md transition-[transform,background-color,border-color,box-shadow] duration-150 ease-out hover:-translate-y-px hover:border-emerald-500/20 hover:bg-muted/75 hover:shadow-md active:translate-y-0 active:scale-[0.98] motion-reduce:transform-none motion-reduce:transition-none sm:flex-none sm:px-6 sm:text-sm"
                  >
                    {
                      secondaryLabel
                    }
                  </HomeAuthButton>
                ) : (
                  <Link
                    href={
                      secondaryHref
                    }
                    className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl border bg-background/65 px-4 text-xs font-semibold shadow-sm backdrop-blur-md transition-[transform,background-color,border-color,box-shadow] duration-150 ease-out hover:-translate-y-px hover:border-emerald-500/20 hover:bg-muted/75 hover:shadow-md active:translate-y-0 active:scale-[0.98] motion-reduce:transform-none motion-reduce:transition-none sm:flex-none sm:px-6 sm:text-sm"
                  >
                    {
                      secondaryLabel
                    }
                  </Link>
                )}
              </div>

              <div className="mt-3 flex max-w-2xl flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[10px] font-medium text-muted-foreground animate-in fade-in duration-500 delay-150 motion-reduce:animate-none sm:mt-4 sm:gap-x-5 sm:text-xs lg:text-sm">
                {MINI_STATS.map(
                  (
                    stat,
                    index,
                  ) => (
                    <span
                      key={
                        stat
                      }
                      className="flex items-center gap-3 sm:gap-5"
                    >
                      {index >
                        0 && (
                        <span
                          aria-hidden="true"
                          className="hidden size-1 rounded-full bg-border sm:inline-block"
                        />
                      )}

                      {
                        stat
                      }
                    </span>
                  ),
                )}
              </div>
            </div>

            <div className="mx-auto mt-5 grid w-full max-w-5xl gap-2 animate-in fade-in slide-in-from-bottom-2 duration-500 delay-150 motion-reduce:animate-none sm:mt-6 sm:grid-cols-3 sm:gap-3">
              {GAME_MODES.map(
                (
                  mode,
                ) =>
                  isVisitor ? (
                    <HomeAuthButton
                      key={
                        mode.label
                      }
                      mode="login"
                      nextPath={
                        mode.href
                      }
                      className="group relative w-full overflow-hidden rounded-2xl border bg-background/58 px-4 py-3 text-left shadow-sm backdrop-blur-xl transition-[transform,background-color,border-color,box-shadow] duration-200 ease-out hover:-translate-y-1 hover:border-emerald-500/25 hover:bg-background/78 hover:shadow-lg active:translate-y-0 active:scale-[0.99] motion-reduce:transform-none motion-reduce:transition-none sm:p-4"
                    >
                      <GameModeCardContent
                        mode={
                          mode
                        }
                      />
                    </HomeAuthButton>
                  ) : (
                    <Link
                      key={
                        mode.label
                      }
                      href={
                        mode.href
                      }
                      className="group relative overflow-hidden rounded-2xl border bg-background/58 px-4 py-3 text-left shadow-sm backdrop-blur-xl transition-[transform,background-color,border-color,box-shadow] duration-200 ease-out hover:-translate-y-1 hover:border-emerald-500/25 hover:bg-background/78 hover:shadow-lg active:translate-y-0 active:scale-[0.99] motion-reduce:transform-none motion-reduce:transition-none sm:p-4"
                    >
                      <GameModeCardContent
                        mode={
                          mode
                        }
                      />
                    </Link>
                  ),
              )}
            </div>
          </section>

          <footer className="relative flex h-10 shrink-0 items-center justify-center border-t border-border/50 text-center text-[10px] text-muted-foreground animate-in fade-in duration-500 motion-reduce:animate-none sm:h-12 sm:justify-between sm:text-xs">
            <p>
              {APP_NAME} — descubra jogadores pela trajetória.
            </p>

            <span className="hidden sm:inline">
              300 jogadores · Daily · Rápido · Sobrevivência
            </span>
          </footer>
        </div>
      </main>
    </HomeAuthProvider>
  );
}