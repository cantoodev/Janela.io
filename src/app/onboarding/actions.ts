"use server";

import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

function normalizeUsername(
  value: string,
): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "");
}

export async function completeOnboarding(
  formData: FormData,
): Promise<void> {
  const nickname =
    formData.get("nickname");

  if (
    typeof nickname !== "string"
  ) {
    redirect(
      "/onboarding?error=Nickname%20inv%C3%A1lido",
    );
  }

  const displayName =
    nickname.trim();

  const username =
    normalizeUsername(
      nickname,
    );

  if (
    username.length < 3 ||
    username.length > 24
  ) {
    redirect(
      "/onboarding?error=O%20nickname%20deve%20ter%20entre%203%20e%2024%20caracteres",
    );
  }

  const supabase =
    await createClient();

  const {
    data: {
      user,
    },
    error: userError,
  } =
    await supabase.auth.getUser();

  if (
    userError !== null ||
    user === null
  ) {
    redirect(
      "/login?error=Entre%20na%20sua%20conta%20para%20continuar",
    );
  }

  const {
    data: profile,
    error: profileError,
  } =
    await supabase
      .from("profiles")
      .update({
        username,
        display_name:
          displayName,
      })
      .eq(
        "id",
        user.id,
      )
      .select(
        "username",
      )
      .single();

  if (profileError !== null) {
    if (
      profileError.code ===
      "23505"
    ) {
      redirect(
        "/onboarding?error=Esse%20nickname%20j%C3%A1%20est%C3%A1%20em%20uso",
      );
    }

    redirect(
      "/onboarding?error=N%C3%A3o%20foi%20poss%C3%ADvel%20salvar%20seu%20perfil",
    );
  }

  if (
    profile.username === null
  ) {
    redirect(
      "/onboarding?error=N%C3%A3o%20foi%20poss%C3%ADvel%20salvar%20o%20nickname",
    );
  }

  redirect(
    "/play",
  );
}