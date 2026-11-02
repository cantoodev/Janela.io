import {
  NextResponse,
  type NextRequest,
} from "next/server";

import { createClient } from "@/lib/supabase/server";

export async function GET(
  request: NextRequest,
) {
  const requestUrl =
    new URL(request.url);

  const code =
    requestUrl.searchParams.get(
      "code",
    );

  if (code === null) {
    return NextResponse.redirect(
      new URL(
        "/login?error=Link%20de%20confirma%C3%A7%C3%A3o%20inv%C3%A1lido",
        request.url,
      ),
    );
  }

  const supabase =
    await createClient();

  const { error } =
    await supabase.auth.exchangeCodeForSession(
      code,
    );

  if (error !== null) {
    return NextResponse.redirect(
      new URL(
        `/login?error=${encodeURIComponent(
          error.message,
        )}`,
        request.url,
      ),
    );
  }

  return NextResponse.redirect(
    new URL(
      "/onboarding",
      request.url,
    ),
  );
}