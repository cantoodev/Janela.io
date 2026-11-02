import { z } from "zod";

export const GAME_STORAGE_KEY =
  "trajetoria:game-state";

export const STATS_STORAGE_KEY =
  "trajetoria:stats";

const dateKeySchema = z
  .string()
  .regex(
    /^\d{4}-\d{2}-\d{2}$/,
    "dateKey must use YYYY-MM-DD format.",
  );

export const gameStatusSchema =
  z.enum([
    "playing",
    "won",
    "lost",
  ]);

export const gameStorageStateSchema =
  z
    .object({
      version: z.literal(2),
      dateKey: dateKeySchema,
      edition: z
        .number()
        .int()
        .positive(),
      targetPlayerId: z
        .string()
        .min(1),
      guesses: z
        .array(
          z.string().min(1),
        )
        .max(6),
      status:
        gameStatusSchema,
      score: z
        .number()
        .int()
        .nonnegative()
        .nullable(),
    })
    .strict();

export type GameStorageState =
  z.infer<
    typeof gameStorageStateSchema
  >;

export const historyEntrySchema =
  z
    .object({
      dateKey:
        dateKeySchema,
      edition: z
        .number()
        .int()
        .positive(),
      won: z.boolean(),
      attemptsUsed: z
        .number()
        .int()
        .min(1)
        .max(6),
      score: z
        .number()
        .int()
        .nonnegative(),
    })
    .strict();

export type HistoryEntry =
  z.infer<
    typeof historyEntrySchema
  >;

export const statsStorageStateSchema =
  z
    .object({
      version: z.literal(1),
      streak: z
        .number()
        .int()
        .nonnegative(),
      lastPlayedDateKey:
        dateKeySchema.nullable(),
      history: z.array(
        historyEntrySchema,
      ),
    })
    .strict();

export type StatsStorageState =
  z.infer<
    typeof statsStorageStateSchema
  >;

export type StorageAdapter = {
  getItem: (
    key: string,
  ) => string | null;
  setItem: (
    key: string,
    value: string,
  ) => void;
  removeItem: (
    key: string,
  ) => void;
};

export const EMPTY_STATS_STATE: StatsStorageState =
  {
    version: 1,
    streak: 0,
    lastPlayedDateKey: null,
    history: [],
  };

function parseJson(
  value: string,
): unknown {
  return JSON.parse(
    value,
  ) as unknown;
}

export function parseGameState(
  storedValue: string | null,
): GameStorageState | null {
  if (
    storedValue === null
  ) {
    return null;
  }

  try {
    const parsed =
      gameStorageStateSchema.safeParse(
        parseJson(
          storedValue,
        ),
      );

    if (!parsed.success) {
      return null;
    }

    return parsed.data;
  } catch {
    return null;
  }
}

export function parseStatsState(
  storedValue: string | null,
): StatsStorageState | null {
  if (
    storedValue === null
  ) {
    return null;
  }

  try {
    const parsed =
      statsStorageStateSchema.safeParse(
        parseJson(
          storedValue,
        ),
      );

    if (!parsed.success) {
      return null;
    }

    return parsed.data;
  } catch {
    return null;
  }
}

export function loadGameState(
  storage: StorageAdapter,
  key = GAME_STORAGE_KEY,
): GameStorageState | null {
  try {
    return parseGameState(
      storage.getItem(key),
    );
  } catch {
    return null;
  }
}

export function saveGameState(
  storage: StorageAdapter,
  state: GameStorageState,
  key = GAME_STORAGE_KEY,
): boolean {
  const parsed =
    gameStorageStateSchema.safeParse(
      state,
    );

  if (!parsed.success) {
    return false;
  }

  try {
    storage.setItem(
      key,
      JSON.stringify(
        parsed.data,
      ),
    );

    return true;
  } catch {
    return false;
  }
}

export function clearGameState(
  storage: StorageAdapter,
  key = GAME_STORAGE_KEY,
): boolean {
  try {
    storage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

export function loadStatsState(
  storage: StorageAdapter,
  key = STATS_STORAGE_KEY,
): StatsStorageState {
  try {
    return (
      parseStatsState(
        storage.getItem(key),
      ) ??
      EMPTY_STATS_STATE
    );
  } catch {
    return EMPTY_STATS_STATE;
  }
}

export function saveStatsState(
  storage: StorageAdapter,
  state: StatsStorageState,
  key = STATS_STORAGE_KEY,
): boolean {
  const parsed =
    statsStorageStateSchema.safeParse(
      state,
    );

  if (!parsed.success) {
    return false;
  }

  try {
    storage.setItem(
      key,
      JSON.stringify(
        parsed.data,
      ),
    );

    return true;
  } catch {
    return false;
  }
}