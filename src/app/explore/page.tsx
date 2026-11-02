import {
  redirect,
} from "next/navigation";
import {
  connection,
} from "next/server";

import {
  ExploreMapClient,
} from "@/components/explore/ExploreMapClient";
import {
  AuthenticatedHeader,
} from "@/components/navigation/AuthenticatedHeader";
import playersData from "@/data/players.json";
import {
  GAME_LAUNCH_DATE,
} from "@/lib/game/constants";
import {
  getDailySelection,
} from "@/lib/game/daily";
import {
  buildExploreChallenges,
} from "@/lib/game/explore";
import {
  playersSchema,
} from "@/lib/game/schema";
import {
  createClient,
} from "@/lib/supabase/server";

export const instant =
  false;

const DAILY_POOL_SIZE =
  30;

export default async function ExplorePage() {
  await connection();

  const supabase =
    await createClient();

  const {
    data: {
      user,
    },
  } =
    await supabase.auth.getUser();

  if (
    user === null
  ) {
    redirect(
      "/login",
    );
  }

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
    profile === null ||
    profile.username ===
      null
  ) {
    redirect(
      "/onboarding",
    );
  }

  const nickname =
    profile.display_name
      ?.trim() ||
    profile.username;

  const players =
    playersSchema.parse(
      playersData,
    );

  const dailyPoolSize =
    Math.min(
      DAILY_POOL_SIZE,
      players.length,
    );

  const now =
    new Date();

  const dailySelection =
    getDailySelection({
      date:
        now,
      launchDateKey:
        GAME_LAUNCH_DATE,
      totalPlayers:
        dailyPoolSize,
    });

  const challenges =
    buildExploreChallenges({
      players,
      now,
    });

  return (
    <>
      <ExploreMapClient
        challenges={
          challenges
        }
      />

      <AuthenticatedHeader
        nickname={
          nickname
        }
        challengeNumber={
          dailySelection.edition
        }
      />
    </>
  );
}
