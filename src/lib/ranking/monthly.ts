import {
  z,
} from "zod";

export const monthlyRankRowSchema =
  z.object({
    position:
      z.number()
        .int()
        .positive()
        .nullable(),
    user_id:
      z.string()
        .uuid(),
    username:
      z.string()
        .nullable(),
    display_name:
      z.string()
        .min(1),
    avatar_path:
      z.string()
        .nullable(),
    total_score:
      z.number()
        .int()
        .min(0),
    wins:
      z.number()
        .int()
        .min(0),
    games:
      z.number()
        .int()
        .min(0),
    best_score:
      z.number()
        .int()
        .min(0),
  });

export type MonthlyRankRow =
  z.infer<
    typeof monthlyRankRowSchema
  >;

const monthlyLeaderboardSchema =
  z.array(
    monthlyRankRowSchema
      .extend({
        position:
          z.number()
            .int()
            .positive(),
      }),
  );

export function parseMonthlyLeaderboard(
  value: unknown,
): MonthlyRankRow[] {
  const parsed =
    monthlyLeaderboardSchema
      .safeParse(
        value,
      );

  if (
    !parsed.success
  ) {
    return [];
  }

  return parsed.data;
}

export function parseMyMonthlyRank(
  value: unknown,
): MonthlyRankRow | null {
  if (
    !Array.isArray(
      value,
    ) ||
    value.length ===
      0
  ) {
    return null;
  }

  const parsed =
    monthlyRankRowSchema
      .safeParse(
        value[0],
      );

  return parsed.success
    ? parsed.data
    : null;
}

type RankingMonthContext = {
  label: string;
  nextResetLabel: string;
};

export function getRankingMonthContext(
  date: Date,
): RankingMonthContext {
  const parts =
    new Intl.DateTimeFormat(
      "en-US",
      {
        timeZone:
          "America/Sao_Paulo",
        year:
          "numeric",
        month:
          "2-digit",
      },
    ).formatToParts(
      date,
    );

  const year =
    Number(
      parts.find(
        (part) =>
          part.type ===
          "year",
      )?.value,
    );

  const month =
    Number(
      parts.find(
        (part) =>
          part.type ===
          "month",
      )?.value,
    );

  const monthDate =
    new Date(
      Date.UTC(
        year,
        month - 1,
        1,
        12,
      ),
    );

  const nextMonthDate =
    new Date(
      Date.UTC(
        year,
        month,
        1,
        12,
      ),
    );

  const monthLabel =
    new Intl.DateTimeFormat(
      "pt-BR",
      {
        month:
          "long",
        year:
          "numeric",
        timeZone:
          "UTC",
      },
    ).format(
      monthDate,
    );

  const nextResetLabel =
    new Intl.DateTimeFormat(
      "pt-BR",
      {
        day:
          "numeric",
        month:
          "long",
        timeZone:
          "UTC",
      },
    ).format(
      nextMonthDate,
    );

  return {
    label:
      monthLabel
        .charAt(0)
        .toUpperCase() +
      monthLabel.slice(
        1,
      ),
    nextResetLabel,
  };
}
