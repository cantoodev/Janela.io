export const PROJECT_TIME_ZONE = "America/Sao_Paulo";
export const DAILY_SEED = 0x7472616a;

export type DailySelection = {
  playerIndex: number;
  edition: number;
  dateKey: string;
};

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;

  return () => {
    state += 0x6d2b79f5;

    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);

    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function getDateKey(
  date: Date,
  timeZone: string = PROJECT_TIME_ZONE,
): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function dateKeyToUtcDay(dateKey: string): number {
  const parts = dateKey.split("-").map(Number);

  const year = parts[0];
  const month = parts[1];
  const day = parts[2];

  if (
    year === undefined ||
    month === undefined ||
    day === undefined ||
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day)
  ) {
    throw new RangeError(`Invalid date key: ${dateKey}`);
  }

  const timestamp = Date.UTC(year, month - 1, day);

  if (!Number.isFinite(timestamp)) {
    throw new RangeError(`Invalid date key: ${dateKey}`);
  }

  return Math.floor(timestamp / 86_400_000);
}

export function getDaysSinceLaunch(
  currentDateKey: string,
  launchDateKey: string,
): number {
  const currentDay = dateKeyToUtcDay(currentDateKey);
  const launchDay = dateKeyToUtcDay(launchDateKey);
  const difference = currentDay - launchDay;

  if (difference < 0) {
    throw new RangeError("Current date cannot be before the launch date.");
  }

  return difference;
}

export function createDailyOrder(
  totalPlayers: number,
  seed: number = DAILY_SEED,
): number[] {
  if (!Number.isInteger(totalPlayers) || totalPlayers < 1) {
    throw new RangeError("totalPlayers must be an integer greater than zero.");
  }

  const order = Array.from({ length: totalPlayers }, (_, index) => index);
  const random = mulberry32(seed);

  for (let index = order.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));

    const current = order[index];
    const target = order[swapIndex];

    if (current === undefined || target === undefined) {
      throw new Error("Unexpected invalid shuffle state.");
    }

    order[index] = target;
    order[swapIndex] = current;
  }

  return order;
}

export function getDailySelection({
  date,
  launchDateKey,
  totalPlayers,
  seed = DAILY_SEED,
}: {
  date: Date;
  launchDateKey: string;
  totalPlayers: number;
  seed?: number;
}): DailySelection {
  const dateKey = getDateKey(date);
  const daysSinceLaunch = getDaysSinceLaunch(dateKey, launchDateKey);
  const order = createDailyOrder(totalPlayers, seed);
  const playerIndex = order[daysSinceLaunch % totalPlayers];

  if (playerIndex === undefined) {
    throw new Error("Unable to resolve daily player.");
  }

  return {
    playerIndex,
    edition: daysSinceLaunch + 1,
    dateKey,
  };
}