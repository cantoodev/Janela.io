"use server";

import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export async function logout(): Promise<void> {
  const supabase =
    await createClient();

  const { error } =
    await supabase.auth.signOut({
      scope: "local",
    });

  if (error !== null) {
    redirect(
      "/play?error=N%C3%A3o%20foi%20poss%C3%ADvel%20encerrar%20a%20sess%C3%A3o",
    );
  }

  redirect("/login");
}