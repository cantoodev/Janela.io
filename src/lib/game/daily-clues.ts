import type {
  AttemptNumber,
  Clue,
} from "@/lib/game/clues";

const DAILY_CLUES_BY_ATTEMPT:
  Readonly<
    Record<
      AttemptNumber,
      readonly Clue[]
    >
  > = {
    1: [
      "route",
    ],
    2: [
      "route",
      "debut-decade",
    ],
    3: [
      "route",
      "debut-decade",
      "position",
    ],
    4: [
      "route",
      "debut-decade",
      "position",
      "nationality",
    ],
    5: [
      "route",
      "debut-decade",
      "position",
      "nationality",
      "clubs",
    ],
    6: [
      "route",
      "debut-decade",
      "position",
      "nationality",
      "clubs",
      "years",
    ],
  };

export function getDailyAvailableClues(
  attempt:
    AttemptNumber,
): readonly Clue[] {
  return DAILY_CLUES_BY_ATTEMPT[
    attempt
  ];
}
