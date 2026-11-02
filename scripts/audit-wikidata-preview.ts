import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

type PreviewCareerStop = {
  clubId: string;
  clubName: string;
  stadiumId: string | null;
  stadiumName: string | null;
  latitude: number | null;
  longitude: number | null;
  start: string | null;
  end: string | null;
};

type PreviewPlayer = {
  wikidataId: string;
  name: string;
  nationality: string | null;
  position: string | null;
  sitelinks: number | null;
  career: PreviewCareerStop[];
};

const INPUT_PATH = resolve(
  process.cwd(),
  "scripts",
  "wikidata-preview.json",
);

function getYear(
  value: string | null,
): number | null {
  if (value === null) {
    return null;
  }

  const year = Number(
    value.slice(0, 4),
  );

  if (
    !Number.isInteger(year)
  ) {
    return null;
  }

  return year;
}

function auditPlayer(
  player: PreviewPlayer,
): void {
  const missingCoordinates =
    player.career.filter(
      (stop) =>
        stop.latitude === null ||
        stop.longitude === null,
    );

  const missingStart =
    player.career.filter(
      (stop) =>
        stop.start === null,
    );

  const clubCounts =
    new Map<string, number>();

  for (
    const stop of player.career
  ) {
    clubCounts.set(
      stop.clubId,
      (clubCounts.get(
        stop.clubId,
      ) ?? 0) + 1,
    );
  }

  const repeatedClubs =
    [...clubCounts.entries()]
      .filter(
        ([, count]) =>
          count > 1,
      );

  console.log("");
  console.log(
    `=== ${player.name} (${player.wikidataId}) ===`,
  );

  console.log(
    `Nacionalidade: ${player.nationality ?? "ausente"}`,
  );

  console.log(
    `Posição: ${player.position ?? "ausente"}`,
  );

  console.log(
    `Sitelinks: ${player.sitelinks ?? "ausente"}`,
  );

  console.log(
    `Registros de carreira: ${player.career.length}`,
  );

  console.log(
    `Sem coordenadas: ${missingCoordinates.length}`,
  );

  console.log(
    `Sem data inicial: ${missingStart.length}`,
  );

  console.log(
    `Clubes repetidos: ${repeatedClubs.length}`,
  );

  if (
    repeatedClubs.length > 0
  ) {
    console.log(
      "Repetições:",
    );

    for (
      const [
        clubId,
        count,
      ] of repeatedClubs
    ) {
      const clubName =
        player.career.find(
          (stop) =>
            stop.clubId ===
            clubId,
        )?.clubName ??
        clubId;

      console.log(
        `  - ${clubName} (${clubId}): ${count} registros`,
      );
    }
  }

  console.log("");
  console.log(
    "Carreira encontrada:",
  );

  player.career.forEach(
    (stop, index) => {
      const startYear =
        getYear(stop.start);

      const endYear =
        getYear(stop.end);

      const period =
        startYear === null
          ? "????"
          : endYear === null
            ? `${startYear}–?`
            : `${startYear}–${endYear}`;

      const coordinates =
        stop.latitude !== null &&
        stop.longitude !== null
          ? `${stop.latitude}, ${stop.longitude}`
          : "SEM COORDENADA";

      const stadium =
        stop.stadiumName ??
        "SEM ESTÁDIO";

      console.log(
        [
          `${index + 1}.`,
          stop.clubName,
          `(${stop.clubId})`,
          period,
          `| ${stadium}`,
          `| ${coordinates}`,
        ].join(" "),
      );
    },
  );
}

async function main(): Promise<void> {
  const raw =
    await readFile(
      INPUT_PATH,
      "utf8",
    );

  const parsed: unknown =
    JSON.parse(raw);

  if (
    !Array.isArray(parsed)
  ) {
    throw new Error(
      "wikidata-preview.json must contain an array.",
    );
  }

  const players =
    parsed as PreviewPlayer[];

  console.log(
    `Jogadores no preview: ${players.length}`,
  );

  for (
    const player of players
  ) {
    auditPlayer(player);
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
        "Unknown audit error.",
      );
    }

    process.exitCode = 1;
  },
);