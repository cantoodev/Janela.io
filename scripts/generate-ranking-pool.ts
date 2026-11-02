import {
  mkdir,
  readFile,
  writeFile,
} from "node:fs/promises";
import {
  dirname,
  resolve,
} from "node:path";

import {
  getDailySelection,
} from "../src/lib/game/daily";
import {
  playersSchema,
} from "../src/lib/game/schema";

const PLAYERS_PATH =
  resolve(
    process.cwd(),
    "src/data/players.json",
  );

const OUTPUT_PATH =
  resolve(
    process.cwd(),
    "supabase/seed/20261031_ranking_daily_pool.sql",
  );

const LAUNCH_DATE =
  "2026-10-30";

const DAILY_POOL_SIZE =
  30;

function dateKeyToDate(
  dateKey: string,
): Date {
  const parts =
    dateKey.split("-");

  const year =
    Number(
      parts[0] ??
        "0",
    );

  const month =
    Number(
      parts[1] ??
        "1",
    );

  const day =
    Number(
      parts[2] ??
        "1",
    );

  return new Date(
    Date.UTC(
      year,
      month - 1,
      day,
      12,
    ),
  );
}

function addDays(
  date: Date,
  amount: number,
): Date {
  const next =
    new Date(
      date.getTime(),
    );

  next.setUTCDate(
    next.getUTCDate() +
      amount,
  );

  return next;
}

function sqlString(
  value: string,
): string {
  return `'${value.replaceAll(
    "'",
    "''",
  )}'`;
}

async function main():
  Promise<void> {
  const raw =
    await readFile(
      PLAYERS_PATH,
      "utf8",
    );

  const json:
    unknown =
    JSON.parse(
      raw,
    );

  const players =
    playersSchema.parse(
      json,
    );

  const dailyPlayers =
    players.slice(
      0,
      DAILY_POOL_SIZE,
    );

  if (
    dailyPlayers.length !==
    DAILY_POOL_SIZE
  ) {
    throw new Error(
      `Esperados ${DAILY_POOL_SIZE} jogadores no pool do Daily.`,
    );
  }

  const launchDate =
    dateKeyToDate(
      LAUNCH_DATE,
    );

  const rows =
    Array.from(
      {
        length:
          DAILY_POOL_SIZE,
      },
      (
        _,
        index,
      ) => {
        const date =
          addDays(
            launchDate,
            index,
          );

        const selection =
          getDailySelection({
            date,
            launchDateKey:
              LAUNCH_DATE,
            totalPlayers:
              dailyPlayers.length,
          });

        const player =
          dailyPlayers[
            selection.playerIndex
          ];

        if (
          player ===
          undefined
        ) {
          throw new Error(
            `Jogador ausente no slot ${index + 1}.`,
          );
        }

        return {
          slot:
            index + 1,
          playerId:
            player.id,
          fame:
            player.fame,
        };
      },
    );

  const uniquePlayerIds =
    new Set(
      rows.map(
        (
          row,
        ) =>
          row.playerId,
      ),
    );

  if (
    uniquePlayerIds.size !==
    DAILY_POOL_SIZE
  ) {
    throw new Error(
      "O ciclo inicial do Daily não contém 30 jogadores únicos.",
    );
  }

  const values =
    rows
      .map(
        (
          row,
        ) =>
          `  (${row.slot}, ${sqlString(
            row.playerId,
          )}, ${row.fame})`,
      )
      .join(
        ",\n",
      );

  const sql =
    `insert into public.ranking_daily_pool (slot, player_id, fame)\nvalues\n${values}\non conflict (slot) do update\nset\n  player_id = excluded.player_id,\n  fame = excluded.fame;\n`;

  await mkdir(
    dirname(
      OUTPUT_PATH,
    ),
    {
      recursive:
        true,
    },
  );

  await writeFile(
    OUTPUT_PATH,
    sql,
    "utf8",
  );

  console.log(
    `✓ Pool oficial do ranking gerado com ${rows.length} jogadores.`,
  );

  console.log(
    OUTPUT_PATH,
  );
}

void main().catch(
  (
    error: unknown,
  ) => {
    const message =
      error instanceof
      Error
        ? error.message
        : "Erro desconhecido";

    console.error(
      message,
    );

    process.exitCode =
      1;
  },
);
