import {
  describe,
  expect,
  it,
} from "vitest";

import type {
  HistoryEntry,
  StatsStorageState,
} from "../storage";
import {
  getNextStreak,
  recordCompletedGame,
} from "./streak";

describe("getNextStreak", () => {
  it("starts at one when there is no previous game", () => {
    expect(
      getNextStreak({
        currentStreak: 0,
        lastPlayedDateKey: null,
        currentDateKey: "2026-10-30",
      }),
    ).toBe(1);
  });

  it("increments on consecutive days", () => {
    expect(
      getNextStreak({
        currentStreak: 4,
        lastPlayedDateKey: "2026-10-29",
        currentDateKey: "2026-10-30",
      }),
    ).toBe(5);
  });

  it("keeps the streak unchanged on the same day", () => {
    expect(
      getNextStreak({
        currentStreak: 5,
        lastPlayedDateKey: "2026-10-30",
        currentDateKey: "2026-10-30",
      }),
    ).toBe(5);
  });

  it("resets to one when a day is skipped", () => {
    expect(
      getNextStreak({
        currentStreak: 7,
        lastPlayedDateKey: "2026-10-28",
        currentDateKey: "2026-10-30",
      }),
    ).toBe(1);
  });

  it("rejects invalid streak values", () => {
    expect(() =>
      getNextStreak({
        currentStreak: -1,
        lastPlayedDateKey: null,
        currentDateKey: "2026-10-30",
      }),
    ).toThrow(RangeError);
  });
});

describe("recordCompletedGame", () => {
  const emptyStats: StatsStorageState = {
    version: 1,
    streak: 0,
    lastPlayedDateKey: null,
    history: [],
  };

  const firstEntry: HistoryEntry = {
    dateKey: "2026-10-30",
    edition: 1,
    won: true,
    attemptsUsed: 3,
    score: 700,
  };

  it("records the first completed game", () => {
    const result =
      recordCompletedGame({
        stats: emptyStats,
        entry: firstEntry,
      });

    expect(result.streak).toBe(1);

    expect(
      result.lastPlayedDateKey,
    ).toBe("2026-10-30");

    expect(result.history).toEqual([
      firstEntry,
    ]);
  });

  it("increments the streak on the next day", () => {
    const existingStats =
      recordCompletedGame({
        stats: emptyStats,
        entry: firstEntry,
      });

    const secondEntry: HistoryEntry = {
      dateKey: "2026-10-31",
      edition: 2,
      won: false,
      attemptsUsed: 6,
      score: 0,
    };

    const result =
      recordCompletedGame({
        stats: existingStats,
        entry: secondEntry,
      });

    expect(result.streak).toBe(2);
    expect(result.history).toHaveLength(2);
  });

  it("does not duplicate the same daily game", () => {
    const existingStats =
      recordCompletedGame({
        stats: emptyStats,
        entry: firstEntry,
      });

    const result =
      recordCompletedGame({
        stats: existingStats,
        entry: firstEntry,
      });

    expect(result).toBe(existingStats);
    expect(result.history).toHaveLength(1);
    expect(result.streak).toBe(1);
  });

  it("resets the streak after skipping a day", () => {
    const existingStats: StatsStorageState = {
      version: 1,
      streak: 5,
      lastPlayedDateKey: "2026-10-28",
      history: [],
    };

    const result =
      recordCompletedGame({
        stats: existingStats,
        entry: firstEntry,
      });

    expect(result.streak).toBe(1);
  });
});