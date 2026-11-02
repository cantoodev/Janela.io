import {
  describe,
  expect,
  it,
} from "vitest";

import {
  getModePlayerIndex,
} from "./mode-selection";

describe(
  "getModePlayerIndex",
  () => {
    it(
      "é determinístico",
      () => {
        const first =
          getModePlayerIndex({
            seed:
              "run-123",
            roundNumber: 1,
            totalPlayers: 30,
          });

        const second =
          getModePlayerIndex({
            seed:
              "run-123",
            roundNumber: 1,
            totalPlayers: 30,
          });

        expect(
          second,
        ).toBe(
          first,
        );
      },
    );

    it(
      "mantém o índice dentro dos limites",
      () => {
        for (
          let round = 1;
          round <= 100;
          round += 1
        ) {
          const result =
            getModePlayerIndex({
              seed:
                "run-abc",
              roundNumber:
                round,
              totalPlayers: 30,
            });

          expect(
            result,
          ).toBeGreaterThanOrEqual(
            0,
          );

          expect(
            result,
          ).toBeLessThan(
            30,
          );
        }
      },
    );

    it(
      "não repete jogadores durante o primeiro ciclo",
      () => {
        const indexes =
          Array.from(
            {
              length: 30,
            },
            (
              _,
              index,
            ) =>
              getModePlayerIndex(
                {
                  seed:
                    "survival-run",
                  roundNumber:
                    index + 1,
                  totalPlayers:
                    30,
                },
              ),
          );

        expect(
          new Set(
            indexes,
          ).size,
        ).toBe(30);
      },
    );

    it(
      "inicia um novo ciclo depois de todos os jogadores",
      () => {
        const result =
          getModePlayerIndex({
            seed:
              "survival-run",
            roundNumber: 31,
            totalPlayers: 30,
          });

        expect(
          result,
        ).toBeGreaterThanOrEqual(
          0,
        );

        expect(
          result,
        ).toBeLessThan(
          30,
        );
      },
    );

    it(
      "rejeita total inválido",
      () => {
        expect(() =>
          getModePlayerIndex({
            seed: "x",
            roundNumber: 1,
            totalPlayers: 0,
          }),
        ).toThrow(
          "Quantidade de jogadores inválida.",
        );
      },
    );

    it(
      "rejeita rodada inválida",
      () => {
        expect(() =>
          getModePlayerIndex({
            seed: "x",
            roundNumber: 0,
            totalPlayers: 30,
          }),
        ).toThrow(
          "Número da rodada inválido.",
        );
      },
    );
  },
);