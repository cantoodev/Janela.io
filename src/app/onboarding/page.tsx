import { redirect } from "next/navigation";
import { connection } from "next/server";

import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

import {
  completeOnboarding,
} from "./actions";

export const instant = false;

type OnboardingPageProps = {
  searchParams: Promise<{
    error?: string;
  }>;
};

export default async function OnboardingPage({
  searchParams,
}: OnboardingPageProps) {
  await connection();

  const params =
    await searchParams;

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
      "/login",
    );
  }

  const {
    data: profile,
    error: profileError,
  } =
    await supabase
      .from("profiles")
      .select(
        "username",
      )
      .eq(
        "id",
        user.id,
      )
      .maybeSingle();

  if (profileError !== null) {
    redirect(
      "/login?error=N%C3%A3o%20foi%20poss%C3%ADvel%20carregar%20seu%20perfil",
    );
  }

  if (
    profile?.username !== null &&
    profile?.username !== undefined
  ) {
    redirect(
      "/play",
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-md rounded-xl border bg-background p-6 shadow-sm">
        <div className="mb-6">
          <p className="text-sm text-muted-foreground">
            Última etapa
          </p>

          <h1 className="mt-1 text-2xl font-bold">
            Escolha seu nickname
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            Esse será o nome exibido para outros jogadores
            e nos rankings.
          </p>
        </div>

        {params.error !== undefined && (
          <div
            role="alert"
            className="mb-4 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          >
            {params.error}
          </div>
        )}

        <form className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <label
              htmlFor="nickname"
              className="text-sm font-medium"
            >
              Nickname
            </label>

            <input
              id="nickname"
              name="nickname"
              type="text"
              autoComplete="nickname"
              minLength={3}
              maxLength={24}
              pattern="[A-Za-z0-9_]+"
              required
              autoFocus
              className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
            />

            <p className="text-xs text-muted-foreground">
              Entre 3 e 24 caracteres. Use letras, números
              e underscore.
            </p>
          </div>

          <Button
            type="submit"
            formAction={
              completeOnboarding
            }
          >
            Começar a jogar
          </Button>
        </form>
      </div>
    </main>
  );
}