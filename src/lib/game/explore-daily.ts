import {
  GAME_LAUNCH_DATE,
} from "./constants";
import {
  getDailySelection,
} from "./daily";

const DAILY_EXPLORE_POOL_SIZE =
  30;

export type RevealedDailyRef = {
  edition: number;
  dateKey: string;
  playerIndex: number;
};

function parseDateKey(
  dateKey: string,
): {
  year: number;
  month: number;
  day: number;
} {
  const [
    yearText,
    monthText,
    dayText,
  ] =
    dateKey.split("-");

  const year =
    Number(yearText);

  const month =
    Number(monthText);

  const day =
    Number(dayText);

  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day)
  ) {
    throw new Error(
      `Data inválida: ${dateKey}`,
    );
  }

  return {
    year,
    month,
    day,
  };
}

function dateKeyToSafeDate(
  dateKey: string,
): Date {
  const {
    year,
    month,
    day,
  } =
    parseDateKey(
      dateKey,
    );

  return new Date(
    Date.UTC(
      year,
      month - 1,
      day,
      12,
      0,
      0,
    ),
  );
}

function addDaysToDateKey(
  dateKey: string,
  amount: number,
): string {
  const date =
    dateKeyToSafeDate(
      dateKey,
    );

  date.setUTCDate(
    date.getUTCDate() +
      amount,
  );

  const year =
    date.getUTCFullYear();

  const month =
    String(
      date.getUTCMonth() +
        1,
    ).padStart(
      2,
      "0",
    );

  const day =
    String(
      date.getUTCDate(),
    ).padStart(
      2,
      "0",
    );

  return `${year}-${month}-${day}`;
}

function getSaoPauloDateKey(
  date: Date,
): string {
  return new Intl.DateTimeFormat(
    "en-CA",
    {
      timeZone:
        "America/Sao_Paulo",
      year:
        "numeric",
      month:
        "2-digit",
      day:
        "2-digit",
    },
  ).format(
    date,
  );
}

export function getRevealedDailyRefs({
  now,
  totalPlayers,
}: {
  now: Date;
  totalPlayers: number;
}): RevealedDailyRef[] {
  const poolSize =
    Math.min(
      DAILY_EXPLORE_POOL_SIZE,
      totalPlayers,
    );

  if (
    poolSize <= 0
  ) {
    return [];
  }

  const todayKey =
    getSaoPauloDateKey(
      now,
    );

  if (
    todayKey <=
    GAME_LAUNCH_DATE
  ) {
    return [];
  }

  const refs:
    RevealedDailyRef[] =
    [];

  let dateKey =
    GAME_LAUNCH_DATE;

  while (
    dateKey <
    todayKey
  ) {
    const selection =
      getDailySelection({
        date:
          dateKeyToSafeDate(
            dateKey,
          ),
        launchDateKey:
          GAME_LAUNCH_DATE,
        totalPlayers:
          poolSize,
      });

    refs.push({
      edition:
        selection.edition,
      dateKey:
        selection.dateKey,
      playerIndex:
        selection.playerIndex,
    });

    dateKey =
      addDaysToDateKey(
        dateKey,
        1,
      );
  }

  return refs;
}
