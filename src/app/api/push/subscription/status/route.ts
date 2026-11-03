import {
  NextResponse,
  type NextRequest,
} from "next/server";
import {
  z,
} from "zod";

import {
  isTrustedSameOriginRequest,
} from "@/lib/security/request-origin";
import {
  createAdminClient,
} from "@/lib/supabase/admin";
import {
  createClient,
} from "@/lib/supabase/server";

const requestSchema =
  z.object({
    endpoint:
      z
        .string()
        .url()
        .max(2048),
  })
    .strict();

async function getUserId():
  Promise<
    string | null
  > {
  const supabase =
    await createClient();

  const {
    data: {
      user,
    },
  } =
    await supabase
      .auth
      .getUser();

  return user?.id ??
    null;
}

function noStoreJson(
  body:
    Record<
      string,
      unknown
    >,
  status =
    200,
) {
  return NextResponse.json(
    body,
    {
      status,
      headers: {
        "Cache-Control":
          "no-store",
      },
    },
  );
}

export async function POST(
  request:
    NextRequest,
) {
  if (
    !isTrustedSameOriginRequest(
      request,
    )
  ) {
    return noStoreJson(
      {
        error:
          "Origem da requisição não permitida.",
      },
      403,
    );
  }

  const userId =
    await getUserId();

  if (
    userId ===
    null
  ) {
    return noStoreJson(
      {
        error:
          "Não autenticado.",
      },
      401,
    );
  }

  let payload:
    unknown;

  try {
    payload =
      await request.json();
  } catch {
    return noStoreJson(
      {
        error:
          "JSON inválido.",
      },
      400,
    );
  }

  const parsed =
    requestSchema
      .safeParse(
        payload,
      );

  if (
    !parsed.success
  ) {
    return noStoreJson(
      {
        error:
          "Endpoint inválido.",
      },
      400,
    );
  }

  const admin =
    createAdminClient();

  const {
    data,
    error,
  } =
    await admin
      .from(
        "push_subscriptions",
      )
      .select(
        "daily_enabled, announcements_enabled",
      )
      .eq(
        "user_id",
        userId,
      )
      .eq(
        "endpoint",
        parsed.data
          .endpoint,
      )
      .maybeSingle();

  if (
    error !==
    null
  ) {
    return noStoreJson(
      {
        error:
          "Não foi possível carregar a assinatura.",
      },
      500,
    );
  }

  if (
    data ===
    null
  ) {
    return noStoreJson({
      active:
        false,
      dailyEnabled:
        true,
      announcementsEnabled:
        true,
    });
  }

  return noStoreJson({
    active:
      true,
    dailyEnabled:
      data.daily_enabled,
    announcementsEnabled:
      data
        .announcements_enabled,
  });
}
