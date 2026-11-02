"use client";

import {
  z,
} from "zod";

const publishResponseSchema =
  z.object({
    score:
      z.number()
        .int()
        .min(0)
        .max(2250),
    won:
      z.boolean(),
    attemptsUsed:
      z.number()
        .int()
        .min(1)
        .max(6),
    streak:
      z.number()
        .int()
        .min(0),
  });

const errorResponseSchema =
  z.object({
    error:
      z.string()
        .min(1),
  });

export type PublishedDailyRankScore =
  z.infer<
    typeof publishResponseSchema
  >;

export async function publishDailyRankScore(
  runId: string,
): Promise<PublishedDailyRankScore> {
  const response =
    await fetch(
      "/api/ranking/publish",
      {
        method:
          "POST",
        headers: {
          "Content-Type":
            "application/json",
        },
        body:
          JSON.stringify({
            runId,
          }),
      },
    );

  const payload:
    unknown =
    await response
      .json()
      .catch(
        () =>
          null,
      );

  if (!response.ok) {
    const parsedError =
      errorResponseSchema
        .safeParse(
          payload,
        );

    throw new Error(
      parsedError.success
        ? parsedError.data
            .error
        : "Não foi possível publicar o resultado no ranking.",
    );
  }

  const parsed =
    publishResponseSchema
      .safeParse(
        payload,
      );

  if (!parsed.success) {
    throw new Error(
      "Resposta inválida ao publicar o resultado no ranking.",
    );
  }

  return parsed.data;
}
