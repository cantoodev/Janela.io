import { describe, expect, it } from "vitest";

import type { CareerStop } from "./types";
import { compareCareers } from "./compare";

function createStop(clubId: string): CareerStop {
  return {
    clubId,
    clubName: clubId,
    lat: 0,
    lng: 0,
    startYear: 2020,
    endYear: 2021,
  };
}

describe("compareCareers", () => {
  it("returns green when the club is in the same position", () => {
    const guessCareer = [
      createStop("clube-a"),
      createStop("clube-b"),
      createStop("clube-c"),
    ];

    const targetCareer = [
      createStop("clube-a"),
      createStop("clube-x"),
      createStop("clube-c"),
    ];

    expect(compareCareers(guessCareer, targetCareer)).toEqual([
      {
        clubId: "clube-a",
        position: 0,
        status: "green",
      },
      {
        clubId: "clube-b",
        position: 1,
        status: "gray",
      },
      {
        clubId: "clube-c",
        position: 2,
        status: "green",
      },
    ]);
  });

  it("returns yellow when the club exists in another position", () => {
    const guessCareer = [
      createStop("clube-b"),
      createStop("clube-a"),
      createStop("clube-c"),
    ];

    const targetCareer = [
      createStop("clube-a"),
      createStop("clube-b"),
      createStop("clube-c"),
    ];

    expect(compareCareers(guessCareer, targetCareer)).toEqual([
      {
        clubId: "clube-b",
        position: 0,
        status: "yellow",
      },
      {
        clubId: "clube-a",
        position: 1,
        status: "yellow",
      },
      {
        clubId: "clube-c",
        position: 2,
        status: "green",
      },
    ]);
  });

  it("returns gray when the club does not exist in the target career", () => {
    const guessCareer = [
      createStop("clube-x"),
      createStop("clube-y"),
      createStop("clube-z"),
    ];

    const targetCareer = [
      createStop("clube-a"),
      createStop("clube-b"),
      createStop("clube-c"),
    ];

    expect(compareCareers(guessCareer, targetCareer)).toEqual([
      {
        clubId: "clube-x",
        position: 0,
        status: "gray",
      },
      {
        clubId: "clube-y",
        position: 1,
        status: "gray",
      },
      {
        clubId: "clube-z",
        position: 2,
        status: "gray",
      },
    ]);
  });

  it("handles careers with different lengths", () => {
    const guessCareer = [
      createStop("clube-a"),
      createStop("clube-b"),
      createStop("clube-c"),
      createStop("clube-d"),
    ];

    const targetCareer = [
      createStop("clube-a"),
      createStop("clube-b"),
      createStop("clube-c"),
    ];

    expect(compareCareers(guessCareer, targetCareer)).toEqual([
      {
        clubId: "clube-a",
        position: 0,
        status: "green",
      },
      {
        clubId: "clube-b",
        position: 1,
        status: "green",
      },
      {
        clubId: "clube-c",
        position: 2,
        status: "green",
      },
      {
        clubId: "clube-d",
        position: 3,
        status: "gray",
      },
    ]);
  });

  it("treats repeated clubs as separate career stops", () => {
    const guessCareer = [
      createStop("clube-a"),
      createStop("clube-b"),
      createStop("clube-a"),
    ];

    const targetCareer = [
      createStop("clube-a"),
      createStop("clube-a"),
      createStop("clube-b"),
    ];

    expect(compareCareers(guessCareer, targetCareer)).toEqual([
      {
        clubId: "clube-a",
        position: 0,
        status: "green",
      },
      {
        clubId: "clube-b",
        position: 1,
        status: "yellow",
      },
      {
        clubId: "clube-a",
        position: 2,
        status: "yellow",
      },
    ]);
  });
});