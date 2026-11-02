// src/components/game/AuthenticatedGameShell.tsx

import type {
  ReactNode,
} from "react";
import {
  redirect,
} from "next/navigation";
import {
  connection,
} from "next/server";

import { GamePanelShell } from "@/components/game/GamePanelShell";
import { AuthenticatedHeader } from "@/components/navigation/AuthenticatedHeader";
import {
  GAME_LAUNCH_DATE,
} from "@/lib/game/constants";
import {
  getDailySelection,
} from "@/lib/game/daily";
import { createClient } from "@/lib/supabase/server";

type AuthenticatedGameShellProps = {
  children: ReactNode;
  totalPlayers: number;
};

export async function AuthenticatedGameShell({
  children,
  totalPlayers,
}: AuthenticatedGameShellProps) {
  await connection();

  const supabase =
    await createClient();

  const {
    data: {
      user,
    },
  } =
    await supabase.auth.getUser();

  if (user === null) {
    redirect("/login");
  }

  const {
    data: profile,
  } =
    await supabase
      .from("profiles")
      .select(
        "username, display_name, avatar_path",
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
    profile.display_name?.trim() ||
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
      publicAvatar.publicUrl;
  }

  const dailySelection =
    getDailySelection({
      date:
        new Date(),
      launchDateKey:
        GAME_LAUNCH_DATE,
      totalPlayers,
    });

  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden">
      <AuthenticatedHeader
        nickname={
          nickname
        }
        challengeNumber={
          dailySelection.edition
        }
        avatarUrl={
          avatarUrl
        }
      />

      <main
        id="main-content"
        tabIndex={-1}
        className="pointer-events-none fixed inset-x-0 bottom-0 top-0 flex items-end md:inset-0 md:items-start md:px-4 md:pb-4 md:pt-24"
      >
        <div className="mx-auto flex h-full w-full max-w-[1600px] items-end md:items-start">
          <GamePanelShell>
            {children}
          </GamePanelShell>
        </div>
      </main>
    </div>
  );
}
