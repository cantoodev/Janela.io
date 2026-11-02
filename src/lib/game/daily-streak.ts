const MILLISECONDS_PER_DAY =
  24 * 60 * 60 * 1000;

const DATE_KEY_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})$/;

type GetProjectedDailyStreakInput = {
  completedDateKeys: readonly string[];
  currentDateKey: string;
};

function dateKeyToDayNumber(
  dateKey: string,
): number | null {
  const match =
    DATE_KEY_PATTERN.exec(
      dateKey,
    );

  if (match === null) {
    return null;
  }

  const year =
    Number(match[1]);

  const month =
    Number(match[2]);

  const day =
    Number(match[3]);

  const timestamp =
    Date.UTC(
      year,
      month - 1,
      day,
    );

  const parsedDate =
    new Date(
      timestamp,
    );

  if (
    parsedDate.getUTCFullYear() !==
      year ||
    parsedDate.getUTCMonth() !==
      month - 1 ||
    parsedDate.getUTCDate() !==
      day
  ) {
    return null;
  }

  return Math.floor(
    timestamp /
      MILLISECONDS_PER_DAY,
  );
}

export function getProjectedDailyStreak({
  completedDateKeys,
  currentDateKey,
}: GetProjectedDailyStreakInput): number {
  const currentDay =
    dateKeyToDayNumber(
      currentDateKey,
    );

  if (currentDay === null) {
    throw new Error(
      "Data atual inválida para cálculo de streak.",
    );
  }

  const completedDays =
    completedDateKeys
      .map(
        dateKeyToDayNumber,
      )
      .filter(
        (
          day,
        ): day is number =>
          day !== null &&
          day <= currentDay,
      );

  const uniqueDays = [
    ...new Set(
      completedDays,
    ),
  ].sort(
    (left, right) =>
      right - left,
  );

  const latestDay =
    uniqueDays[0];

  if (
    latestDay === undefined
  ) {
    return 1;
  }

  let consecutiveDays =
    0;

  let expectedDay =
    latestDay;

  for (
    const day of uniqueDays
  ) {
    if (
      day !== expectedDay
    ) {
      break;
    }

    consecutiveDays += 1;
    expectedDay -= 1;
  }

  if (
    latestDay ===
    currentDay
  ) {
    return consecutiveDays;
  }

  if (
    latestDay ===
    currentDay - 1
  ) {
    return (
      consecutiveDays + 1
    );
  }

  return 1;
}