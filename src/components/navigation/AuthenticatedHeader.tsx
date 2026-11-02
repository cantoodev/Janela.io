import {
  connection,
} from "next/server";

import {
  AuthenticatedHeaderClient,
} from "@/components/navigation/AuthenticatedHeaderClient";
import {
  OnlinePlayersCount,
} from "@/components/presence/OnlinePlayersCount";
import {
  createClient,
} from "@/lib/supabase/server";

type AuthenticatedHeaderProps = {
  nickname: string;
  challengeNumber: number;
  avatarUrl?:
    string | null;
};

export async function AuthenticatedHeader({
  nickname,
  challengeNumber,
  avatarUrl:
    providedAvatarUrl,
}: AuthenticatedHeaderProps) {
  let avatarUrl =
    providedAvatarUrl ??
    null;

  if (
    providedAvatarUrl ===
    undefined
  ) {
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
            "avatar_path",
          )
          .eq(
            "id",
            user.id,
          )
          .maybeSingle();

      if (
        profile
          ?.avatar_path !==
        null &&
        profile
          ?.avatar_path !==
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
              profile
                .avatar_path,
            );

        avatarUrl =
          publicAvatar
            .publicUrl;
      }
    }
  }

  return (
    <>
      <AuthenticatedHeaderClient
        nickname={
          nickname
        }
        challengeNumber={
          challengeNumber
        }
        avatarUrl={
          avatarUrl
        }
      />

      <div className="pointer-events-none fixed left-1/2 top-11 z-[60] hidden -translate-x-1/2 -translate-y-1/2 xl:block">
        <OnlinePlayersCount />
      </div>
    </>
  );
}
