import Fuse from "fuse.js";

import type {
  GuessPlayer,
} from "@/lib/game/daily-game";

type SearchEntry = {
  player: GuessPlayer;
  normalizedName: string;
  normalizedAliases: string[];
  tokens: string[];
  searchText: string;
};

export type PlayerSearch = {
  search:
    (
      query: string,
      limit?: number,
    ) => GuessPlayer[];
};

const DEFAULT_LIMIT =
  10;

function normalizeSearchValue(
  value: string,
): string {
  return value
    .normalize("NFD")
    .replace(
      /[\u0300-\u036f]/g,
      "",
    )
    .toLocaleLowerCase(
      "pt-BR",
    )
    .replace(
      /[^\p{L}\p{N}]+/gu,
      " ",
    )
    .replace(
      /\s+/g,
      " ",
    )
    .trim();
}

function tokenize(
  value: string,
): string[] {
  if (
    value ===
    ""
  ) {
    return [];
  }

  return value
    .split(" ")
    .filter(
      (
        token,
      ) =>
        token.length >
        0,
    );
}

function createSearchEntry(
  player:
    GuessPlayer,
): SearchEntry {
  const normalizedName =
    normalizeSearchValue(
      player.name,
    );

  const normalizedAliases =
    player.aliases.map(
      (
        alias,
      ) =>
        normalizeSearchValue(
          alias,
        ),
    );

  const tokens =
    Array.from(
      new Set(
        [
          normalizedName,
          ...normalizedAliases,
        ].flatMap(
          tokenize,
        ),
      ),
    );

  return {
    player,
    normalizedName,
    normalizedAliases,
    tokens,
    searchText:
      [
        normalizedName,
        ...normalizedAliases,
      ]
        .filter(
          (
            value,
          ) =>
            value.length >
            0,
        )
        .join(
          " ",
        ),
  };
}

function getDirectMatchScore(
  entry:
    SearchEntry,
  normalizedQuery:
    string,
): number | null {
  const queryTokens =
    tokenize(
      normalizedQuery,
    );

  if (
    entry.normalizedName ===
    normalizedQuery
  ) {
    return 0;
  }

  if (
    entry.normalizedAliases.includes(
      normalizedQuery,
    )
  ) {
    return 1;
  }

  if (
    entry.normalizedName.startsWith(
      normalizedQuery,
    )
  ) {
    return 10;
  }

  if (
    entry.normalizedAliases.some(
      (
        alias,
      ) =>
        alias.startsWith(
          normalizedQuery,
        ),
    )
  ) {
    return 12;
  }

  const allTokensStart =
    queryTokens.length >
      0 &&
    queryTokens.every(
      (
        queryToken,
      ) =>
        entry.tokens.some(
          (
            token,
          ) =>
            token.startsWith(
              queryToken,
            ),
        ),
    );

  if (
    allTokensStart
  ) {
    return 20;
  }

  const nameIndex =
    entry.normalizedName.indexOf(
      normalizedQuery,
    );

  if (
    nameIndex >=
    0
  ) {
    return (
      30 +
      nameIndex /
        100
    );
  }

  const aliasIndex =
    entry.normalizedAliases
      .map(
        (
          alias,
        ) =>
          alias.indexOf(
            normalizedQuery,
          ),
      )
      .filter(
        (
          index,
        ) =>
          index >=
          0,
      )
      .sort(
        (
          left,
          right,
        ) =>
          left -
          right,
      )[0];

  if (
    aliasIndex !==
    undefined
  ) {
    return (
      32 +
      aliasIndex /
        100
    );
  }

  const allTokensContained =
    queryTokens.length >
      0 &&
    queryTokens.every(
      (
        queryToken,
      ) =>
        entry.tokens.some(
          (
            token,
          ) =>
            token.includes(
              queryToken,
            ),
        ),
    );

  if (
    allTokensContained
  ) {
    return 40;
  }

  return null;
}

export function createPlayerSearch(
  players:
    GuessPlayer[],
): PlayerSearch {
  const entries =
    players.map(
      createSearchEntry,
    );

  const fuse =
    new Fuse(
      entries,
      {
        keys: [
          {
            name:
              "normalizedName",
            weight:
              2,
          },
          {
            name:
              "normalizedAliases",
            weight:
              1.5,
          },
          {
            name:
              "tokens",
            weight:
              1,
          },
        ],
        includeScore:
          true,
        threshold:
          0.45,
        ignoreLocation:
          true,
        findAllMatches:
          true,
        minMatchCharLength:
          1,
      },
    );

  return {
    search(
      query:
        string,
      limit:
        number =
          DEFAULT_LIMIT,
    ): GuessPlayer[] {
      const normalizedQuery =
        normalizeSearchValue(
          query,
        );

      if (
        normalizedQuery ===
        "" ||
        limit <=
        0
      ) {
        return [];
      }

      const directMatches =
        entries
          .map(
            (
              entry,
            ) => ({
              entry,
              score:
                getDirectMatchScore(
                  entry,
                  normalizedQuery,
                ),
            }),
          )
          .filter(
            (
              result,
            ): result is {
              entry:
                SearchEntry;
              score:
                number;
            } =>
              result.score !==
              null,
          )
          .sort(
            (
              left,
              right,
            ) => {
              if (
                left.score !==
                right.score
              ) {
                return (
                  left.score -
                  right.score
                );
              }

              return left
                .entry
                .player
                .name
                .localeCompare(
                  right
                    .entry
                    .player
                    .name,
                  "pt-BR",
                );
            },
          );

      const resultPlayers:
        GuessPlayer[] =
        [];

      const seenIds =
        new Set<string>();

      for (
        const match of
          directMatches
      ) {
        if (
          resultPlayers.length >=
          limit
        ) {
          break;
        }

        const {
          player,
        } =
          match.entry;

        if (
          seenIds.has(
            player.id,
          )
        ) {
          continue;
        }

        seenIds.add(
          player.id,
        );

        resultPlayers.push(
          player,
        );
      }

      if (
        resultPlayers.length >=
        limit
      ) {
        return resultPlayers;
      }

      const fuzzyResults =
        fuse.search(
          normalizedQuery,
          {
            limit:
              Math.max(
                limit * 3,
                20,
              ),
          },
        );

      for (
        const result of
          fuzzyResults
      ) {
        if (
          resultPlayers.length >=
          limit
        ) {
          break;
        }

        const {
          player,
        } =
          result.item;

        if (
          seenIds.has(
            player.id,
          )
        ) {
          continue;
        }

        seenIds.add(
          player.id,
        );

        resultPlayers.push(
          player,
        );
      }

      return resultPlayers;
    },
  };
}
