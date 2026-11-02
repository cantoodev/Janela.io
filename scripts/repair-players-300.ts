import {
  readFile,
  writeFile,
} from "node:fs/promises";
import { resolve } from "node:path";

import { z } from "zod";

const TARGET_PLAYER_COUNT = 300;
const PROTECTED_DAILY_COUNT = 30;
const REQUEST_DELAY_MS = 150;

const PLAYERS_PATH =
  resolve(
    process.cwd(),
    "src/data/players.json",
  );

const WIKIDATA_API =
  "https://www.wikidata.org/w/api.php";

const WIKIDATA_ENTITY_BASE =
  "https://www.wikidata.org/wiki/Special:EntityData";

const FOOTBALL_PLAYER_QID =
  "Q937857";

const FALLBACK_PLAYER_NAMES = [
  "Pablo Aimar",
  "Álvaro Recoba",
  "Diego Milito",
  "Martín Demichelis",
  "Gabriel Heinze",
  "Esteban Cambiasso",
  "Walter Samuel",
  "Maxi Rodríguez",
  "Ariel Ortega",
  "Javier Saviola",
  "Roque Santa Cruz",
  "Jefferson Farfán",
  "Salomón Rondón",
  "Gary Medel",
  "Eduardo Vargas",
  "Bryan Ruiz",
  "Tim Cahill",
  "Hidetoshi Nakata",
  "Shunsuke Nakamura",
  "Park Ji-sung",
  "Claudio Pizarro",
  "Nani",
  "Ricardo Quaresma",
  "Mikel Arteta",
  "Yossi Benayoun",
  "John Arne Riise",
  "Mousa Dembélé",
  "Marouane Fellaini",
  "Kevin-Prince Boateng",
  "Gervinho",
  "Seydou Keita",
  "Sulley Muntari",
  "Alex Song",
  "Obafemi Martins",
  "Papiss Cissé",
  "Demba Ba",
  "Nikola Žigić",
  "Milan Baroš",
  "Tomáš Rosický",
  "Rafael van der Vaart",
] as const;

const identifierSchema =
  z
    .string()
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    );

const careerStopSchema =
  z.object({
    clubId:
      identifierSchema,
    clubName:
      z.string().min(1),
    lat:
      z.number().finite(),
    lng:
      z.number().finite(),
    startYear:
      z.number().int(),
    endYear:
      z
        .number()
        .int()
        .nullable(),
    crest:
      z
        .string()
        .optional(),
  });

const playerSchema =
  z.object({
    id:
      identifierSchema,
    name:
      z.string().min(1),
    aliases:
      z.array(
        z.string(),
      ),
    nationality:
      z.string().min(1),
    position:
      z.string().min(1),
    fame:
      z
        .number()
        .min(0)
        .max(1),
    career:
      z
        .array(
          careerStopSchema,
        )
        .min(3),
  });

const playersSchema =
  z.array(
    playerSchema,
  );

const wikidataSearchSchema =
  z.object({
    search: z.array(
      z.object({
        id:
          z
            .string()
            .regex(
              /^Q\d+$/,
            ),
        label:
          z
            .string()
            .optional(),
        description:
          z
            .string()
            .optional(),
      }),
    ),
  });

const snakSchema =
  z
    .object({
      datavalue:
        z
          .object({
            value:
              z.unknown(),
          })
          .optional(),
    })
    .passthrough();

const statementSchema =
  z
    .object({
      mainsnak:
        snakSchema,
      qualifiers:
        z
          .record(
            z.string(),
            z.array(
              snakSchema,
            ),
          )
          .optional(),
    })
    .passthrough();

const localizedValueSchema =
  z.object({
    value:
      z.string(),
  });

const entitySchema =
  z
    .object({
      id:
        z.string(),
      labels:
        z
          .record(
            z.string(),
            localizedValueSchema,
          )
          .optional(),
      aliases:
        z
          .record(
            z.string(),
            z.array(
              localizedValueSchema,
            ),
          )
          .optional(),
      descriptions:
        z
          .record(
            z.string(),
            localizedValueSchema,
          )
          .optional(),
      claims:
        z
          .record(
            z.string(),
            z.array(
              statementSchema,
            ),
          )
          .optional(),
      sitelinks:
        z
          .record(
            z.string(),
            z.unknown(),
          )
          .optional(),
    })
    .passthrough();

const entityResponseSchema =
  z.object({
    entities:
      z.record(
        z.string(),
        entitySchema,
      ),
  });

const entityIdValueSchema =
  z
    .object({
      id:
        z
          .string()
          .regex(
            /^Q\d+$/,
          ),
    })
    .passthrough();

const timeValueSchema =
  z
    .object({
      time:
        z.string(),
    })
    .passthrough();

const coordinateValueSchema =
  z
    .object({
      latitude:
        z.number(),
      longitude:
        z.number(),
    })
    .passthrough();

type Player =
  z.infer<
    typeof playerSchema
  >;

type CareerStop =
  z.infer<
    typeof careerStopSchema
  >;

type Entity =
  z.infer<
    typeof entitySchema
  >;

type Statement =
  z.infer<
    typeof statementSchema
  >;

type ClubRegistry = {
  byName:
    Map<string, string>;
  usedIds:
    Set<string>;
};

function getRequiredUserAgent():
  string {
  const value =
    process.env
      .WIKIMEDIA_USER_AGENT
      ?.trim();

  if (
    value ===
      undefined ||
    value.length ===
      0
  ) {
    throw new Error(
      [
        "Defina WIKIMEDIA_USER_AGENT antes de executar.",
        'Exemplo: $env:WIKIMEDIA_USER_AGENT="Trajetoria/1.0 (mailto:SEU_EMAIL)"',
      ].join("\n"),
    );
  }

  return value;
}

const userAgent =
  getRequiredUserAgent();

function delay():
  Promise<void> {
  return new Promise(
    (resolveDelay) => {
      setTimeout(
        resolveDelay,
        REQUEST_DELAY_MS,
      );
    },
  );
}

async function fetchJson<T>(
  url: string,
  schema:
    z.ZodType<T>,
): Promise<T> {
  const maxAttempts =
    4;

  for (
    let attempt = 1;
    attempt <=
    maxAttempts;
    attempt += 1
  ) {
    try {
      const response =
        await fetch(
          url,
          {
            headers: {
              Accept:
                "application/json",
              "User-Agent":
                userAgent,
            },
          },
        );

      if (
        response.ok
      ) {
        const json:
          unknown =
          await response.json();

        await delay();

        return schema.parse(
          json,
        );
      }

      const retryable =
        response.status ===
          429 ||
        response.status >=
          500;

      if (
        !retryable ||
        attempt ===
          maxAttempts
      ) {
        throw new Error(
          `HTTP ${response.status} em ${url}`,
        );
      }
    } catch (
      error
    ) {
      if (
        attempt ===
        maxAttempts
      ) {
        throw error;
      }
    }

    await new Promise<void>(
      (
        resolveRetry,
      ) => {
        setTimeout(
          resolveRetry,
          500 *
            attempt,
        );
      },
    );
  }

  throw new Error(
    `Falha inesperada ao consultar ${url}`,
  );
}

function normalizeText(
  value: string,
): string {
  return value
    .normalize("NFD")
    .replace(
      /\p{Diacritic}/gu,
      "",
    )
    .toLowerCase()
    .replace(
      /[^a-z0-9]+/g,
      " ",
    )
    .trim();
}

function slugify(
  value: string,
): string {
  return normalizeText(
    value,
  )
    .replace(
      /\s+/g,
      "-",
    )
    .replace(
      /-+/g,
      "-",
    )
    .replace(
      /^-|-$/g,
      "",
    );
}

function createClubRegistry(
  players:
    readonly Player[],
): ClubRegistry {
  const byName =
    new Map<
      string,
      string
    >();

  const usedIds =
    new Set<string>();

  for (
    const player of
    players
  ) {
    for (
      const stop of
      player.career
    ) {
      usedIds.add(
        stop.clubId,
      );

      const nameKey =
        normalizeText(
          stop.clubName,
        );

      if (
        nameKey.length >
          0 &&
        !byName.has(
          nameKey,
        )
      ) {
        byName.set(
          nameKey,
          stop.clubId,
        );
      }
    }
  }

  return {
    byName,
    usedIds,
  };
}

function getOrCreateClubId(
  clubName: string,
  registry:
    ClubRegistry,
): string {
  const nameKey =
    normalizeText(
      clubName,
    );

  const existing =
    registry.byName.get(
      nameKey,
    );

  if (
    existing !==
    undefined
  ) {
    return existing;
  }

  const base =
    slugify(
      clubName,
    ) ||
    "clube";

  let candidate =
    base;

  let suffix =
    2;

  while (
    registry.usedIds.has(
      candidate,
    )
  ) {
    candidate =
      `${base}-${suffix}`;

    suffix += 1;
  }

  registry.usedIds.add(
    candidate,
  );

  registry.byName.set(
    nameKey,
    candidate,
  );

  return candidate;
}

function chooseClubName(
  left: string,
  right: string,
): string {
  const leftSpaces =
    (
      left.match(
        /\s/g,
      ) ??
      []
    ).length;

  const rightSpaces =
    (
      right.match(
        /\s/g,
      ) ??
      []
    ).length;

  if (
    rightSpaces >
    leftSpaces
  ) {
    return right;
  }

  if (
    leftSpaces >
    rightSpaces
  ) {
    return left;
  }

  return right.length >
    left.length
    ? right
    : left;
}

function mergeEndYear(
  previous:
    number | null,
  current:
    number | null,
): number | null {
  if (
    previous ===
      null ||
    current ===
      null
  ) {
    return null;
  }

  return Math.max(
    previous,
    current,
  );
}

function mergeConsecutiveCareerStops(
  career:
    readonly CareerStop[],
): CareerStop[] {
  const merged:
    CareerStop[] = [];

  for (
    const stop of career
  ) {
    const previous =
      merged[
        merged.length - 1
      ];

    if (
      previous ===
        undefined ||
      previous.clubId !==
        stop.clubId
    ) {
      merged.push({
        ...stop,
      });

      continue;
    }

    merged[
      merged.length - 1
    ] = {
      ...previous,
      clubName:
        chooseClubName(
          previous.clubName,
          stop.clubName,
        ),
      startYear:
        Math.min(
          previous.startYear,
          stop.startYear,
        ),
      endYear:
        mergeEndYear(
          previous.endYear,
          stop.endYear,
        ),
    };
  }

  return merged;
}

async function loadPlayers():
  Promise<Player[]> {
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

  const input =
    z
      .array(
        playerSchema
          .extend({
            career:
              z.array(
                careerStopSchema,
              ),
          }),
      )
      .parse(
        json,
      );

  return input;
}

function normalizeCurrentDataset(
  players:
    readonly Player[],
): {
  valid:
    Player[];
  removed:
    Player[];
} {
  const valid:
    Player[] = [];

  const removed:
    Player[] = [];

  for (
    const [
      index,
      player,
    ] of players.entries()
  ) {
    const career =
      mergeConsecutiveCareerStops(
        player.career,
      );

    if (
      career.length <
      3
    ) {
      if (
        index <
        PROTECTED_DAILY_COUNT
      ) {
        throw new Error(
          `O jogador protegido do Daily "${player.name}" ficou com menos de 3 paradas.`,
        );
      }

      removed.push(
        player,
      );

      continue;
    }

    valid.push({
      ...player,
      career,
    });
  }

  return {
    valid,
    removed,
  };
}

function getEntityId(
  statement:
    Statement | undefined,
): string | null {
  const value =
    statement
      ?.mainsnak
      .datavalue
      ?.value;

  const parsed =
    entityIdValueSchema
      .safeParse(
        value,
      );

  return parsed.success
    ? parsed.data.id
    : null;
}

function getQualifierYear(
  statement:
    Statement,
  property:
    "P580" | "P582",
): number | null {
  const value =
    statement
      .qualifiers?.[
        property
      ]?.[0]
      ?.datavalue
      ?.value;

  const parsed =
    timeValueSchema
      .safeParse(
        value,
      );

  if (
    !parsed.success
  ) {
    return null;
  }

  const match =
    parsed.data.time.match(
      /^[+-](\d{4,})-/,
    );

  if (
    match ===
      null
  ) {
    return null;
  }

  const year =
    Number(
      match[1],
    );

  return Number.isInteger(
    year,
  )
    ? year
    : null;
}

function getCoordinate(
  entity: Entity,
): {
  lat: number;
  lng: number;
} | null {
  const statement =
    entity.claims
      ?.P625?.[0];

  const value =
    statement
      ?.mainsnak
      .datavalue
      ?.value;

  const parsed =
    coordinateValueSchema
      .safeParse(
        value,
      );

  if (
    !parsed.success
  ) {
    return null;
  }

  return {
    lat:
      parsed.data
        .latitude,
    lng:
      parsed.data
        .longitude,
  };
}

function getLabel(
  entity: Entity,
): string {
  return (
    entity.labels?.pt
      ?.value ??
    entity.labels?.en
      ?.value ??
    entity.id
  );
}

function getAliases(
  entity: Entity,
): string[] {
  const values = [
    ...(
      entity.aliases?.pt ??
      []
    ),
    ...(
      entity.aliases?.en ??
      []
    ),
  ]
    .map(
      (entry) =>
        entry.value.trim(),
    )
    .filter(
      (value) =>
        value.length >
        0,
    );

  return [
    ...new Set(
      values,
    ),
  ].slice(
    0,
    8,
  );
}

async function getEntity(
  wikidataId: string,
): Promise<Entity | null> {
  const response =
    await fetchJson(
      `${WIKIDATA_ENTITY_BASE}/${wikidataId}.json`,
      entityResponseSchema,
    );

  return (
    response.entities[
      wikidataId
    ] ??
    null
  );
}

async function getEntityLabel(
  wikidataId:
    string | null,
): Promise<string> {
  if (
    wikidataId ===
    null
  ) {
    return "Desconhecida";
  }

  const entity =
    await getEntity(
      wikidataId,
    );

  if (
    entity ===
    null
  ) {
    return "Desconhecida";
  }

  return getLabel(
    entity,
  );
}

async function getClubCoordinate(
  club: Entity,
): Promise<{
  lat: number;
  lng: number;
} | null> {
  const direct =
    getCoordinate(
      club,
    );

  if (
    direct !==
    null
  ) {
    return direct;
  }

  const stadiumId =
    getEntityId(
      club.claims
        ?.P115?.[0],
    );

  if (
    stadiumId ===
    null
  ) {
    return null;
  }

  const stadium =
    await getEntity(
      stadiumId,
    );

  return stadium ===
    null
    ? null
    : getCoordinate(
        stadium,
      );
}

async function findFootballPlayer(
  name: string,
): Promise<{
  wikidataId: string;
  entity: Entity;
} | null> {
  const params =
    new URLSearchParams({
      action:
        "wbsearchentities",
      format:
        "json",
      type:
        "item",
      limit:
        "8",
      language:
        "en",
      uselang:
        "en",
      search:
        name,
    });

  const result =
    await fetchJson(
      `${WIKIDATA_API}?${params.toString()}`,
      wikidataSearchSchema,
    );

  for (
    const candidate of
    result.search
  ) {
    const entity =
      await getEntity(
        candidate.id,
      );

    if (
      entity ===
      null
    ) {
      continue;
    }

    const occupations =
      entity.claims
        ?.P106 ??
      [];

    const isFootballPlayer =
      occupations.some(
        (statement) =>
          getEntityId(
            statement,
          ) ===
          FOOTBALL_PLAYER_QID,
      );

    if (
      !isFootballPlayer
    ) {
      continue;
    }

    return {
      wikidataId:
        candidate.id,
      entity,
    };
  }

  return null;
}

function calculateFame(
  entity: Entity,
): number {
  const sitelinks =
    Object.keys(
      entity.sitelinks ??
      {},
    ).length;

  const normalized =
    sitelinks /
    180;

  return Math.min(
    1,
    Math.max(
      0.15,
      Number(
        normalized.toFixed(
          3,
        ),
      ),
    ),
  );
}

async function buildPlayer({
  requestedName,
  registry,
}: {
  requestedName: string;
  registry:
    ClubRegistry;
}): Promise<Player | null> {
  const found =
    await findFootballPlayer(
      requestedName,
    );

  if (
    found ===
    null
  ) {
    return null;
  }

  const {
    entity,
  } = found;

  const careerClaims =
    entity.claims
      ?.P54 ??
    [];

  const career:
    CareerStop[] = [];

  for (
    const statement of
    careerClaims
  ) {
    const clubQid =
      getEntityId(
        statement,
      );

    const startYear =
      getQualifierYear(
        statement,
        "P580",
      );

    if (
      clubQid ===
        null ||
      startYear ===
        null
    ) {
      continue;
    }

    const club =
      await getEntity(
        clubQid,
      );

    if (
      club ===
      null
    ) {
      continue;
    }

    const coordinate =
      await getClubCoordinate(
        club,
      );

    if (
      coordinate ===
      null
    ) {
      continue;
    }

    const clubName =
      getLabel(
        club,
      );

    career.push({
      clubId:
        getOrCreateClubId(
          clubName,
          registry,
        ),
      clubName,
      lat:
        coordinate.lat,
      lng:
        coordinate.lng,
      startYear,
      endYear:
        getQualifierYear(
          statement,
          "P582",
        ),
    });
  }

  career.sort(
    (
      left,
      right,
    ) =>
      left.startYear -
      right.startYear,
  );

  const normalizedCareer =
    mergeConsecutiveCareerStops(
      career,
    );

  if (
    normalizedCareer.length <
    3
  ) {
    return null;
  }

  const nationalityId =
    getEntityId(
      entity.claims
        ?.P27?.[0],
    );

  const positionId =
    getEntityId(
      entity.claims
        ?.P413?.[0],
    );

  const name =
    getLabel(
      entity,
    );

  const id =
    slugify(
      name,
    );

  if (
    id.length ===
    0
  ) {
    return null;
  }

  return playerSchema.parse({
    id,
    name,
    aliases:
      getAliases(
        entity,
      ),
    nationality:
      await getEntityLabel(
        nationalityId,
      ),
    position:
      await getEntityLabel(
        positionId,
      ),
    fame:
      calculateFame(
        entity,
      ),
    career:
      normalizedCareer,
  });
}

async function main():
  Promise<void> {
  const loadedPlayers =
    await loadPlayers();

  const {
    valid,
    removed,
  } =
    normalizeCurrentDataset(
      loadedPlayers,
    );

  console.log(
    `Dataset atual: ${loadedPlayers.length}`,
  );

  console.log(
    `Válidos após normalização: ${valid.length}`,
  );

  if (
    removed.length >
    0
  ) {
    console.log(
      "Removidos por ficarem com menos de 3 paradas:",
    );

    for (
      const player of
      removed
    ) {
      console.log(
        `- ${player.name}`,
      );
    }
  }

  const needed =
    TARGET_PLAYER_COUNT -
    valid.length;

  if (
    needed <= 0
  ) {
    const finalPlayers =
      playersSchema.parse(
        valid.slice(
          0,
          TARGET_PLAYER_COUNT,
        ),
      );

    await writeFile(
      PLAYERS_PATH,
      `${JSON.stringify(
        finalPlayers,
        null,
        2,
      )}\n`,
      "utf8",
    );

    console.log(
      `✓ Dataset normalizado com ${finalPlayers.length} jogadores.`,
    );

    return;
  }

  console.log(
    `Precisamos de ${needed} substituto(s).`,
  );

  const existingNames =
    new Set(
      valid.map(
        (player) =>
          normalizeText(
            player.name,
          ),
      ),
    );

  const existingIds =
    new Set(
      valid.map(
        (player) =>
          player.id,
      ),
    );

  const clubRegistry =
    createClubRegistry(
      valid,
    );

  const replacements:
    Player[] = [];

  for (
    const requestedName of
    FALLBACK_PLAYER_NAMES
  ) {
    if (
      replacements.length >=
      needed
    ) {
      break;
    }

    if (
      existingNames.has(
        normalizeText(
          requestedName,
        ),
      )
    ) {
      continue;
    }

    console.log(
      `→ Tentando ${requestedName}`,
    );

    try {
      const player =
        await buildPlayer({
          requestedName,
          registry:
            clubRegistry,
        });

      if (
        player ===
        null
      ) {
        console.log(
          "  ↷ dados insuficientes",
        );

        continue;
      }

      if (
        existingIds.has(
          player.id,
        ) ||
        existingNames.has(
          normalizeText(
            player.name,
          ),
        )
      ) {
        console.log(
          "  ↷ já existe no dataset",
        );

        continue;
      }

      replacements.push(
        player,
      );

      existingIds.add(
        player.id,
      );

      existingNames.add(
        normalizeText(
          player.name,
        ),
      );

      console.log(
        `  ✓ ${player.name} — ${player.career.length} paradas`,
      );
    } catch (
      error
    ) {
      const message =
        error instanceof
        Error
          ? error.message
          : "Erro desconhecido";

      console.log(
        `  ! ${message}`,
      );
    }
  }

  if (
    replacements.length <
    needed
  ) {
    throw new Error(
      [
        `Só foi possível encontrar ${replacements.length} de ${needed} substituto(s).`,
        "Nenhuma alteração foi gravada no players.json.",
      ].join("\n"),
    );
  }

  const finalPlayers =
    playersSchema.parse([
      ...valid,
      ...replacements.slice(
        0,
        needed,
      ),
    ]);

  if (
    finalPlayers.length !==
    TARGET_PLAYER_COUNT
  ) {
    throw new Error(
      `Esperados ${TARGET_PLAYER_COUNT} jogadores, recebidos ${finalPlayers.length}.`,
    );
  }

  await writeFile(
    PLAYERS_PATH,
    `${JSON.stringify(
      finalPlayers,
      null,
      2,
    )}\n`,
    "utf8",
  );

  console.log("");
  console.log(
    `✓ Dataset reparado com ${finalPlayers.length} jogadores.`,
  );
  console.log(
    "✓ Nenhuma consulta SPARQL foi utilizada.",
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
