import {
  NextResponse,
  type NextRequest,
} from "next/server";
import {
  z,
} from "zod";

import {
  isAllowedPushEndpoint,
} from "@/lib/push/security";
import {
  isTrustedSameOriginRequest,
} from "@/lib/security/request-origin";
import {
  createAdminClient,
} from "@/lib/supabase/admin";
import {
  createClient,
} from "@/lib/supabase/server";

const MAX_SUBSCRIPTIONS_PER_USER =
  10;

const subscriptionSchema =
  z.object({
    endpoint:
      z
        .string()
        .url()
        .max(2048),
    keys:
      z.object({
        p256dh:
          z
            .string()
            .min(10)
            .max(512),
        auth:
          z
            .string()
            .min(5)
            .max(256),
      })
        .strict(),
    dailyEnabled:
      z.boolean(),
    announcementsEnabled:
      z.boolean(),
  })
    .strict();

const deleteSchema =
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

function crossSiteResponse() {
  return NextResponse.json(
    {
      error:
        "Origem da requisição não permitida.",
    },
    {
      status:
        403,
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
    return crossSiteResponse();
  }

  const userId =
    await getUserId();

  if (
    userId ===
    null
  ) {
    return NextResponse.json(
      {
        error:
          "Não autenticado.",
      },
      {
        status:
          401,
      },
    );
  }

  let payload:
    unknown;

  try {
    payload =
      await request.json();
  } catch {
    return NextResponse.json(
      {
        error:
          "JSON inválido.",
      },
      {
        status:
          400,
      },
    );
  }

  const parsed =
    subscriptionSchema
      .safeParse(
        payload,
      );

  if (
    !parsed.success ||
    !isAllowedPushEndpoint(
      parsed.success
        ? parsed.data
            .endpoint
        : "",
    )
  ) {
    return NextResponse.json(
      {
        error:
          "Assinatura push inválida.",
      },
      {
        status:
          400,
      },
    );
  }

  const admin =
    createAdminClient();

  const {
    data:
      existingSubscription,
    error:
      existingError,
  } =
    await admin
      .from(
        "push_subscriptions",
      )
      .select(
        "id, user_id",
      )
      .eq(
        "endpoint",
        parsed.data
          .endpoint,
      )
      .maybeSingle();

  if (
    existingError !==
    null
  ) {
    return NextResponse.json(
      {
        error:
          "Não foi possível validar a assinatura.",
      },
      {
        status:
          500,
      },
    );
  }

  if (
    existingSubscription !==
      null &&
    existingSubscription
      .user_id !==
      userId
  ) {
    return NextResponse.json(
      {
        error:
          "Assinatura push inválida ou já registrada.",
      },
      {
        status:
          409,
      },
    );
  }

  const now =
    new Date()
      .toISOString();

  if (
    existingSubscription !==
    null
  ) {
    const {
      error:
        updateError,
    } =
      await admin
        .from(
          "push_subscriptions",
        )
        .update({
          p256dh:
            parsed.data
              .keys
              .p256dh,
          auth_secret:
            parsed.data
              .keys
              .auth,
          daily_enabled:
            parsed.data
              .dailyEnabled,
          announcements_enabled:
            parsed.data
              .announcementsEnabled,
          updated_at:
            now,
          last_seen_at:
            now,
        })
        .eq(
          "id",
          existingSubscription
            .id,
        )
        .eq(
          "user_id",
          userId,
        );

    if (
      updateError !==
      null
    ) {
      return NextResponse.json(
        {
          error:
            "Não foi possível atualizar a assinatura.",
        },
        {
          status:
            500,
        },
      );
    }

    return NextResponse.json(
      {
        ok:
          true,
      },
    );
  }

  const {
    count,
    error:
      countError,
  } =
    await admin
      .from(
        "push_subscriptions",
      )
      .select(
        "id",
        {
          count:
            "exact",
          head:
            true,
        },
      )
      .eq(
        "user_id",
        userId,
      );

  if (
    countError !==
    null
  ) {
    return NextResponse.json(
      {
        error:
          "Não foi possível validar o limite de dispositivos.",
      },
      {
        status:
          500,
      },
    );
  }

  if (
    (
      count ??
      0
    ) >=
    MAX_SUBSCRIPTIONS_PER_USER
  ) {
    return NextResponse.json(
      {
        error:
          "Limite de dispositivos com notificações atingido.",
      },
      {
        status:
          429,
      },
    );
  }

  const {
    error:
      insertError,
  } =
    await admin
      .from(
        "push_subscriptions",
      )
      .insert({
        user_id:
          userId,
        endpoint:
          parsed.data
            .endpoint,
        p256dh:
          parsed.data
            .keys
            .p256dh,
        auth_secret:
          parsed.data
            .keys
            .auth,
        daily_enabled:
          parsed.data
            .dailyEnabled,
        announcements_enabled:
          parsed.data
            .announcementsEnabled,
        updated_at:
          now,
        last_seen_at:
          now,
      });

  if (
    insertError !==
    null
  ) {
    if (
      insertError.code ===
      "23505"
    ) {
      return NextResponse.json(
        {
          error:
            "Assinatura push inválida ou já registrada.",
        },
        {
          status:
            409,
        },
      );
    }

    if (
      insertError.code ===
      "P0001"
    ) {
      return NextResponse.json(
        {
          error:
            "Limite de dispositivos com notificações atingido.",
        },
        {
          status:
            429,
        },
      );
    }

    return NextResponse.json(
      {
        error:
          "Não foi possível salvar a assinatura.",
      },
      {
        status:
          500,
      },
    );
  }

  return NextResponse.json(
    {
      ok:
        true,
    },
  );
}

export async function DELETE(
  request:
    NextRequest,
) {
  if (
    !isTrustedSameOriginRequest(
      request,
    )
  ) {
    return crossSiteResponse();
  }

  const userId =
    await getUserId();

  if (
    userId ===
    null
  ) {
    return NextResponse.json(
      {
        error:
          "Não autenticado.",
      },
      {
        status:
          401,
      },
    );
  }

  let payload:
    unknown;

  try {
    payload =
      await request.json();
  } catch {
    return NextResponse.json(
      {
        error:
          "JSON inválido.",
      },
      {
        status:
          400,
      },
    );
  }

  const parsed =
    deleteSchema
      .safeParse(
        payload,
      );

  if (
    !parsed.success
  ) {
    return NextResponse.json(
      {
        error:
          "Endpoint inválido.",
      },
      {
        status:
          400,
      },
    );
  }

  const admin =
    createAdminClient();

  const {
    error,
  } =
    await admin
      .from(
        "push_subscriptions",
      )
      .delete()
      .eq(
        "user_id",
        userId,
      )
      .eq(
        "endpoint",
        parsed.data
          .endpoint,
      );

  if (
    error !==
    null
  ) {
    return NextResponse.json(
      {
        error:
          "Não foi possível remover a assinatura.",
      },
      {
        status:
          500,
      },
    );
  }

  return NextResponse.json(
    {
      ok:
        true,
    },
  );
}
