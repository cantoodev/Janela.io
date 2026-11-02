import Fuse from "fuse.js";

import type { Player } from "./game/types";

export type PlayerSearchResult = {
  player: Player;
  score: number;
};

function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

export function createPlayerSearch(players: Player[]): Fuse<Player> {
  return new Fuse(players, {
    keys: [
      {
        name: "name",
        weight: 0.8,
        getFn: (player) => normalizeSearchText(player.name),
      },
      {
        name: "aliases",
        weight: 0.2,
        getFn: (player) =>
          player.aliases.map((alias) => normalizeSearchText(alias)),
      },
    ],
    includeScore: true,
    threshold: 0.35,
    ignoreLocation: true,
    minMatchCharLength: 2,
  });
}

export function searchPlayers(
  search: Fuse<Player>,
  query: string,
  limit = 8,
): PlayerSearchResult[] {
  const normalizedQuery = normalizeSearchText(query);

  if (normalizedQuery.length < 2) {
    return [];
  }

  return search
    .search(normalizedQuery, { limit })
    .map((result) => ({
      player: result.item,
      score: result.score ?? 1,
    }));
}