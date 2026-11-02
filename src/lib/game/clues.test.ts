import { describe, expect, it } from "vitest";

import {
  getAvailableClues,
  getDebutDecade,
  isClueAvailable,
} from "./clues";

describe("getAvailableClues", () => {
  it("shows only the route on attempt 1", () => {
    expect(getAvailableClues(1)).toEqual(["route"]);
  });

  it("adds club names on attempt 2", () => {
    expect(getAvailableClues(2)).toEqual([
      "route",
      "clubs",
    ]);
  });

  it("adds years on attempt 3", () => {
    expect(getAvailableClues(3)).toEqual([
      "route",
      "clubs",
      "years",
    ]);
  });

  it("adds nationality on attempt 4", () => {
    expect(getAvailableClues(4)).toContain("nationality");
  });

  it("adds position on attempt 5", () => {
    expect(getAvailableClues(5)).toContain("position");
  });

  it("unlocks every clue on attempt 6", () => {
    expect(getAvailableClues(6)).toEqual([
      "route",
      "clubs",
      "years",
      "nationality",
      "position",
      "debut-decade",
    ]);
  });
});

describe("isClueAvailable", () => {
  it("returns false before a clue is unlocked", () => {
    expect(isClueAvailable(2, "nationality")).toBe(false);
  });

  it("returns true after a clue is unlocked", () => {
    expect(isClueAvailable(4, "nationality")).toBe(true);
  });
});

describe("getDebutDecade", () => {
  it("returns the correct decade", () => {
    expect(getDebutDecade(2007)).toBe(2000);
    expect(getDebutDecade(1999)).toBe(1990);
    expect(getDebutDecade(2010)).toBe(2010);
  });

  it("rejects invalid years", () => {
    expect(() => getDebutDecade(1799)).toThrow(RangeError);
    expect(() => getDebutDecade(2020.5)).toThrow(RangeError);
  });
});