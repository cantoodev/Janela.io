import { describe, expect, it } from "vitest";

import {
  createDailyOrder,
  getDailySelection,
  getDateKey,
  getDaysSinceLaunch,
} from "./daily";

describe("getDateKey", () => {
  it("returns the date in the Sao Paulo time zone", () => {
    const date = new Date("2026-10-31T02:30:00.000Z");

    expect(getDateKey(date)).toBe("2026-10-30");
  });

  it("changes the date after midnight in Sao Paulo", () => {
    const date = new Date("2026-10-31T03:30:00.000Z");

    expect(getDateKey(date)).toBe("2026-10-31");
  });
});

describe("getDaysSinceLaunch", () => {
  it("returns zero on launch day", () => {
    expect(getDaysSinceLaunch("2026-01-01", "2026-01-01")).toBe(0);
  });

  it("counts consecutive days", () => {
    expect(getDaysSinceLaunch("2026-01-02", "2026-01-01")).toBe(1);
  });

  it("rejects dates before launch", () => {
    expect(() =>
      getDaysSinceLaunch("2025-12-31", "2026-01-01"),
    ).toThrow(RangeError);
  });
});

describe("createDailyOrder", () => {
  it("returns a deterministic order for the same seed", () => {
    expect(createDailyOrder(10, 1234)).toEqual(createDailyOrder(10, 1234));
  });

  it("contains every player index exactly once", () => {
    const order = createDailyOrder(10, 1234);

    expect([...order].sort((a, b) => a - b)).toEqual([
      0, 1, 2, 3, 4, 5, 6, 7, 8, 9,
    ]);
  });

  it("rejects an empty player list", () => {
    expect(() => createDailyOrder(0)).toThrow(RangeError);
  });
});

describe("getDailySelection", () => {
  const launchDateKey = "2026-01-01";
  const totalPlayers = 5;
  const seed = 1234;

  it("returns the same player for the same date", () => {
    const date = new Date("2026-01-03T15:00:00.000Z");

    const first = getDailySelection({
      date,
      launchDateKey,
      totalPlayers,
      seed,
    });

    const second = getDailySelection({
      date,
      launchDateKey,
      totalPlayers,
      seed,
    });

    expect(first).toEqual(second);
  });

  it("returns different players on consecutive dates within the same cycle", () => {
    const first = getDailySelection({
      date: new Date("2026-01-01T15:00:00.000Z"),
      launchDateKey,
      totalPlayers,
      seed,
    });

    const second = getDailySelection({
      date: new Date("2026-01-02T15:00:00.000Z"),
      launchDateKey,
      totalPlayers,
      seed,
    });

    expect(first.playerIndex).not.toBe(second.playerIndex);
  });

  it("does not repeat players during a complete cycle", () => {
    const selections = Array.from({ length: totalPlayers }, (_, index) =>
      getDailySelection({
        date: new Date(
          Date.UTC(2026, 0, index + 1, 15, 0, 0),
        ),
        launchDateKey,
        totalPlayers,
        seed,
      }).playerIndex,
    );

    expect(new Set(selections).size).toBe(totalPlayers);
  });

  it("restarts the fixed order after a complete cycle", () => {
    const firstDay = getDailySelection({
      date: new Date("2026-01-01T15:00:00.000Z"),
      launchDateKey,
      totalPlayers,
      seed,
    });

    const nextCycle = getDailySelection({
      date: new Date("2026-01-06T15:00:00.000Z"),
      launchDateKey,
      totalPlayers,
      seed,
    });

    expect(nextCycle.playerIndex).toBe(firstDay.playerIndex);
  });

  it("increments the edition number from one", () => {
    const selection = getDailySelection({
      date: new Date("2026-01-03T15:00:00.000Z"),
      launchDateKey,
      totalPlayers,
      seed,
    });

    expect(selection.edition).toBe(3);
  });
});