import { describe, expect, it } from "vitest";

import {
  calculateScore,
  getBaseScore,
  getDifficultyMultiplier,
  getStreakBonus,
} from "./scoring";

describe("getBaseScore", () => {
  it.each([
    [1, 1000],
    [2, 800],
    [3, 600],
    [4, 400],
    [5, 250],
    [6, 100],
  ] as const)("returns %i points for attempt %i", (attempt, expected) => {
    expect(getBaseScore(attempt)).toBe(expected);
  });

  it("returns zero when the player does not guess correctly", () => {
    expect(getBaseScore(null)).toBe(0);
  });
});

describe("getDifficultyMultiplier", () => {
  it("returns 1 for maximum fame", () => {
    expect(getDifficultyMultiplier(1)).toBe(1);
  });

  it("returns 1.5 for minimum fame", () => {
    expect(getDifficultyMultiplier(0)).toBe(1.5);
  });

  it("returns 1.25 for fame 0.5", () => {
    expect(getDifficultyMultiplier(0.5)).toBe(1.25);
  });

  it("rejects fame below zero", () => {
    expect(() => getDifficultyMultiplier(-0.01)).toThrow(RangeError);
  });

  it("rejects fame above one", () => {
    expect(() => getDifficultyMultiplier(1.01)).toThrow(RangeError);
  });
});

describe("getStreakBonus", () => {
  it("returns zero for streak 1", () => {
    expect(getStreakBonus(1)).toBe(0);
  });

  it("returns 5 percent for streak 2", () => {
    expect(getStreakBonus(2)).toBeCloseTo(0.05);
  });

  it("returns 45 percent for streak 10", () => {
    expect(getStreakBonus(10)).toBeCloseTo(0.45);
  });

  it("caps the bonus at 50 percent for streak 11", () => {
    expect(getStreakBonus(11)).toBeCloseTo(0.5);
  });

  it("keeps the bonus capped for long streaks", () => {
    expect(getStreakBonus(30)).toBeCloseTo(0.5);
  });

  it("rejects streak zero", () => {
    expect(() => getStreakBonus(0)).toThrow(RangeError);
  });

  it("rejects non-integer streaks", () => {
    expect(() => getStreakBonus(1.5)).toThrow(RangeError);
  });
});

describe("calculateScore", () => {
  it("calculates a first-attempt score for a famous player", () => {
    expect(
      calculateScore({
        attempt: 1,
        fame: 1,
        streak: 1,
      }),
    ).toBe(1000);
  });

  it("calculates a first-attempt score for a low-fame player", () => {
    expect(
      calculateScore({
        attempt: 1,
        fame: 0,
        streak: 1,
      }),
    ).toBe(1500);
  });

  it("applies the streak multiplier", () => {
    expect(
      calculateScore({
        attempt: 1,
        fame: 1,
        streak: 11,
      }),
    ).toBe(1500);
  });

  it("reaches the theoretical maximum score", () => {
    expect(
      calculateScore({
        attempt: 1,
        fame: 0,
        streak: 11,
      }),
    ).toBe(2250);
  });

  it("returns zero when the player does not guess correctly", () => {
    expect(
      calculateScore({
        attempt: null,
        fame: 0,
        streak: 30,
      }),
    ).toBe(0);
  });

  it("rounds the final score to the nearest integer", () => {
    expect(
      calculateScore({
        attempt: 5,
        fame: 0.33,
        streak: 2,
      }),
    ).toBe(350);
  });
});