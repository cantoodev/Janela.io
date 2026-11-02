import {
  describe,
  expect,
  it,
} from "vitest";

import playersData from "../../data/players.json";
import {
  playersSchema,
} from "./schema";

const players =
  playersSchema.parse(
    playersData,
  );

describe(
  "player dataset quality",
  () => {
    it(
      "contains at least twenty curated players",
      () => {
        expect(
          players.length,
        ).toBeGreaterThanOrEqual(
          20,
        );
      },
    );

    it(
      "does not contain consecutive stops at the same club",
      () => {
        for (
          const player of players
        ) {
          for (
            let index = 1;
            index <
            player.career.length;
            index += 1
          ) {
            const previous =
              player.career[
                index - 1
              ];

            const current =
              player.career[
                index
              ];

            expect(
              previous,
            ).toBeDefined();

            expect(
              current,
            ).toBeDefined();

            if (
              previous ===
                undefined ||
              current ===
                undefined
            ) {
              continue;
            }

            expect(
              current.clubId,
              `${player.name}: ${previous.clubName} e ${current.clubName} aparecem consecutivamente.`,
            ).not.toBe(
              previous.clubId,
            );
          }
        }
      },
    );

    it(
      "does not contain exact duplicate career stops",
      () => {
        for (
          const player of players
        ) {
          const stops =
            new Set<string>();

          for (
            const stop of player.career
          ) {
            const key = [
              stop.clubId,
              stop.startYear,
              stop.endYear ??
                "",
              stop.lat,
              stop.lng,
            ].join("|");

            expect(
              stops.has(key),
              `${player.name}: parada duplicada em ${stop.clubName}.`,
            ).toBe(false);

            stops.add(key);
          }
        }
      },
    );

    it(
      "keeps career stops in chronological order",
      () => {
        for (
          const player of players
        ) {
          for (
            let index = 1;
            index <
            player.career.length;
            index += 1
          ) {
            const previous =
              player.career[
                index - 1
              ];

            const current =
              player.career[
                index
              ];

            if (
              previous ===
                undefined ||
              current ===
                undefined
            ) {
              continue;
            }

            expect(
              current.startYear,
              `${player.name}: ${current.clubName} aparece antes de ${previous.clubName}.`,
            ).toBeGreaterThanOrEqual(
              previous.startYear,
            );
          }
        }
      },
    );

    it(
      "uses finite non-zero map coordinates",
      () => {
        for (
          const player of players
        ) {
          for (
            const stop of player.career
          ) {
            expect(
              Number.isFinite(
                stop.lat,
              ),
            ).toBe(true);

            expect(
              Number.isFinite(
                stop.lng,
              ),
            ).toBe(true);

            expect(
              stop.lat === 0 &&
                stop.lng === 0,
              `${player.name}: ${stop.clubName} usa coordenadas 0,0.`,
            ).toBe(false);
          }
        }
      },
    );
  },
);