import {
  readFile,
  writeFile,
} from "node:fs/promises";
import {
  resolve,
} from "node:path";

import {
  z,
} from "zod";

const REQUEST_DELAY_MS =
  150;

const MAX_ATTEMPTS =
  4;

const PLAYERS_PATH =
  resolve(
    process.cwd(),
    "src/data/players.json",
  );

const CREDITS_PATH =
  resolve(
    process.cwd(),
    "src/data/player-photo-credits.json",
  );

const OUTPUT_PATH =
  resolve(
    process.cwd(),
    "src/data/player-explore.json",
  );

const WIKIDATA_ENTITY_BASE =
  "https://www.wikidata.org/wiki/Special:EntityData";

const playerSchema =
  z.object({
    id:
      z.string().min(1),
    name:
      z.string().min(1),
  });

const playersSchema =
  z.array(
    playerSchema,
  );

const creditsSchema =
  z.record(
    z.string(),
    z.object({
      wikidataId:
        z.string().regex(
          /^Q\d+$/,
        ),
      commonsFile:
        z.string(),
      sourceUrl:
        z.string().url(),
      license:
        z.string(),
      artist:
        z.string(),
    }),
  );

const outputEntrySchema =
  z.object({
    wikidataPlayerId:
      z.string().regex(
        /^Q\d+$/,
      ),
    wikidataPlaceId:
      z.string().regex(
        /^Q\d+$/,
      ),
    birthPlace:
      z.string().min(1),
    birthCountry:
      z.string().min(1),
    lat:
      z.number().min(-90).max(90),
    lng:
      z.number().min(-180).max(180),
  });

const outputSchema =
  z.record(
    z.string(),
    outputEntrySchema,
  );

const localizedValueSchema =
  z.object({
    value:
      z.string(),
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
    })
    .passthrough();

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
      claims:
        z
          .record(
            z.string(),
            z.array(
              statementSchema,
            ),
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
        z.string().regex(
          /^Q\d+$/,
        ),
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

type Entity =
  z.infer<
    typeof entitySchema
  >;

type OutputEntry =
  z.infer<
    typeof outputEntrySchema
  >;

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
      ].join(
        "\n",
      ),
    );
  }

  return value;
}

const userAgent =
  getRequiredUserAgent();

function delay(
  milliseconds:
    number,
): Promise<void> {
  return new Promise(
    (
      resolveDelay,
    ) => {
      setTimeout(
        resolveDelay,
        milliseconds,
      );
    },
  );
}

async function fetchJson<T>(
  url: string,
  schema:
    z.ZodType<T>,
): Promise<T> {
  for (
    let attempt = 1;
    attempt <=
    MAX_ATTEMPTS;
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

        await delay(
          REQUEST_DELAY_MS,
        );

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
          MAX_ATTEMPTS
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
        MAX_ATTEMPTS
      ) {
        throw error;
      }
    }

    await delay(
      500 *
        attempt,
    );
  }

  throw new Error(
    `Falha inesperada ao consultar ${url}`,
  );
}

async function readJson<T>(
  path: string,
  schema:
    z.ZodType<T>,
): Promise<T> {
  const raw =
    await readFile(
      path,
      "utf8",
    );

  const json:
    unknown =
    JSON.parse(
      raw,
    );

  return schema.parse(
    json,
  );
}

async function writeOutput(
  value:
    Record<
      string,
      OutputEntry
    >,
): Promise<void> {
  await writeFile(
    OUTPUT_PATH,
    `${JSON.stringify(
      value,
      null,
      2,
    )}\n`,
    "utf8",
  );
}

function getEntityId(
  entity: Entity,
  property: string,
): string | null {
  const value =
    entity.claims?.[
      property
    ]?.[0]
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

function getCoordinate(
  entity: Entity,
): {
  lat: number;
  lng: number;
} | null {
  const value =
    entity.claims
      ?.P625?.[0]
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

const entityCache =
  new Map<
    string,
    Entity | null
  >();

async function getEntity(
  wikidataId:
    string,
): Promise<Entity | null> {
  const cached =
    entityCache.get(
      wikidataId,
    );

  if (
    cached !==
    undefined
  ) {
    return cached;
  }

  const response =
    await fetchJson(
      `${WIKIDATA_ENTITY_BASE}/${wikidataId}.json`,
      entityResponseSchema,
    );

  const entity =
    response.entities[
      wikidataId
    ] ??
    null;

  entityCache.set(
    wikidataId,
    entity,
  );

  return entity;
}

async function findPlaceWithCoordinate(
  initialPlace:
    Entity,
): Promise<{
  entity: Entity;
  coordinate: {
    lat: number;
    lng: number;
  };
} | null> {
  let current:
    Entity | null =
    initialPlace;

  const visited =
    new Set<string>();

  for (
    let depth = 0;
    depth < 4;
    depth += 1
  ) {
    if (
      current === null ||
      visited.has(
        current.id,
      )
    ) {
      return null;
    }

    visited.add(
      current.id,
    );

    const coordinate =
      getCoordinate(
        current,
      );

    if (
      coordinate !==
      null
    ) {
      return {
        entity:
          current,
        coordinate,
      };
    }

    const parentId =
      getEntityId(
        current,
        "P131",
      );

    if (
      parentId ===
      null
    ) {
      return null;
    }

    current =
      await getEntity(
        parentId,
      );
  }

  return null;
}

async function getCountryLabel(
  place:
    Entity,
): Promise<string> {
  const countryId =
    getEntityId(
      place,
      "P17",
    );

  if (
    countryId ===
    null
  ) {
    return "Não informado";
  }

  const country =
    await getEntity(
      countryId,
    );

  if (
    country ===
    null
  ) {
    return "Não informado";
  }

  return getLabel(
    country,
  );
}

async function main():
  Promise<void> {
  const [
    players,
    credits,
    existing,
  ] =
    await Promise.all([
      readJson(
        PLAYERS_PATH,
        playersSchema,
      ),
      readJson(
        CREDITS_PATH,
        creditsSchema,
      ),
      readJson(
        OUTPUT_PATH,
        outputSchema,
      ),
    ]);

  const output = {
    ...existing,
  };

  const unresolved:
    string[] = [];

  let added =
    0;

  let skipped =
    0;

  for (
    const player of
    players
  ) {
    if (
      output[
        player.id
      ] !==
      undefined
    ) {
      skipped += 1;

      console.log(
        `↷ ${player.name} — localização já existe`,
      );

      continue;
    }

    const credit =
      credits[
        player.id
      ];

    if (
      credit ===
      undefined
    ) {
      unresolved.push(
        player.id,
      );

      console.log(
        `? ${player.name} — sem Wikidata ID nos créditos da foto`,
      );

      continue;
    }

    console.log(
      `→ ${player.name}`,
    );

    try {
      const playerEntity =
        await getEntity(
          credit.wikidataId,
        );

      if (
        playerEntity ===
        null
      ) {
        unresolved.push(
          player.id,
        );

        console.log(
          "  ? entidade do jogador não encontrada",
        );

        continue;
      }

      const birthPlaceId =
        getEntityId(
          playerEntity,
          "P19",
        );

      if (
        birthPlaceId ===
        null
      ) {
        unresolved.push(
          player.id,
        );

        console.log(
          "  ? sem local de nascimento P19",
        );

        continue;
      }

      const birthPlace =
        await getEntity(
          birthPlaceId,
        );

      if (
        birthPlace ===
        null
      ) {
        unresolved.push(
          player.id,
        );

        console.log(
          "  ? local de nascimento não encontrado",
        );

        continue;
      }

      const resolvedPlace =
        await findPlaceWithCoordinate(
          birthPlace,
        );

      if (
        resolvedPlace ===
        null
      ) {
        unresolved.push(
          player.id,
        );

        console.log(
          "  ? nascimento sem coordenadas",
        );

        continue;
      }

      const birthCountry =
        await getCountryLabel(
          resolvedPlace.entity,
        );

      output[
        player.id
      ] = {
        wikidataPlayerId:
          credit.wikidataId,
        wikidataPlaceId:
          birthPlaceId,
        birthPlace:
          getLabel(
            birthPlace,
          ),
        birthCountry,
        lat:
          resolvedPlace
            .coordinate
            .lat,
        lng:
          resolvedPlace
            .coordinate
            .lng,
      };

      added += 1;

      console.log(
        `  ✓ ${getLabel(
          birthPlace,
        )} — ${birthCountry}`,
      );

      await writeOutput(
        output,
      );
    } catch (
      error
    ) {
      unresolved.push(
        player.id,
      );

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

  console.log("");
  console.log(
    "Localizações concluídas.",
  );
  console.log(
    `Novas: ${added}`,
  );
  console.log(
    `Já existentes: ${skipped}`,
  );
  console.log(
    `Pendentes: ${unresolved.length}`,
  );

  if (
    unresolved.length >
    0
  ) {
    console.log("");
    console.log(
      "Pendentes para revisão manual:",
    );

    for (
      const playerId of
      unresolved
    ) {
      console.log(
        `- ${playerId}`,
      );
    }
  }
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
