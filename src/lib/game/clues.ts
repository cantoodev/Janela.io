export type Clue =
  | "route"
  | "clubs"
  | "years"
  | "nationality"
  | "position"
  | "debut-decade";

const CLUES_BY_ATTEMPT = {
  1: ["route"],
  2: ["route", "clubs"],
  3: ["route", "clubs", "years"],
  4: ["route", "clubs", "years", "nationality"],
  5: ["route", "clubs", "years", "nationality", "position"],
  6: [
    "route",
    "clubs",
    "years",
    "nationality",
    "position",
    "debut-decade",
  ],
} as const satisfies Record<number, readonly Clue[]>;

export type AttemptNumber = keyof typeof CLUES_BY_ATTEMPT;

export function getAvailableClues(attempt: AttemptNumber): readonly Clue[] {
  return CLUES_BY_ATTEMPT[attempt];
}

export function isClueAvailable(
  attempt: AttemptNumber,
  clue: Clue,
): boolean {
  return getAvailableClues(attempt).includes(clue);
}

export function getDebutDecade(startYear: number): number {
  if (!Number.isInteger(startYear) || startYear < 1800 || startYear > 2200) {
    throw new RangeError("startYear must be a valid integer year.");
  }

  return Math.floor(startYear / 10) * 10;
}