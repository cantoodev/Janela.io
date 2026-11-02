import {
  Suspense,
} from "react";

import {
  redirect,
} from "next/navigation";
import {
  connection,
} from "next/server";

import {
  Board,
} from "@/components/game/Board";
import {
  DailyChallengeAvailableDialog,
} from "@/components/game/DailyChallengeAvailableDialog";
import {
  GamePanelShell,
} from "@/components/game/GamePanelShell";
import {
  AuthenticatedHeader,
} from "@/components/navigation/AuthenticatedHeader";
import playersData from "@/data/players.json";
import {
  getDailyChallengeView,
} from "@/lib/game/daily-server";
import {
  playersSchema,
} from "@/lib/game/schema";
import {
  createClient,
} from "@/lib/supabase/server";

export const instant =
  false;

const players =
  playersSchema.parse(
    playersData,
  );

function GameFallback() {
  return (
    <div className="flex min-h-40 items-center justify-center p-6">
      <p className="text-sm text-muted-foreground">
        Preparando desafio diário...
      </p>
    </div>
  );
}

export default async function PlayPage() {
  await connection();

  const supabase =
    await createClient();

  const {
    data:
      claimsData,
    error:
      claimsError,
  } =
    await supabase.auth
      .getClaims();

  const userId =
    claimsData
      ?.claims
      ?.sub;

  if (
    claimsError !==
      null ||
    typeof userId !==
      "string"
  ) {
    redirect(
      "/login",
    );
  }

  const [
    profileResult,
    todayRankingResult,
  ] =
    await Promise.all([
      supabase
        .from(
          "profiles",
        )
        .select(
          "username, display_name, avatar_path",
        )
        .eq(
          "id",
          userId,
        )
        .maybeSingle(),
      supabase.rpc(
        "get_my_daily_rank",
        {
          p_period:
            "today",
        },
      ),
    ]);

  const {
    data:
      profile,
    error:
      profileError,
  } =
    profileResult;

  if (
    profileError !==
    null
  ) {
    redirect(
      "/login?error=N%C3%A3o%20foi%20poss%C3%ADvel%20carregar%20seu%20perfil",
    );
  }

  if (
    profile
      ?.username ===
      null ||
    profile
      ?.username ===
      undefined
  ) {
    redirect(
      "/onboarding",
    );
  }

  const initialGame =
    await getDailyChallengeView();

  const nickname =
    profile.display_name ??
    profile.username;

  let avatarUrl:
    string | null =
    null;

  if (
    profile.avatar_path !==
      null &&
    profile.avatar_path !==
      undefined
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

  const {
    data:
      todayRanking,
    error:
      todayRankingError,
  } =
    todayRankingResult;

  const dailyCompleted =
    todayRankingError ===
      null &&
    Array.isArray(
      todayRanking,
    ) &&
    todayRanking.length >
      0;

  const showDailyAvailableDialog =
    todayRankingError ===
      null &&
    !dailyCompleted;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden">
      <AuthenticatedHeader
        nickname={
          nickname
        }
        challengeNumber={
          initialGame.edition
        }
        avatarUrl={
          avatarUrl
        }
      />

      <main
        id="main-content"
        tabIndex={
          -1
        }
        className="pointer-events-none fixed inset-0 flex px-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] pt-32 sm:px-3 sm:pb-3 md:px-4 md:pb-4 md:pt-24"
      >
        <div className="mx-auto flex h-full w-full max-w-[1600px] items-end md:items-start">
          <GamePanelShell>
            <Suspense
              fallback={
                <GameFallback />
              }
            >
              <Board
                players={
                  players
                }
                initialGame={
                  initialGame
                }
              />
            </Suspense>
          </GamePanelShell>
        </div>
      </main>

      <DailyChallengeAvailableDialog
        initialOpen={
          showDailyAvailableDialog
        }
        challengeNumber={
          initialGame.edition
        }
      />
    </div>
  );
}
