import {
  describe,
  expect,
  it,
} from "vitest";

import playersData from "../../data/players.json";
import {
  careerStopSchema,
  playerSchema,
  playersSchema,
} from "./schema";

describe(
  "careerStopSchema",
  () => {
    it(
      "accepts a valid career stop",
      () => {
        const result =
          careerStopSchema.safeParse({
            clubId: "q7156",
            clubName:
              "Futbol Club Barcelona",
            lat: 41.380833333,
            lng: 2.122777777,
            startYear: 2013,
            endYear: 2017,
          });

        expect(
          result.success,
        ).toBe(true);
      },
    );

    it(
      "rejects an end year before the start year",
      () => {
        const result =
          careerStopSchema.safeParse({
            clubId: "q7156",
            clubName:
              "Futbol Club Barcelona",
            lat: 41.380833333,
            lng: 2.122777777,
            startYear: 2017,
            endYear: 2013,
          });

        expect(
          result.success,
        ).toBe(false);
      },
    );
  },
);

describe(
  "playerSchema",
  () => {
    it(
      "rejects a player with fewer than three career stops",
      () => {
        const result =
          playerSchema.safeParse({
            id: "jogador-teste",
            name:
              "Jogador Teste",
            aliases: [],
            nationality:
              "Brasil",
            position:
              "Atacante",
            fame: 0.5,
            career: [
              {
                clubId:
                  "clube-a",
                clubName:
                  "Clube A",
                lat: -23.5,
                lng: -46.6,
                startYear:
                  2010,
                endYear:
                  2012,
              },
              {
                clubId:
                  "clube-b",
                clubName:
                  "Clube B",
                lat: 40.4,
                lng: -3.7,
                startYear:
                  2012,
                endYear:
                  2014,
              },
            ],
          });

        expect(
          result.success,
        ).toBe(false);
      },
    );

    it(
      "rejects fame outside the 0 to 1 range",
      () => {
        const result =
          playerSchema.safeParse({
            id: "jogador-teste",
            name:
              "Jogador Teste",
            aliases: [],
            nationality:
              "Brasil",
            position:
              "Atacante",
            fame: 1.5,
            career: [
              {
                clubId:
                  "clube-a",
                clubName:
                  "Clube A",
                lat: -23.5,
                lng: -46.6,
                startYear:
                  2010,
                endYear:
                  2012,
              },
              {
                clubId:
                  "clube-b",
                clubName:
                  "Clube B",
                lat: 40.4,
                lng: -3.7,
                startYear:
                  2012,
                endYear:
                  2014,
              },
              {
                clubId:
                  "clube-c",
                clubName:
                  "Clube C",
                lat: 48.8,
                lng: 2.3,
                startYear:
                  2014,
                endYear:
                  null,
              },
            ],
          });

        expect(
          result.success,
        ).toBe(false);
      },
    );
  },
);

describe(
  "players.json",
  () => {
    it(
      "validates the complete player dataset",
      () => {
        const result =
          playersSchema.safeParse(
            playersData,
          );

        expect(
          result.success,
        ).toBe(true);
      },
    );

    it(
      "contains at least twenty curated players",
      () => {
        const players =
          playersSchema.parse(
            playersData,
          );

        expect(
          players.length,
        ).toBeGreaterThanOrEqual(
          20,
        );
      },
    );
  },
);