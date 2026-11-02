import type {
  HistoryEntry,
  StatsStorageState,
} from "../storage";

function dateKeyToDayNumber(
  dateKey: string,
): number {
  const [yearText, monthText, dayText] =
    dateKey.split("-");

  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);

  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day)
  ) {
    throw new RangeError(
      `Invalid date key: ${dateKey}`,
    );
  }

  return Math.floor(
    Date.UTC(
      year,
      month - 1,
      day,
    ) / 86_400_000,
  );
}

export function getNextStreak({
  currentStreak,
  lastPlayedDateKey,
  currentDateKey,
}: {
  currentStreak: number;
  lastPlayedDateKey: string | null;
  currentDateKey: string;
}): number {
  if (
    !Number.isInteger(currentStreak) ||
    currentStreak < 0
  ) {
    throw new RangeError(
      "currentStreak must be a non-negative integer.",
    );
  }

  if (lastPlayedDateKey === null) {
    return 1;
  }

  if (
    lastPlayedDateKey === currentDateKey
  ) {
    return currentStreak;
  }

  const previousDay =
    dateKeyToDayNumber(
      lastPlayedDateKey,
    );

  const currentDay =
    dateKeyToDayNumber(
      currentDateKey,
    );

  if (
    currentDay - previousDay === 1
  ) {
    return currentStreak + 1;
  }

  return 1;
}

export function recordCompletedGame({
  stats,
  entry,
}: {
  stats: StatsStorageState;
  entry: HistoryEntry;
}): StatsStorageState {
  const existingEntry =
    stats.history.find(
      (item) =>
        item.dateKey ===
        entry.dateKey,
    );

  if (existingEntry !== undefined) {
    return stats;
  }

  const nextStreak = getNextStreak({
    currentStreak:
      stats.streak,
    lastPlayedDateKey:
      stats.lastPlayedDateKey,
    currentDateKey:
      entry.dateKey,
  });

  return {
    version: 1,
    streak: nextStreak,
    lastPlayedDateKey:
      entry.dateKey,
    history: [
      ...stats.history,
      entry,
    ],
  };
}