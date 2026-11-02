import {
  describe,
  expect,
  it,
} from "vitest";

import {
  getDailyAvailableClues,
} from "./daily-clues";

describe(
  "getDailyAvailableClues",
  () => {
    it(
      "mantém clubes ocultos nas quatro primeiras tentativas",
      () => {
        for (
          const attempt of [
            1,
            2,
            3,
            4,
          ] as const
        ) {
          expect(
            getDailyAvailableClues(
              attempt,
            ),
          ).not.toContain(
            "clubs",
          );
        }
      },
    );

    it(
      "libera clubes somente na quinta tentativa",
      () => {
        expect(
          getDailyAvailableClues(
            5,
          ),
        ).toEqual([
          "route",
          "debut-decade",
          "position",
          "nationality",
          "clubs",
        ]);
      },
    );

    it(
      "libera os anos somente na sexta tentativa",
      () => {
        expect(
          getDailyAvailableClues(
            5,
          ),
        ).not.toContain(
          "years",
        );

        expect(
          getDailyAvailableClues(
            6,
          ),
        ).toEqual([
          "route",
          "debut-decade",
          "position",
          "nationality",
          "clubs",
          "years",
        ]);
      },
    );

    it(
      "mantém a progressão acumulativa das pistas",
      () => {
        const attempts = [
          1,
          2,
          3,
          4,
          5,
          6,
        ] as const;

        for (
          let index = 1;
          index <
          attempts.length;
          index += 1
        ) {
          const previousAttempt =
            attempts[
              index - 1
            ];

          const currentAttempt =
            attempts[
              index
            ];

          if (
            previousAttempt ===
              undefined ||
            currentAttempt ===
              undefined
          ) {
            continue;
          }

          const previous =
            getDailyAvailableClues(
              previousAttempt,
            );

          const current =
            getDailyAvailableClues(
              currentAttempt,
            );

          for (
            const clue of previous
          ) {
            expect(
              current,
            ).toContain(
              clue,
            );
          }
        }
      },
    );
  },
);
