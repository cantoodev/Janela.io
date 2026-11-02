import { describe, expect, it } from "vitest";

import type { Player } from "./game/types";
import {
  createPlayerSearch,
  searchPlayers,
} from "./search";

const players: Player[] = [
  {
    id: "jose-silva",
    name: "José Silva",
    aliases: ["Zé Silva", "Ze"],
    nationality: "Brasil",
    position: "Meia",
    fame: 0.7,
    career: [
      {
        clubId: "clube-a",
        clubName: "Clube A",
        lat: 0,
        lng: 0,
        startYear: 2010,
        endYear: 2012,
      },
      {
        clubId: "clube-b",
        clubName: "Clube B",
        lat: 1,
        lng: 1,
        startYear: 2012,
        endYear: 2015,
      },
      {
        clubId: "clube-c",
        clubName: "Clube C",
        lat: 2,
        lng: 2,
        startYear: 2015,
        endYear: null,
      },
    ],
  },
  {
    id: "andre-moraes",
    name: "André Moraes",
    aliases: ["Dedé Moraes", "Andre"],
    nationality: "Brasil",
    position: "Volante",
    fame: 0.5,
    career: [
      {
        clubId: "clube-d",
        clubName: "Clube D",
        lat: 0,
        lng: 0,
        startYear: 2011,
        endYear: 2014,
      },
      {
        clubId: "clube-e",
        clubName: "Clube E",
        lat: 1,
        lng: 1,
        startYear: 2014,
        endYear: 2018,
      },
      {
        clubId: "clube-f",
        clubName: "Clube F",
        lat: 2,
        lng: 2,
        startYear: 2018,
        endYear: null,
      },
    ],
  },
];

describe("searchPlayers", () => {
  const search = createPlayerSearch(players);

  it("finds a player ignoring accents", () => {
    const results = searchPlayers(search, "Jose Silva");

    expect(results[0]?.player.id).toBe("jose-silva");
  });

  it("finds a player ignoring letter case", () => {
    const results = searchPlayers(search, "ANDRE MORAES");

    expect(results[0]?.player.id).toBe("andre-moraes");
  });

  it("finds a player by alias", () => {
    const results = searchPlayers(search, "Dede Moraes");

    expect(results[0]?.player.id).toBe("andre-moraes");
  });

  it("finds a player with a small typing error", () => {
    const results = searchPlayers(search, "Jose Silba");

    expect(results[0]?.player.id).toBe("jose-silva");
  });

  it("returns an empty list for very short queries", () => {
    expect(searchPlayers(search, "a")).toEqual([]);
  });

it("respects the result limit", () => {
  const extendedPlayers: Player[] = [
    ...players,
    {
      ...players[1],
      id: "andre-souza",
      name: "André Souza",
      aliases: ["Andre Souza"],
    },
  ];

  const extendedSearch = createPlayerSearch(extendedPlayers);
  const results = searchPlayers(extendedSearch, "Andre", 1);

  expect(results).toHaveLength(1);
});
});