import {
  redirect,
} from "next/navigation";
import {
  connection,
} from "next/server";

import {
  ProfileEditor,
} from "@/components/profile/ProfileEditor";
import type {
  ProfileClubOption,
} from "@/components/profile/ProfileEditor";
import {
  AuthenticatedHeader,
} from "@/components/navigation/AuthenticatedHeader";
import playersData from "@/data/players.json";
import {
  getClubCrestPath,
} from "@/lib/clubs/crests";
import {
  GAME_LAUNCH_DATE,
} from "@/lib/game/constants";
import {
  getDailySelection,
} from "@/lib/game/daily";
import {
  playersSchema,
} from "@/lib/game/schema";
import {
  getRankingMonthContext,
  parseMyMonthlyRank,
} from "@/lib/ranking/monthly";
import {
  createClient,
} from "@/lib/supabase/server";

export const instant =
  false;

const DAILY_POOL_SIZE =
  30;

export default async function ProfilePage() {
  await connection();

  const supabase =
    await createClient();

  const {
    data: {
      user,
    },
  } =
    await supabase.auth
      .getUser();

  if (
    user ===
    null
  ) {
    redirect(
      "/login?next=/profile",
    );
  }

  const {
    data:
      profile,
    error:
      profileError,
  } =
    await supabase
      .from(
        "profiles",
      )
      .select(
        "username, display_name, avatar_path, favorite_club_id",
      )
      .eq(
        "id",
        user.id,
      )
      .maybeSingle();

  if (
    profileError !==
      null ||
    profile ===
      null ||
    profile.username ===
      null
  ) {
    redirect(
      "/onboarding",
    );
  }

  const players =
    playersSchema.parse(
      playersData,
    );

  const clubMap =
    new Map<
      string,
      string
    >();

  for (
    const player of
      players
  ) {
    for (
      const stop of
        player.career
    ) {
      if (
        !clubMap.has(
          stop.clubId,
        )
      ) {
        clubMap.set(
          stop.clubId,
          stop.clubName,
        );
      }
    }
  }

  const clubs:
    ProfileClubOption[] =
    Array.from(
      clubMap,
      ([id, name]) => ({
        id,
        name,
        crestPath:
          getClubCrestPath({
            clubId:
              id,
            clubName:
              name,
          }),
      }),
    ).sort(
      (left, right) =>
        left.name.localeCompare(
          right.name,
          "pt-BR",
        ),
    );

  const nickname =
    profile.display_name
      ?.trim() ||
    profile.username;

  const dailyPoolSize =
    Math.min(
      DAILY_POOL_SIZE,
      players.length,
    );

  const dailySelection =
    getDailySelection({
      date:
        new Date(),
      launchDateKey:
        GAME_LAUNCH_DATE,
      totalPlayers:
        dailyPoolSize,
    });

  const {
    data:
      monthlyRankData,
  } =
    await supabase.rpc(
      "get_my_monthly_rank",
    );

  const monthlyRank =
    parseMyMonthlyRank(
      monthlyRankData,
    );

  let avatarUrl:
    string | null =
    null;

  if (
    profile.avatar_path !==
    null
  ) {
    const {
      data:
        publicAvatar,
    } =
      supabase.storage
        .from(
          "avatars",
        )
        .getPublicUrl(
          profile.avatar_path,
        );

    avatarUrl =
      publicAvatar
        .publicUrl;
  }

  const email =
    user.email ??
    "E-mail indisponível";

  const games =
    monthlyRank
      ?.games ??
    0;

  const wins =
    monthlyRank
      ?.wins ??
    0;

  const winRate =
    games > 0
      ? Math.round(
          wins /
            games *
            100,
        )
      : 0;

  const month =
    getRankingMonthContext(
      new Date(),
    );

  return (
    <main className="min-h-dvh bg-muted/20 pb-28 pt-24 text-foreground md:pb-10 md:pt-24">
      <AuthenticatedHeader
        nickname={
          nickname
        }
        challengeNumber={
          dailySelection
            .edition
        }
      />

      <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground">
              Conta
            </p>

            <h2 className="mt-1 text-2xl font-black tracking-[-0.035em]">
              Perfil do jogador
            </h2>
          </div>
        </div>

        <ProfileEditor
          username={
            profile.username
          }
          displayName={
            nickname
          }
          email={
            email
          }
          avatarUrl={
            avatarUrl
          }
          favoriteClubId={
            profile.favorite_club_id
          }
          clubs={
            clubs
          }
        />

        <section className="mt-5 rounded-3xl border bg-background p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-600 dark:text-emerald-400">
                Ranking global mensal
              </p>

              <h3 className="mt-1 text-xl font-black tracking-[-0.03em]">
                {
                  month.label
                }
              </h3>
            </div>

            <p className="text-xs text-muted-foreground">
              Novo ciclo em{" "}
              {
                month.nextResetLabel
              }
            </p>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <article className="rounded-2xl border bg-muted/20 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Posição
              </p>

              <p className="mt-2 text-3xl font-black">
                {monthlyRank
                  ?.position ===
                  null ||
                monthlyRank ===
                  null
                  ? "—"
                  : `#${monthlyRank.position}`}
              </p>
            </article>

            <article className="rounded-2xl border bg-muted/20 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Pontos no mês
              </p>

              <p className="mt-2 text-3xl font-black">
                {(monthlyRank
                  ?.total_score ??
                  0)
                  .toLocaleString(
                    "pt-BR",
                  )}
              </p>
            </article>

            <article className="rounded-2xl border bg-muted/20 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Vitórias
              </p>

              <p className="mt-2 text-3xl font-black">
                {
                  wins
                }
              </p>

              <p className="mt-1 text-xs text-muted-foreground">
                {
                  winRate
                }
                % de aproveitamento
              </p>
            </article>

            <article className="rounded-2xl border bg-muted/20 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Melhor score
              </p>

              <p className="mt-2 text-3xl font-black">
                {monthlyRank
                  ?.best_score ??
                  0}
              </p>
            </article>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-muted/20 px-4 py-3">
            <div>
              <p className="text-sm font-semibold">
                Dailies disputados no mês
              </p>

              <p className="mt-0.5 text-xs text-muted-foreground">
                Só scores validados no servidor entram no ranking global.
              </p>
            </div>

            <strong className="text-xl">
              {
                games
              }
            </strong>
          </div>
        </section>
      </div>
    </main>
  );
}
