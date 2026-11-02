import type { CareerStop } from "./types";

export type CareerComparisonStatus = "green" | "yellow" | "gray";

export type CareerComparison = {
  clubId: string;
  position: number;
  status: CareerComparisonStatus;
};

export function compareCareers(
  guessCareer: CareerStop[],
  targetCareer: CareerStop[],
): CareerComparison[] {
  const targetClubIds = new Set(targetCareer.map((stop) => stop.clubId));

  return guessCareer.map((guessStop, index) => {
    const targetStop = targetCareer[index];

    if (targetStop?.clubId === guessStop.clubId) {
      return {
        clubId: guessStop.clubId,
        position: index,
        status: "green",
      };
    }

    if (targetClubIds.has(guessStop.clubId)) {
      return {
        clubId: guessStop.clubId,
        position: index,
        status: "yellow",
      };
    }

    return {
      clubId: guessStop.clubId,
      position: index,
      status: "gray",
    };
  });
}