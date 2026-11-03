import {
  timingSafeEqual,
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
  createAdminClient,
} from "@/lib/supabase/admin";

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

function getSaoPauloDateContext(
  date:
    Date,
): {
  dateKey: string;
  hour: number;
} {
  const parts =
    new Intl
      .DateTimeFormat(
        "en-US",
        {
          timeZone:
            "America/Sao_Paulo",
          year:
            "numeric",
          month:
            "2-digit",
          day:
            "2-digit",
          hour:
            "2-digit",
          hourCycle:
            "h23",
        },
      )
      .formatToParts(
        date,
      );

  function readPart(
    type:
      Intl.DateTimeFormatPartTypes,
  ): string {
    const value =
      parts.find(
        (part) =>
          part.type ===
          type,
      )
        ?.value;

    if (
      value ===
      undefined
    ) {
      throw new Error(
        `Parte de data ausente: ${type}.`,
      );
    }

    return value;
  }

  const year =
    readPart(
      "year",
    );

  const month =
    readPart(
      "month",
    );

  const day =
    readPart(
      "day",
    );

  const hour =
    Number(
      readPart(
        "hour",
      ),
    );

  return {
    dateKey:
      `${year}-${month}-${day}`,
    hour,
  };
}

function secretsMatch(
  received:
    string,
  expected:
    string,
): boolean {
  const receivedBuffer =
    Buffer.from(
      received,
      "utf8",
    );

  const expectedBuffer =
    Buffer.from(
      expected,
      "utf8",
    );

  if (
    receivedBuffer.length !==
    expectedBuffer.length
  ) {
    return false;
  }

  return timingSafeEqual(
    receivedBuffer,
    expectedBuffer,
  );
}

function isAuthorized(
  request:
    NextRequest,
): boolean {
  const secret =
    process.env
      .PUSH_CRON_SECRET
      ?.trim();

  if (
    secret ===
      undefined ||
    secret.length <
      32
  ) {
    return false;
  }

  const authorization =
    request.headers
      .get(
        "authorization",
      );

  if (
    authorization ===
      null ||
    !authorization.startsWith(
      "Bearer ",
    )
  ) {
    return false;
  }

  const receivedSecret =
    authorization
      .slice(
        "Bearer ".length,
      )
      .trim();

  return secretsMatch(
    receivedSecret,
    secret,
  );
}

export async function POST(
  request:
    NextRequest,
) {
  if (
    !isAuthorized(
      request,
    )
  ) {
    return NextResponse.json(
      {
        error:
          "Não autorizado.",
      },
      {
        status:
          401,
      },
    );
  }

  const {
    dateKey,
    hour,
  } =
    getSaoPauloDateContext(
      new Date(),
    );

  if (
    hour !==
    0
  ) {
    return NextResponse.json(
      {
        ok:
          true,
        skipped:
          true,
        reason:
          "Fora da janela de virada do Daily.",
      },
    );
  }

  const admin =
    createAdminClient();

  const dedupeKey =
    `daily:${dateKey}`;

  const {
    data:
      existingCampaign,
    error:
      existingCampaignError,
  } =
    await admin
      .from(
        "push_campaigns",
      )
      .select(
        "id, status",
      )
      .eq(
        "dedupe_key",
        dedupeKey,
      )
      .maybeSingle();

  if (
    existingCampaignError !==
    null
  ) {
    return NextResponse.json(
      {
        error:
          "Não foi possível verificar o Daily.",
      },
      {
        status:
          500,
      },
    );
  }

  if (
    existingCampaign !==
    null
  ) {
    return NextResponse.json(
      {
        ok:
          true,
        skipped:
          true,
        reason:
          "Daily já processado.",
        campaignId:
          existingCampaign.id,
      },
    );
  }

  const title =
    "Novo desafio no Janela.io ⚽";

  const body =
    "A trajetória de hoje já está disponível. Consegue descobrir quem é?";

  const url =
    "/play";

  const {
    data:
      subscriptionRows,
    error:
      subscriptionError,
  } =
    await admin
      .from(
        "push_subscriptions",
      )
      .select(
        "id, user_id, endpoint, p256dh, auth_secret",
      )
      .eq(
        "daily_enabled",
        true,
      );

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
          "daily",
        audience:
          "daily",
        title,
        body,
        url,
        dedupe_key:
          dedupeKey,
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
          ok:
            true,
          skipped:
            true,
          reason:
            "Daily já reivindicado por outra execução.",
        },
      );
    }

    return NextResponse.json(
      {
        error:
          "Não foi possível registrar a campanha do Daily.",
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
          dedupeKey,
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
            ? "Nenhuma notificação do Daily pôde ser entregue."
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
          "O Daily foi processado, mas o histórico não pôde ser atualizado.",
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
      campaignId:
        campaign.id,
      dateKey,
      recipients:
        subscriptions.length,
      sent:
        result.sent,
      failed:
        result.failed,
    },
  );
}
