import {
  describe,
  expect,
  it,
} from "vitest";

import {
  applyDifficultyScore,
  filterPlayersByDifficulty,
  getAvailableCluesForDifficulty,
  getDifficultyPoolSize,
  shouldRevealClubOnMap,
} from "./difficulty";
import type {
  Player,
} from "./types";

function makePlayer(
  index:
    number,
  fame:
    number,
): Player {
  return {
    id:
      `player-${index}`,
    name:
      `Player ${index}`,
    aliases:
      [],
    nationality:
      "Brasil",
    position:
      "Meia",
    fame,
    career: [
      {
        clubId:
          `club-${index}-1`,
        clubName:
          "Clube 1",
        lat: 0,
        lng: 0,
        startYear:
          2000,
        endYear:
          2002,
      },
      {
        clubId:
          `club-${index}-2`,
        clubName:
          "Clube 2",
        lat: 1,
        lng: 1,
        startYear:
          2002,
        endYear:
          2004,
      },
      {
        clubId:
          `club-${index}-3`,
        clubName:
          "Clube 3",
        lat: 2,
        lng: 2,
        startYear:
          2004,
        endYear:
          2006,
      },
    ],
  };
}

describe(
  "difficulty",
  () => {
    it(
      "cria pools progressivos para 300 jogadores",
      () => {
        expect(
          getDifficultyPoolSize({
            totalPlayers:
              300,
            difficulty:
              "easy",
          }),
        ).toBe(
          81,
        );

        expect(
          getDifficultyPoolSize({
            totalPlayers:
              300,
            difficulty:
              "medium",
          }),
        ).toBe(
          180,
        );

        expect(
          getDifficultyPoolSize({
            totalPlayers:
              300,
            difficulty:
              "hard",
          }),
        ).toBe(
          300,
        );
      },
    );

    it(
      "mantém fácil dentro de médio e médio dentro de difícil",
      () => {
        const players =
          Array.from(
            {
              length:
                300,
            },
            (
              _,
              index,
            ) =>
              makePlayer(
                index,
                (
                  300 -
                  index
                ) /
                  300,
              ),
          );

        const easy =
          filterPlayersByDifficulty(
            players,
            "easy",
          );

        const medium =
          filterPlayersByDifficulty(
            players,
            "medium",
          );

        const hard =
          filterPlayersByDifficulty(
            players,
            "hard",
          );

        const mediumIds =
          new Set(
            medium.map(
              (player) =>
                player.id,
            ),
          );

        const hardIds =
          new Set(
            hard.map(
              (player) =>
                player.id,
            ),
          );

        expect(
          easy.every(
            (player) =>
              mediumIds.has(
                player.id,
              ),
          ),
        ).toBe(
          true,
        );

        expect(
          medium.every(
            (player) =>
              hardIds.has(
                player.id,
              ),
          ),
        ).toBe(
          true,
        );
      },
    );

    it(
      "prioriza maior fama",
      () => {
        const players = [
          makePlayer(
            1,
            0.1,
          ),
          makePlayer(
            2,
            0.95,
          ),
          makePlayer(
            3,
            0.5,
          ),
          makePlayer(
            4,
            0.8,
          ),
          makePlayer(
            5,
            0.7,
          ),
          makePlayer(
            6,
            0.6,
          ),
          makePlayer(
            7,
            0.4,
          ),
          makePlayer(
            8,
            0.3,
          ),
          makePlayer(
            9,
            0.2,
          ),
          makePlayer(
            10,
            0.15,
          ),
        ];

        const easy =
          filterPlayersByDifficulty(
            players,
            "easy",
          );

        expect(
          easy[0]?.id,
        ).toBe(
          "player-2",
        );

        expect(
          easy,
        ).toHaveLength(
          6,
        );
      },
    );

    it(
      "antecipa as pistas no fácil",
      () => {
        expect(
          getAvailableCluesForDifficulty({
            difficulty:
              "easy",
            attempt: 1,
          }),
        ).toEqual([
          "route",
          "debut-decade",
        ]);

        expect(
          getAvailableCluesForDifficulty({
            difficulty:
              "easy",
            attempt: 4,
          }),
        ).toContain(
          "clubs",
        );

        expect(
          getAvailableCluesForDifficulty({
            difficulty:
              "easy",
            attempt: 5,
          }),
        ).toContain(
          "years",
        );
      },
    );

    it(
      "mantém a progressão atual no médio",
      () => {
        expect(
          getAvailableCluesForDifficulty({
            difficulty:
              "medium",
            attempt: 1,
          }),
        ).toEqual([
          "route",
        ]);

        expect(
          getAvailableCluesForDifficulty({
            difficulty:
              "medium",
            attempt: 5,
          }),
        ).toContain(
          "clubs",
        );

        expect(
          getAvailableCluesForDifficulty({
            difficulty:
              "medium",
            attempt: 6,
          }),
        ).toContain(
          "years",
        );
      },
    );

    it(
      "reduz as pistas no difícil",
      () => {
        expect(
          getAvailableCluesForDifficulty({
            difficulty:
              "hard",
            attempt: 2,
          }),
        ).toEqual([
          "route",
        ]);

        expect(
          getAvailableCluesForDifficulty({
            difficulty:
              "hard",
            attempt: 5,
          }),
        ).not.toContain(
          "clubs",
        );

        expect(
          getAvailableCluesForDifficulty({
            difficulty:
              "hard",
            attempt: 6,
          }),
        ).toContain(
          "clubs",
        );

        expect(
          getAvailableCluesForDifficulty({
            difficulty:
              "hard",
            attempt: 6,
          }),
        ).not.toContain(
          "years",
        );
      },
    );

    it(
      "controla a revelação do primeiro clube no mapa por dificuldade",
      () => {
        expect(
          shouldRevealClubOnMap({
            difficulty:
              "easy",
            index: 0,
            hasClubs: false,
          }),
        ).toBe(
          true,
        );

        expect(
          shouldRevealClubOnMap({
            difficulty:
              "medium",
            index: 0,
            hasClubs: false,
          }),
        ).toBe(
          true,
        );

        expect(
          shouldRevealClubOnMap({
            difficulty:
              "hard",
            index: 0,
            hasClubs: false,
          }),
        ).toBe(
          false,
        );
      },
    );

    it(
      "aplica multiplicadores de pontuação",
      () => {
        expect(
          applyDifficultyScore(
            800,
            "easy",
          ),
        ).toBe(
          480,
        );

        expect(
          applyDifficultyScore(
            800,
            "medium",
          ),
        ).toBe(
          800,
        );

        expect(
          applyDifficultyScore(
            800,
            "hard",
          ),
        ).toBe(
          1200,
        );
      },
    );

    it(
      "mantém zero em derrota",
      () => {
        expect(
          applyDifficultyScore(
            0,
            "hard",
          ),
        ).toBe(
          0,
        );
      },
    );

    it(
      "mostra todos os clubes no mapa desde o início no fácil",
      () => {
        expect(
          shouldRevealClubOnMap({
            difficulty:
              "easy",
            index: 0,
            hasClubs: false,
          }),
        ).toBe(
          true,
        );

        expect(
          shouldRevealClubOnMap({
            difficulty:
              "easy",
            index: 4,
            hasClubs: false,
          }),
        ).toBe(
          true,
        );
      },
    );

    it(
      "mantém o mapa progressivo no médio e anônimo no difícil",
      () => {
        expect(
          shouldRevealClubOnMap({
            difficulty:
              "medium",
            index: 0,
            hasClubs: false,
          }),
        ).toBe(
          true,
        );

        expect(
          shouldRevealClubOnMap({
            difficulty:
              "medium",
            index: 1,
            hasClubs: false,
          }),
        ).toBe(
          false,
        );

        expect(
          shouldRevealClubOnMap({
            difficulty:
              "hard",
            index: 0,
            hasClubs: false,
          }),
        ).toBe(
          false,
        );

        expect(
          shouldRevealClubOnMap({
            difficulty:
              "hard",
            index: 3,
            hasClubs: true,
          }),
        ).toBe(
          true,
        );
      },
    );
  },
);
