import {
  describe,
  expect,
  it,
} from "vitest";

import {
  getRevealedDailyRefs,
} from "./explore-daily";

describe(
  "explore daily archive",
  () => {
    it(
      "does not reveal the current challenge",
      () => {
        const refs =
          getRevealedDailyRefs({
            now:
              new Date(
                "2026-11-02T15:00:00Z",
              ),
            totalPlayers:
              300,
          });

        expect(
          refs,
        ).toEqual(
          [],
        );
      },
    );

    it(
      "reveals yesterday after the date changes in Sao Paulo",
      () => {
        const refs =
          getRevealedDailyRefs({
            now:
              new Date(
                "2026-11-03T15:00:00Z",
              ),
            totalPlayers:
              300,
          });

        expect(
          refs,
        ).toHaveLength(
          1,
        );

        expect(
          refs[0]?.edition,
        ).toBe(
          1,
        );

        expect(
          refs[0]?.dateKey,
        ).toBe(
          "2026-11-02",
        );
      },
    );

    it(
      "never uses players outside the frozen Daily pool",
      () => {
        const refs =
          getRevealedDailyRefs({
            now:
              new Date(
                "2027-02-01T15:00:00Z",
              ),
            totalPlayers:
              300,
          });

        expect(
          refs.length,
        ).toBeGreaterThan(
          30,
        );

        for (
          const ref of refs
        ) {
          expect(
            ref.playerIndex,
          ).toBeLessThan(
            30,
          );
        }
      },
    );
  },
);
