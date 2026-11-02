import {
  describe,
  expect,
  it,
} from "vitest";

import {
  createShareText,
} from "./share";

describe(
  "createShareText",
  () => {
    it(
      "creates the share text for a win",
      () => {
        const result =
          createShareText({
            edition:
              123,
            won:
              true,
            attemptsUsed:
              3,
            maxAttempts:
              6,
            score:
              600,
            streak:
              5,
            url:
              "https://example.com",
          });

        expect(
          result,
        ).toBe(
          [
            "Janela.io #123 ⚽ 3/6 · 600 pts",
            "🔥 Streak: 5",
            "https://example.com",
          ].join(
            "\n",
          ),
        );
      },
    );

    it(
      "uses X when the player loses",
      () => {
        const result =
          createShareText({
            edition:
              24,
            won:
              false,
            attemptsUsed:
              6,
            maxAttempts:
              6,
            score:
              0,
            streak:
              1,
            url:
              "https://example.com",
          });

        expect(
          result,
        ).toBe(
          [
            "Janela.io #24 ⚽ X/6 · 0 pts",
            "🔥 Streak: 1",
            "https://example.com",
          ].join(
            "\n",
          ),
        );
      },
    );
  },
);