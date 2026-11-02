import { APP_NAME } from "../../config/app";

export type ShareResultInput = {
  edition: number;
  won: boolean;
  attemptsUsed: number;
  maxAttempts: number;
  score: number;
  streak: number;
  url: string;
};

export function createShareText({
  edition,
  won,
  attemptsUsed,
  maxAttempts,
  score,
  streak,
  url,
}: ShareResultInput): string {
  const attemptResult = won
    ? `${attemptsUsed}/${maxAttempts}`
    : `X/${maxAttempts}`;

  return [
    `${APP_NAME} #${edition} ⚽ ${attemptResult} · ${score} pts`,
    `🔥 Streak: ${streak}`,
    url,
  ].join("\n");
}