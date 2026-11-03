import {
  createHash,
} from "node:crypto";

import {
  NextResponse,
  type NextRequest,
} from "next/server";
import {
  z,
} from "zod";

import {
  sendPushBatch,
} from "@/lib/push/server";
import type {
  StoredPushSubscription,
} from "@/lib/push/types";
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
    title:
      z
        .string()
        .trim()
        .min(1)
        .max(80),
    body:
      z
        .string()
        .trim()
        .min(1)
        .max(240),
    url:
      z
        .string()
        .trim()
        .min(1)
        .max(300)
        .refine(
          (value) =>
            value.startsWith(
              "/",
            ) &&
            !value.startsWith(
              "//",
            ),
          "URL deve ser interna.",
        ),
    scope:
      z.enum([
        "announcements",
        "self",
      ]),
  })
    .strict();

const subscriptionRowSchema =
  z.object({
    id:
      z.coerce
        .number()
        .int()
        .positive(),
    user_id:
      z.string()
        .uuid(),
    endpoint:
      z.string()
        .min(1),
    p256dh:
      z.string()
        .min(1),
    auth_secret:
      z.string()
        .min(1),
  });

async function getAdminUserId():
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

  if (
    user ===
    null
  ) {
    return null;
  }

  const admin =
    createAdminClient();

  const {
    data:
      roleRow,
    error:
      roleError,
  } =
    await admin
      .from(
        "chat_roles",
      )
      .select(
        "role",
      )
      .eq(
        "user_id",
        user.id,
      )
      .maybeSingle();

  if (
    roleError !==
    null
  ) {
    return null;
  }

  return roleRow
    ?.role ===
    "admin"
      ? user.id
      : null;
}

function getDedupeKey({
  adminUserId,
  scope,
  title,
  body,
  url,
}: {
  adminUserId:
    string;
  scope:
    | "announcements"
    | "self";
  title:
    string;
  body:
    string;
  url:
    string;
}): string {
  const bucketSize =
    scope ===
    "announcements"
      ? 60_000
      : 5_000;

  const bucket =
    Math.floor(
      new Date()
        .getTime() /
      bucketSize,
    );

  const digest =
    createHash(
      "sha256",
    )
      .update(
        [
          adminUserId,
          scope,
          title,
          body,
          url,
          String(
            bucket,
          ),
        ].join(
          "\u0000",
        ),
      )
      .digest(
        "hex",
      )
      .slice(
        0,
        40,
      );

  return `${scope}:${digest}`;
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

  const adminUserId =
    await getAdminUserId();

  if (
    adminUserId ===
    null
  ) {
    return NextResponse.json(
      {
        error:
          "Permissão de administrador necessária.",
      },
      {
        status:
          403,
      },
    );
  }

  let json:
    unknown;

  try {
    json =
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
    requestSchema
      .safeParse(
        json,
      );

  if (
    !parsed.success
  ) {
    return NextResponse.json(
      {
        error:
          "Dados da notificação inválidos.",
      },
      {
        status:
          400,
      },
    );
  }

  const {
    title,
    body,
    url,
    scope,
  } =
    parsed.data;

  const admin =
    createAdminClient();

  let subscriptionQuery =
    admin
      .from(
        "push_subscriptions",
      )
      .select(
        "id, user_id, endpoint, p256dh, auth_secret",
      );

  if (
    scope ===
    "self"
  ) {
    subscriptionQuery =
      subscriptionQuery.eq(
        "user_id",
        adminUserId,
      );
  } else {
    subscriptionQuery =
      subscriptionQuery.eq(
        "announcements_enabled",
        true,
      );
  }

  const {
    data:
      subscriptionRows,
    error:
      subscriptionError,
  } =
    await subscriptionQuery;

  if (
    subscriptionError !==
    null
  ) {
    return NextResponse.json(
      {
        error:
          "Não foi possível carregar os inscritos.",
      },
      {
        status:
          500,
      },
    );
  }

  const validated =
    z
      .array(
        subscriptionRowSchema,
      )
      .safeParse(
        subscriptionRows,
      );

  if (
    !validated.success
  ) {
    return NextResponse.json(
      {
        error:
          "Assinaturas inválidas no banco.",
      },
      {
        status:
          500,
      },
    );
  }

  const subscriptions:
    StoredPushSubscription[] =
    validated.data.map(
      (row) => ({
        id:
          row.id,
        userId:
          row.user_id,
        endpoint:
          row.endpoint,
        p256dh:
          row.p256dh,
        authSecret:
          row.auth_secret,
      }),
    );

  const campaignKind =
    scope ===
    "self"
      ? "test"
      : "admin";

  const campaignAudience =
    scope ===
    "self"
      ? "self"
      : "announcements";

  const dedupeKey =
    getDedupeKey({
      adminUserId,
      scope,
      title,
      body,
      url,
    });

  const {
    data:
      campaign,
    error:
      campaignError,
  } =
    await admin
      .from(
        "push_campaigns",
      )
      .insert({
        kind:
          campaignKind,
        audience:
          campaignAudience,
        title,
        body,
        url,
        dedupe_key:
          dedupeKey,
        created_by:
          adminUserId,
        status:
          "sending",
        recipient_count:
          subscriptions.length,
      })
      .select(
        "id",
      )
      .single();

  if (
    campaignError !==
      null ||
    campaign ===
      null
  ) {
    if (
      campaignError
        ?.code ===
      "23505"
    ) {
      return NextResponse.json(
        {
          error:
            "Esse envio já foi solicitado há poucos segundos.",
        },
        {
          status:
            409,
        },
      );
    }

    if (
      campaignError
        ?.code ===
      "P0001"
    ) {
      return NextResponse.json(
        {
          error:
            "Aguarde alguns segundos antes de enviar outra notificação.",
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
          "Não foi possível registrar a campanha.",
      },
      {
        status:
          500,
      },
    );
  }

  const result =
    await sendPushBatch(
      subscriptions,
      {
        title,
        body,
        url,
        tag:
          `admin:${campaign.id}`,
      },
    );

  if (
    result.expiredIds
      .length >
    0
  ) {
    await admin
      .from(
        "push_subscriptions",
      )
      .delete()
      .in(
        "id",
        result.expiredIds,
      );
  }

  const finalStatus =
    result.failed >
      0 &&
    result.sent ===
      0 &&
    subscriptions.length >
      0
      ? "failed"
      : "sent";

  const {
    error:
      updateError,
  } =
    await admin
      .from(
        "push_campaigns",
      )
      .update({
        status:
          finalStatus,
        sent_count:
          result.sent,
        failed_count:
          result.failed,
        completed_at:
          new Date()
            .toISOString(),
        error_message:
          finalStatus ===
          "failed"
            ? "Nenhuma notificação pôde ser entregue."
            : null,
      })
      .eq(
        "id",
        campaign.id,
      );

  if (
    updateError !==
    null
  ) {
    return NextResponse.json(
      {
        error:
          "A notificação foi processada, mas o histórico não pôde ser atualizado.",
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
      recipients:
        subscriptions.length,
      sent:
        result.sent,
      failed:
        result.failed,
    },
  );
}
