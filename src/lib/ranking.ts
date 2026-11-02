import {
  z,
} from "zod";

export const rankingPeriods = [
  "today",
  "month",
  "all",
] as const;

export const rankingPeriodSchema =
  z.enum(
    rankingPeriods,
  );

export type RankingPeriod =
  z.infer<
    typeof rankingPeriodSchema
  >;

const numericValueSchema =
  z
    .union([
      z.number(),
      z
        .string()
        .regex(
          /^\d+$/,
        ),
    ])
    .transform(
      (
        value,
      ) =>
        Number(
          value,
        ),
    );

export const rankingEntrySchema =
  z.object({
    position:
      numericValueSchema,
    user_id:
      z.string().uuid(),
    username:
      z
        .string()
        .nullable(),
    display_name:
      z.string().min(1),
    total_score:
      numericValueSchema,
    wins:
      numericValueSchema,
    games:
      numericValueSchema,
    best_score:
      numericValueSchema,
  });

export const rankingEntriesSchema =
  z.array(
    rankingEntrySchema,
  );

export type RankingEntry =
  z.infer<
    typeof rankingEntrySchema
  >;

export function parseRankingPeriod(
  value:
    | string
    | string[]
    | undefined,
): RankingPeriod {
  const candidate =
    Array.isArray(
      value,
    )
      ? value[0]
      : value;

  const parsed =
    rankingPeriodSchema
      .safeParse(
        candidate,
      );

  return parsed.success
    ? parsed.data
    : "month";
}

export function getRankingPeriodLabel(
  period:
    RankingPeriod,
): string {
  if (
    period ===
    "today"
  ) {
    return "Hoje";
  }

  if (
    period ===
    "all"
  ) {
    return "Geral";
  }

  return "Este mês";
}
