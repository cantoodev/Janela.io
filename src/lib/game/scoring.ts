const BASE_SCORE_BY_ATTEMPT = {
  1: 1000,
  2: 800,
  3: 600,
  4: 400,
  5: 250,
  6: 100,
} as const;

export type SuccessfulAttempt = keyof typeof BASE_SCORE_BY_ATTEMPT;

export type ScoreInput = {
  attempt: SuccessfulAttempt | null;
  fame: number;
  streak: number;
};

function assertValidFame(fame: number): void {
  if (!Number.isFinite(fame) || fame < 0 || fame > 1) {
    throw new RangeError("fame must be between 0 and 1.");
  }
}

function assertValidStreak(streak: number): void {
  if (!Number.isInteger(streak) || streak < 1) {
    throw new RangeError("streak must be an integer greater than or equal to 1.");
  }
}

export function getBaseScore(attempt: SuccessfulAttempt | null): number {
  if (attempt === null) {
    return 0;
  }

  return BASE_SCORE_BY_ATTEMPT[attempt];
}

export function getDifficultyMultiplier(fame: number): number {
  assertValidFame(fame);

  return 1 + 0.5 * (1 - fame);
}

export function getStreakBonus(streak: number): number {
  assertValidStreak(streak);

  return Math.min(0.05 * (streak - 1), 0.5);
}

export function calculateScore({
  attempt,
  fame,
  streak,
}: ScoreInput): number {
  assertValidFame(fame);
  assertValidStreak(streak);

  const baseScore = getBaseScore(attempt);

  if (baseScore === 0) {
    return 0;
  }

  const difficulty = getDifficultyMultiplier(fame);
  const streakBonus = getStreakBonus(streak);

  return Math.round(baseScore * difficulty * (1 + streakBonus));
}