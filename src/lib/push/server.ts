import "server-only";

import webPush from "web-push";

import {
  isAllowedPushEndpoint,
} from "@/lib/push/security";
import type {
  PushBatchResult,
  PushPayload,
  StoredPushSubscription,
} from "@/lib/push/types";

const BATCH_SIZE =
  50;

let configured =
  false;

function configureWebPush():
  void {
  if (configured) {
    return;
  }

  const publicKey =
    process.env
      .NEXT_PUBLIC_VAPID_PUBLIC_KEY;

  const privateKey =
    process.env
      .VAPID_PRIVATE_KEY;

  const subject =
    process.env
      .VAPID_SUBJECT;

  if (
    publicKey ===
      undefined ||
    publicKey.trim() ===
      ""
  ) {
    throw new Error(
      "NEXT_PUBLIC_VAPID_PUBLIC_KEY não configurada.",
    );
  }

  if (
    privateKey ===
      undefined ||
    privateKey.trim() ===
      ""
  ) {
    throw new Error(
      "VAPID_PRIVATE_KEY não configurada.",
    );
  }

  if (
    subject ===
      undefined ||
    subject.trim() ===
      ""
  ) {
    throw new Error(
      "VAPID_SUBJECT não configurado.",
    );
  }

  webPush.setVapidDetails(
    subject,
    publicKey,
    privateKey,
  );

  configured =
    true;
}

function getErrorStatusCode(
  error:
    unknown,
): number | null {
  if (
    typeof error !==
      "object" ||
    error ===
      null
  ) {
    return null;
  }

  const value =
    Reflect.get(
      error,
      "statusCode",
    );

  return typeof value ===
    "number"
    ? value
    : null;
}

async function sendOne(
  subscription:
    StoredPushSubscription,
  payload:
    PushPayload,
): Promise<
  | "sent"
  | "failed"
  | "expired"
> {
  if (
    !isAllowedPushEndpoint(
      subscription.endpoint,
    )
  ) {
    return "expired";
  }

  try {
    await webPush
      .sendNotification(
        {
          endpoint:
            subscription
              .endpoint,
          keys: {
            p256dh:
              subscription
                .p256dh,
            auth:
              subscription
                .authSecret,
          },
        },
        JSON.stringify(
          payload,
        ),
        {
          TTL:
            60 * 60,
        },
      );

    return "sent";
  } catch (error) {
    const statusCode =
      getErrorStatusCode(
        error,
      );

    if (
      statusCode ===
        404 ||
      statusCode ===
        410
    ) {
      return "expired";
    }

    return "failed";
  }
}

export async function sendPushBatch(
  subscriptions:
    readonly StoredPushSubscription[],
  payload:
    PushPayload,
): Promise<PushBatchResult> {
  configureWebPush();

  let sent =
    0;
  let failed =
    0;

  const expiredIds:
    number[] =
    [];

  for (
    let index = 0;
    index <
    subscriptions.length;
    index +=
      BATCH_SIZE
  ) {
    const batch =
      subscriptions.slice(
        index,
        index +
          BATCH_SIZE,
      );

    const results =
      await Promise.all(
        batch.map(
          (
            subscription,
          ) =>
            sendOne(
              subscription,
              payload,
            ),
        ),
      );

    results.forEach(
      (
        result,
        resultIndex,
      ) => {
        const subscription =
          batch[
            resultIndex
          ];

        if (
          subscription ===
          undefined
        ) {
          return;
        }

        if (
          result ===
          "sent"
        ) {
          sent +=
            1;

          return;
        }

        failed +=
          1;

        if (
          result ===
          "expired"
        ) {
          expiredIds.push(
            subscription.id,
          );
        }
      },
    );
  }

  return {
    sent,
    failed,
    expiredIds,
  };
}
