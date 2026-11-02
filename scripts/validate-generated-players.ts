import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

import { playersSchema } from "../src/lib/game/schema";

const INPUT_PATH = resolve(
  process.cwd(),
  "scripts",
  "players.generated.json",
);

async function main(): Promise<void> {
  const raw = await readFile(
    INPUT_PATH,
    "utf8",
  );

  const parsed: unknown =
    JSON.parse(raw);

  const result =
    playersSchema.safeParse(parsed);

  if (!result.success) {
    console.error(
      "Falha na validação do players.generated.json:",
    );

    console.error(
      JSON.stringify(
        result.error.format(),
        null,
        2,
      ),
    );

    process.exitCode = 1;
    return;
  }

  console.log(
    `JSON válido: ${result.data.length} jogadores.`,
  );

  for (const player of result.data) {
    console.log("");
    console.log(
      `=== ${player.name} ===`,
    );

    console.log(
      `Nacionalidade: ${player.nationality}`,
    );

    console.log(
      `Posição: ${player.position}`,
    );

    console.log(
      `Fama: ${player.fame}`,
    );

    console.log(
      `Paradas: ${player.career.length}`,
    );

    player.career.forEach(
      (stop, index) => {
        const endYear =
          stop.endYear === null
            ? "atual"
            : String(stop.endYear);

        console.log(
          `${index + 1}. ${stop.clubName} | ${stop.startYear}–${endYear} | ${stop.lat}, ${stop.lng}`,
        );
      },
    );
  }
}

main().catch(
  (error: unknown) => {
    if (
      error instanceof Error
    ) {
      console.error(
        error.message,
      );
    } else {
      console.error(
        "Erro desconhecido durante a validação.",
      );
    }

    process.exitCode = 1;
  },
);