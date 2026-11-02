import {
  describe,
  expect,
  it,
} from "vitest";

import {
  EMPTY_STATS_STATE,
  GAME_STORAGE_KEY,
  STATS_STORAGE_KEY,
  clearGameState,
  loadGameState,
  loadStatsState,
  parseGameState,
  parseStatsState,
  saveGameState,
  saveStatsState,
  type GameStorageState,
  type StatsStorageState,
  type StorageAdapter,
} from "./storage";

function createMemoryStorage(): StorageAdapter {
  const values =
    new Map<
      string,
      string
    >();

  return {
    getItem(key) {
      return (
        values.get(key) ??
        null
      );
    },

    setItem(
      key,
      value,
    ) {
      values.set(
        key,
        value,
      );
    },

    removeItem(key) {
      values.delete(key);
    },
  };
}

const validGameState: GameStorageState =
  {
    version: 2,
    dateKey:
      "2026-10-30",
    edition: 1,
    targetPlayerId:
      "neymar",
    guesses: [
      "lionel-messi",
    ],
    status: "playing",
    score: null,
  };

const validStatsState: StatsStorageState =
  {
    version: 1,
    streak: 3,
    lastPlayedDateKey:
      "2026-10-29",
    history: [
      {
        dateKey:
          "2026-10-29",
        edition: 1,
        won: true,
        attemptsUsed: 2,
        score: 800,
      },
    ],
  };

describe(
  "game storage",
  () => {
    it(
      "parses a valid game state",
      () => {
        expect(
          parseGameState(
            JSON.stringify(
              validGameState,
            ),
          ),
        ).toEqual(
          validGameState,
        );
      },
    );

    it(
      "rejects corrupted JSON",
      () => {
        expect(
          parseGameState(
            "{broken",
          ),
        ).toBeNull();
      },
    );

    it(
      "rejects old version 1 game states",
      () => {
        expect(
          parseGameState(
            JSON.stringify({
              ...validGameState,
              version: 1,
            }),
          ),
        ).toBeNull();
      },
    );

    it(
      "rejects a game state without targetPlayerId",
      () => {
        const {
          targetPlayerId,
          ...withoutTargetPlayerId
        } = validGameState;

        expect(
          targetPlayerId,
        ).toBe(
          "neymar",
        );

        expect(
          parseGameState(
            JSON.stringify(
              withoutTargetPlayerId,
            ),
          ),
        ).toBeNull();
      },
    );

    it(
      "rejects more than six guesses",
      () => {
        expect(
          parseGameState(
            JSON.stringify({
              ...validGameState,
              guesses: [
                "a",
                "b",
                "c",
                "d",
                "e",
                "f",
                "g",
              ],
            }),
          ),
        ).toBeNull();
      },
    );

    it(
      "saves and loads game state",
      () => {
        const storage =
          createMemoryStorage();

        expect(
          saveGameState(
            storage,
            validGameState,
          ),
        ).toBe(true);

        expect(
          loadGameState(
            storage,
          ),
        ).toEqual(
          validGameState,
        );
      },
    );

    it(
      "clears game state",
      () => {
        const storage =
          createMemoryStorage();

        saveGameState(
          storage,
          validGameState,
        );

        expect(
          clearGameState(
            storage,
          ),
        ).toBe(true);

        expect(
          storage.getItem(
            GAME_STORAGE_KEY,
          ),
        ).toBeNull();
      },
    );

    it(
      "rejects an invalid game status",
      () => {
        expect(
          parseGameState(
            JSON.stringify({
              ...validGameState,
              status:
                "finished",
            }),
          ),
        ).toBeNull();
      },
    );
  },
);

describe(
  "stats storage",
  () => {
    it(
      "parses valid stats",
      () => {
        expect(
          parseStatsState(
            JSON.stringify(
              validStatsState,
            ),
          ),
        ).toEqual(
          validStatsState,
        );
      },
    );

    it(
      "returns null for invalid stats",
      () => {
        expect(
          parseStatsState(
            JSON.stringify({
              ...validStatsState,
              streak: -1,
            }),
          ),
        ).toBeNull();
      },
    );

    it(
      "returns empty stats when nothing is stored",
      () => {
        const storage =
          createMemoryStorage();

        expect(
          loadStatsState(
            storage,
          ),
        ).toEqual(
          EMPTY_STATS_STATE,
        );
      },
    );

    it(
      "saves and loads stats",
      () => {
        const storage =
          createMemoryStorage();

        expect(
          saveStatsState(
            storage,
            validStatsState,
          ),
        ).toBe(true);

        expect(
          storage.getItem(
            STATS_STORAGE_KEY,
          ),
        ).not.toBeNull();

        expect(
          loadStatsState(
            storage,
          ),
        ).toEqual(
          validStatsState,
        );
      },
    );

    it(
      "falls back to empty stats when stored stats are corrupted",
      () => {
        const storage =
          createMemoryStorage();

        storage.setItem(
          STATS_STORAGE_KEY,
          "{broken",
        );

        expect(
          loadStatsState(
            storage,
          ),
        ).toEqual(
          EMPTY_STATS_STATE,
        );
      },
    );
  },
);

describe(
  "storage failures",
  () => {
    const failingStorage: StorageAdapter =
      {
        getItem() {
          throw new Error(
            "blocked",
          );
        },

        setItem() {
          throw new Error(
            "blocked",
          );
        },

        removeItem() {
          throw new Error(
            "blocked",
          );
        },
      };

    it(
      "handles inaccessible storage safely",
      () => {
        expect(
          loadGameState(
            failingStorage,
          ),
        ).toBeNull();

        expect(
          loadStatsState(
            failingStorage,
          ),
        ).toEqual(
          EMPTY_STATS_STATE,
        );

        expect(
          saveGameState(
            failingStorage,
            validGameState,
          ),
        ).toBe(false);

        expect(
          saveStatsState(
            failingStorage,
            validStatsState,
          ),
        ).toBe(false);

        expect(
          clearGameState(
            failingStorage,
          ),
        ).toBe(false);
      },
    );
  },
);