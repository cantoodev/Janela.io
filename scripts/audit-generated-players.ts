import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

import { playersSchema } from "../src/lib/game/schema";
import type {
  CareerStop,
  Player,
} from "../src/lib/game/types";

const INPUT_PATH = resolve(
  process.cwd(),
  "src",
  "data",
  "players.json",
);

type AuditIssue = {
  level: "warning" | "info";
  player: string;
  message: string;
};

function sameCoordinates(
  first: CareerStop,
  second: CareerStop,
): boolean {
  return (
    first.lat === second.lat &&
    first.lng === second.lng
  );
}

function auditPlayer(
  player: Player,
): AuditIssue[] {
  const issues: AuditIssue[] = [];

  const seenStops =
    new Set<string>();

  const clubCounts =
    new Map<string, number>();

  for (
    let index = 0;
    index <
    player.career.length;
    index += 1
  ) {
    const stop =
      player.career[index];

    if (stop === undefined) {
      continue;
    }

    const exactStopKey = [
      stop.clubId,
      stop.startYear,
      stop.endYear ?? "",
      stop.lat,
      stop.lng,
    ].join("|");

    if (
      seenStops.has(
        exactStopKey,
      )
    ) {
      issues.push({
        level: "warning",
        player:
          player.name,
        message:
          `Parada duplicada: ${stop.clubName} (${stop.startYear}–${stop.endYear ?? "atual"}).`,
      });
    }

    seenStops.add(
      exactStopKey,
    );

    clubCounts.set(
      stop.clubId,
      (clubCounts.get(
        stop.clubId,
      ) ?? 0) + 1,
    );

    if (
      stop.lat === 0 &&
      stop.lng === 0
    ) {
      issues.push({
        level: "warning",
        player:
          player.name,
        message:
          `${stop.clubName} possui coordenadas 0,0.`,
      });
    }

    const previousStop =
      player.career[
        index - 1
      ];

    if (
      previousStop ===
      undefined
    ) {
      continue;
    }

    if (
      stop.startYear <
      previousStop.startYear
    ) {
      issues.push({
        level: "warning",
        player:
          player.name,
        message:
          `Ordem cronológica suspeita entre ${previousStop.clubName} e ${stop.clubName}.`,
      });
    }

    if (
      previousStop.endYear !==
        null &&
      stop.startYear <
        previousStop.endYear
    ) {
      issues.push({
        level: "info",
        player:
          player.name,
        message:
          `Períodos sobrepostos: ${previousStop.clubName} termina em ${previousStop.endYear}, enquanto ${stop.clubName} começa em ${stop.startYear}.`,
      });
    }

    if (
      previousStop.clubId ===
      stop.clubId
    ) {
      issues.push({
        level: "warning",
        player:
          player.name,
        message:
          `O mesmo clube aparece em paradas consecutivas: ${stop.clubName}.`,
      });
    }

    if (
      previousStop.clubId !==
        stop.clubId &&
      sameCoordinates(
        previousStop,
        stop,
      )
    ) {
      issues.push({
        level: "info",
        player:
          player.name,
        message:
          `${previousStop.clubName} e ${stop.clubName} usam exatamente as mesmas coordenadas.`,
      });
    }
  }

  for (
    const [
      clubId,
      count,
    ] of clubCounts.entries()
  ) {
    if (count <= 1) {
      continue;
    }

    const clubName =
      player.career.find(
        (stop) =>
          stop.clubId ===
          clubId,
      )?.clubName ??
      clubId;

    issues.push({
      level: "info",
      player:
        player.name,
      message:
        `${clubName} aparece ${count} vezes na carreira.`,
    });
  }

  return issues;
}

async function main(): Promise<void> {
  const raw =
    await readFile(
      INPUT_PATH,
      "utf8",
    );

  const parsed: unknown =
    JSON.parse(raw);

  const validation =
    playersSchema.safeParse(
      parsed,
    );

  if (
    !validation.success
  ) {
    console.error(
      "O dataset falhou no schema.",
    );

    console.error(
      JSON.stringify(
        validation.error.format(),
        null,
        2,
      ),
    );

    process.exitCode = 1;
    return;
  }

  const players =
    validation.data;

  const issues =
    players.flatMap(
      auditPlayer,
    );

  const warnings =
    issues.filter(
      (issue) =>
        issue.level ===
        "warning",
    );

  const infos =
    issues.filter(
      (issue) =>
        issue.level ===
        "info",
    );

  console.log(
    `Jogadores auditados: ${players.length}`,
  );

  console.log(
    `Alertas: ${warnings.length}`,
  );

  console.log(
    `Informações: ${infos.length}`,
  );

  for (
    const player of players
  ) {
    const playerIssues =
      issues.filter(
        (issue) =>
          issue.player ===
          player.name,
      );

    console.log("");
    console.log(
      `=== ${player.name} ===`,
    );

    console.log(
      `Paradas: ${player.career.length}`,
    );

    console.log(
      `Fama: ${player.fame}`,
    );

    if (
      playerIssues.length === 0
    ) {
      console.log(
        "Nenhuma ocorrência encontrada.",
      );

      continue;
    }

    for (
      const issue of playerIssues
    ) {
      const prefix =
        issue.level ===
        "warning"
          ? "⚠"
          : "ℹ";

      console.log(
        `${prefix} ${issue.message}`,
      );
    }
  }

  console.log("");
  console.log(
    "=== Resumo ===",
  );

  if (
    warnings.length === 0
  ) {
    console.log(
      "Nenhum alerta crítico de qualidade encontrado.",
    );
  } else {
    console.log(
      `${warnings.length} alerta(s) precisam de revisão manual.`,
    );
  }

  if (
    infos.length > 0
  ) {
    console.log(
      `${infos.length} ocorrência(s) informativa(s) podem ser legítimas, como empréstimos, retornos ou estádios compartilhados.`,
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
        "Erro desconhecido durante a auditoria.",
      );
    }

    process.exitCode = 1;
  },
);