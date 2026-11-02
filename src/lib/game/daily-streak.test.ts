import {
  describe,
  expect,
  it,
} from "vitest";

import {
  getProjectedDailyStreak,
} from "./daily-streak";

describe(
  "getProjectedDailyStreak",
  () => {
    it(
      "começa em 1 quando não há histórico",
      () => {
        expect(
          getProjectedDailyStreak({
            completedDateKeys:
              [],
            currentDateKey:
              "2026-10-30",
          }),
        ).toBe(1);
      },
    );

    it(
      "continua a sequência de ontem",
      () => {
        expect(
          getProjectedDailyStreak({
            completedDateKeys: [
              "2026-10-29",
              "2026-10-28",
              "2026-10-27",
            ],
            currentDateKey:
              "2026-10-30",
          }),
        ).toBe(4);
      },
    );

    it(
      "mantém o streak consolidado quando hoje já foi concluído",
      () => {
        expect(
          getProjectedDailyStreak({
            completedDateKeys: [
              "2026-10-30",
              "2026-10-29",
              "2026-10-28",
            ],
            currentDateKey:
              "2026-10-30",
          }),
        ).toBe(3);
      },
    );

    it(
      "reinicia em 1 quando houve uma pausa",
      () => {
        expect(
          getProjectedDailyStreak({
            completedDateKeys: [
              "2026-10-27",
              "2026-10-26",
            ],
            currentDateKey:
              "2026-10-30",
          }),
        ).toBe(1);
      },
    );

    it(
      "ignora datas duplicadas",
      () => {
        expect(
          getProjectedDailyStreak({
            completedDateKeys: [
              "2026-10-29",
              "2026-10-29",
              "2026-10-28",
            ],
            currentDateKey:
              "2026-10-30",
          }),
        ).toBe(3);
      },
    );

    it(
      "ignora datas futuras",
      () => {
        expect(
          getProjectedDailyStreak({
            completedDateKeys: [
              "2026-11-01",
              "2026-10-29",
            ],
            currentDateKey:
              "2026-10-30",
          }),
        ).toBe(2);
      },
    );

    it(
      "rejeita a data atual inválida",
      () => {
        expect(() =>
          getProjectedDailyStreak({
            completedDateKeys:
              [],
            currentDateKey:
              "2026-02-31",
          }),
        ).toThrow(
          "Data atual inválida para cálculo de streak.",
        );
      },
    );
  },
);