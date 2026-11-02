import {
  readFile,
  writeFile,
} from "node:fs/promises";
import { resolve } from "node:path";

import { z } from "zod";

import { playersSchema } from "../src/lib/game/schema";
import type {
  CareerStop,
  Player,
} from "../src/lib/game/types";

const TARGET_PLAYER_COUNT = 300;
const CANDIDATE_LIMIT = 1200;
const REQUEST_DELAY_MS = 220;
const MIN_SITELINKS = 20;

const PLAYERS_PATH =
  resolve(
    process.cwd(),
    "src/data/players.json",
  );

const REPORT_PATH =
  resolve(
    process.cwd(),
    "scripts/expand-players-300.report.json",
  );

const WDQS_ENDPOINT =
  "https://query.wikidata.org/sparql";

const WIKIDATA_API =
  "https://www.wikidata.org/w/api.php";

const bindingValueSchema =
  z.object({
    value: z.string(),
  });

const candidateBindingSchema =
  z.object({
    player:
      bindingValueSchema,
    playerLabel:
      bindingValueSchema,
    sitelinks:
      bindingValueSchema,
  });

const careerBindingSchema =
  z.object({
    playerLabel:
      bindingValueSchema
        .optional(),
    nationalityLabel:
      bindingValueSchema
        .optional(),
    positionLabel:
      bindingValueSchema
        .optional(),
    club:
      bindingValueSchema,
    clubLabel:
      bindingValueSchema,
    start:
      bindingValueSchema
        .optional(),
    end:
      bindingValueSchema
        .optional(),
    coord:
      bindingValueSchema
        .optional(),
    sitelinks:
      bindingValueSchema
        .optional(),
  });

const candidateResponseSchema =
  z.object({
    results:
      z.object({
        bindings:
          z.array(
            candidateBindingSchema,
          ),
      }),
  });

const careerResponseSchema =
  z.object({
    results:
      z.object({
        bindings:
          z.array(
            careerBindingSchema,
          ),
      }),
  });

const wikidataEntitiesSchema =
  z.object({
    entities:
      z.record(
        z.string(),
        z.object({
          labels:
            z.record(
              z.string(),
              z.object({
                value:
                  z.string(),
              }),
            )
            .optional(),
          aliases:
            z.record(
              z.string(),
              z.array(
                z.object({
                  value:
                    z.string(),
                }),
              ),
            )
            .optional(),
        }),
      ),
  });

type Candidate = {
  wikidataId: string;
  label: string;
  sitelinks: number;
};

type BuiltCandidate = {
  wikidataId: string;
  label: string;
  sitelinks: number;
  nationality: string;
  position: string;
  career: CareerStop[];
};

type ClubRegistryEntry = {
  clubId: string;
  wikidataId: string | null;
};

type ClubRegistry = {
  byName: Map<string, ClubRegistryEntry>;
  byWikidataId: Map<string, string>;
  usedIds: Set<string>;
};

type ExpansionReport = {
  generatedAt: string;
  targetCount: number;
  previousCount: number;
  finalCount: number;
  added: Array<{
    id: string;
    name: string;
    wikidataId: string;
    careerStops: number;
  }>;
  skipped: Array<{
    wikidataId: string;
    label: string;
    reason: string;
  }>;
};

function getRequiredUserAgent(): string {
  const value =
    process.env
      .WIKIMEDIA_USER_AGENT
      ?.trim();

  if (
    value === undefined ||
    value.length === 0
  ) {
    throw new Error(
      [
        "Defina WIKIMEDIA_USER_AGENT antes de executar o script.",
        "Exemplo no PowerShell:",
        '$env:WIKIMEDIA_USER_AGENT="Trajetoria/1.0 (mailto:seu-email@exemplo.com)"',
      ].join("\n"),
    );
  }

  return value;
}

const userAgent =
  getRequiredUserAgent();

function delay(): Promise<void> {
  return new Promise(
    (resolveDelay) => {
      setTimeout(
        resolveDelay,
        REQUEST_DELAY_MS,
      );
    },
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
      /^-+|-+$/g,
      "",
    );
}

function parseQid(
  entityUrl: string,
): string | null {
  const match =
    /\/entity\/(Q\d+)$/.exec(
      entityUrl,
    );

  return match?.[1] ??
    null;
}

function parseYear(
  value:
    | string
    | undefined,
): number | null {
  if (
    value === undefined
  ) {
    return null;
  }

  const match =
    /^([+-]?\d{4,})-/.exec(
      value,
    );

  if (
    match?.[1] ===
    undefined
  ) {
    return null;
  }

  const year =
    Number(
      match[1],
    );

  if (
    !Number.isInteger(
      year,
    ) ||
    year < 1800 ||
    year > 2100
  ) {
    return null;
  }

  return year;
}

function parseCoordinate(
  value:
    | string
    | undefined,
): {
  lat: number;
  lng: number;
} | null {
  if (
    value === undefined
  ) {
    return null;
  }

  const match =
    /^Point\((-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)\)$/.exec(
      value,
    );

  if (
    match?.[1] ===
      undefined ||
    match[2] ===
      undefined
  ) {
    return null;
  }

  const lng =
    Number(match[1]);

  const lat =
    Number(match[2]);

  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    return null;
  }

  return {
    lat,
    lng,
  };
}

function uniqueStrings(
  values: string[],
): string[] {
  const seen =
    new Set<string>();

  const output:
    string[] = [];

  for (
    const value of values
  ) {
    const trimmed =
      value.trim();

    const key =
      normalizeText(
        trimmed,
      );

    if (
      key.length === 0 ||
      seen.has(key)
    ) {
      continue;
    }

    seen.add(key);
    output.push(trimmed);
  }

  return output;
}

async function fetchJson<
  TSchema extends z.ZodTypeAny,
>(
  url: string,
  init: RequestInit,
  schema: TSchema,
): Promise<z.infer<TSchema>> {
  const response =
    await fetch(
      url,
      init,
    );

  if (
    !response.ok
  ) {
    throw new Error(
      `HTTP ${response.status} em ${url}`,
    );
  }

  const json:
    unknown =
    await response.json();

  await delay();

  return schema.parse(
    json,
  );
}

async function querySparql<
  TSchema extends z.ZodTypeAny,
>(
  query: string,
  schema: TSchema,
): Promise<z.infer<TSchema>> {
  return fetchJson(
    WDQS_ENDPOINT,
    {
      method: "POST",
      headers: {
        Accept:
          "application/sparql-results+json",
        "Content-Type":
          "application/x-www-form-urlencoded;charset=UTF-8",
        "User-Agent":
          userAgent,
      },
      body:
        new URLSearchParams({
          query,
        }).toString(),
    },
    schema,
  );
}

async function loadExistingPlayers(): Promise<Player[]> {
  const raw =
    await readFile(
      PLAYERS_PATH,
      "utf8",
    );

  const json:
    unknown =
    JSON.parse(raw);

  return playersSchema.parse(
    json,
  );
}

async function loadCandidates(): Promise<Candidate[]> {
  const query = `
SELECT ?player ?playerLabel ?sitelinks WHERE {
  ?player wdt:P106 wd:Q937857 ;
          wdt:P21 wd:Q6581097 ;
          wdt:P18 ?image ;
          wikibase:sitelinks ?sitelinks .

  FILTER(?sitelinks >= ${MIN_SITELINKS})

  SERVICE wikibase:label {
    bd:serviceParam wikibase:language "pt,en" .
  }
}
ORDER BY DESC(?sitelinks)
LIMIT ${CANDIDATE_LIMIT}
`;

  const response =
    await querySparql(
      query,
      candidateResponseSchema,
    );

  const candidates:
    Candidate[] = [];

  const seen =
    new Set<string>();

  for (
    const binding of
      response.results.bindings
  ) {
    const wikidataId =
      parseQid(
        binding.player.value,
      );

    const sitelinks =
      Number(
        binding.sitelinks.value,
      );

    if (
      wikidataId === null ||
      !Number.isFinite(
        sitelinks,
      ) ||
      seen.has(wikidataId)
    ) {
      continue;
    }

    seen.add(
      wikidataId,
    );

    candidates.push({
      wikidataId,
      label:
        binding.playerLabel.value,
      sitelinks,
    });
  }

  return candidates;
}

function chooseClubName(
  left: string,
  right: string,
): string {
  const leftSpaces =
    (left.match(/\s/g) ?? [])
      .length;

  const rightSpaces =
    (right.match(/\s/g) ?? [])
      .length;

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
    current === null
  ) {
    return null;
  }

  if (
    previous === null
  ) {
    return current;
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

function normalizeExistingPlayers(
  players:
    readonly Player[],
): {
  players: Player[];
  removedPlayerIds: string[];
} {
  const normalizedPlayers:
    Player[] = [];

  const removedPlayerIds:
    string[] = [];

  for (
    const player of players
  ) {
    const career =
      mergeConsecutiveCareerStops(
        player.career,
      );

    if (
      career.length < 3
    ) {
      removedPlayerIds.push(
        player.id,
      );

      continue;
    }

    normalizedPlayers.push({
      ...player,
      career,
    });
  }

  return {
    players:
      normalizedPlayers,
    removedPlayerIds,
  };
}

function createClubRegistry(
  players: readonly Player[],
): ClubRegistry {
  const byName =
    new Map<string, ClubRegistryEntry>();

  const usedIds =
    new Set<string>();

  for (const player of players) {
    for (const stop of player.career) {
      usedIds.add(
        stop.clubId,
      );

      const nameKey =
        normalizeText(
          stop.clubName,
        );

      if (
        nameKey.length === 0 ||
        byName.has(nameKey)
      ) {
        continue;
      }

      byName.set(
        nameKey,
        {
          clubId:
            stop.clubId,
          wikidataId:
            null,
        },
      );
    }
  }

  return {
    byName,
    byWikidataId:
      new Map<string, string>(),
    usedIds,
  };
}

function createUniqueClubId(
  clubName: string,
  usedIds: Set<string>,
): string {
  const base =
    slugify(clubName) ||
    "clube";

  if (
    !usedIds.has(base)
  ) {
    usedIds.add(base);

    return base;
  }

  let suffix = 2;

  while (
    usedIds.has(
      `${base}-${suffix}`,
    )
  ) {
    suffix += 1;
  }

  const clubId =
    `${base}-${suffix}`;

  usedIds.add(
    clubId,
  );

  return clubId;
}

function getOrCreateClubId({
  wikidataId,
  clubName,
  registry,
}: {
  wikidataId: string;
  clubName: string;
  registry: ClubRegistry;
}): string {
  const existingByWikidata =
    registry.byWikidataId.get(
      wikidataId,
    );

  if (
    existingByWikidata !==
    undefined
  ) {
    return existingByWikidata;
  }

  const nameKey =
    normalizeText(
      clubName,
    );

  const existingByName =
    registry.byName.get(
      nameKey,
    );

  if (
    existingByName !==
      undefined &&
    (
      existingByName.wikidataId ===
        null ||
      existingByName.wikidataId ===
        wikidataId
    )
  ) {
    registry.byWikidataId.set(
      wikidataId,
      existingByName.clubId,
    );

    registry.byName.set(
      nameKey,
      {
        clubId:
          existingByName.clubId,
        wikidataId,
      },
    );

    return existingByName.clubId;
  }

  const clubId =
    createUniqueClubId(
      clubName,
      registry.usedIds,
    );

  registry.byWikidataId.set(
    wikidataId,
    clubId,
  );

  if (
    existingByName ===
    undefined
  ) {
    registry.byName.set(
      nameKey,
      {
        clubId,
        wikidataId,
      },
    );
  }

  return clubId;
}

async function loadCandidateCareer(
  candidate: Candidate,
  clubRegistry: ClubRegistry,
): Promise<BuiltCandidate | null> {
  const query = `
SELECT
  ?playerLabel
  ?nationalityLabel
  ?positionLabel
  ?club
  ?clubLabel
  ?start
  ?end
  ?coord
  ?sitelinks
WHERE {
  BIND(wd:${candidate.wikidataId} AS ?player)

  ?player p:P54 ?membership ;
          wikibase:sitelinks ?sitelinks .

  ?membership ps:P54 ?club .

  ?club wdt:P31/wdt:P279* wd:Q476028 .

  OPTIONAL {
    ?membership pq:P580 ?start .
  }

  OPTIONAL {
    ?membership pq:P582 ?end .
  }

  OPTIONAL {
    ?player wdt:P27 ?nationality .
  }

  OPTIONAL {
    ?player wdt:P413 ?position .
  }

  OPTIONAL {
    ?club wdt:P115 ?stadium .
    ?stadium wdt:P625 ?stadiumCoord .
  }

  OPTIONAL {
    ?club wdt:P625 ?clubCoord .
  }

  BIND(
    COALESCE(
      ?stadiumCoord,
      ?clubCoord
    ) AS ?coord
  )

  SERVICE wikibase:label {
    bd:serviceParam wikibase:language "pt,en" .
  }
}
ORDER BY ?start ?end ?clubLabel
`;

  const response =
    await querySparql(
      query,
      careerResponseSchema,
    );

  const bindings =
    response.results.bindings;

  if (
    bindings.length === 0
  ) {
    return null;
  }

  const nationality =
    bindings.find(
      (binding) =>
        binding.nationalityLabel !==
        undefined,
    )?.nationalityLabel
      ?.value ??
    "Não informado";

  const position =
    bindings.find(
      (binding) =>
        binding.positionLabel !==
        undefined,
    )?.positionLabel
      ?.value ??
    "Não informado";

  const career:
    CareerStop[] = [];

  const seenStops =
    new Set<string>();

  for (
    const binding of bindings
  ) {
    const clubWikidataId =
      parseQid(
        binding.club.value,
      );

    const startYear =
      parseYear(
        binding.start?.value,
      );

    const coordinate =
      parseCoordinate(
        binding.coord?.value,
      );

    if (
      clubWikidataId ===
        null ||
      startYear === null ||
      coordinate === null
    ) {
      continue;
    }

    const clubName =
      binding.clubLabel.value;

    const clubId =
      getOrCreateClubId({
        wikidataId:
          clubWikidataId,
        clubName,
        registry:
          clubRegistry,
      });

    const endYear =
      parseYear(
        binding.end?.value,
      );

    const stopKey =
      [
        clubWikidataId,
        startYear,
        endYear ?? "current",
      ].join(":");

    if (
      seenStops.has(
        stopKey,
      )
    ) {
      continue;
    }

    seenStops.add(
      stopKey,
    );

    career.push({
      clubId,
      clubName,
      lat:
        coordinate.lat,
      lng:
        coordinate.lng,
      startYear,
      endYear,
    });
  }

  career.sort(
    (left, right) => {
      if (
        left.startYear !==
        right.startYear
      ) {
        return (
          left.startYear -
          right.startYear
        );
      }

      return (
        (left.endYear ?? 9999) -
        (right.endYear ?? 9999)
      );
    },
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

  return {
    wikidataId:
      candidate.wikidataId,
    label:
      bindings[0]
        ?.playerLabel
        ?.value ??
      candidate.label,
    sitelinks:
      candidate.sitelinks,
    nationality,
    position,
    career:
      normalizedCareer,
  };
}

async function loadAliases(
  wikidataIds: string[],
): Promise<
  Record<
    string,
    {
      name: string | null;
      aliases: string[];
    }
  >
> {
  const output:
    Record<
      string,
      {
        name: string | null;
        aliases: string[];
      }
    > = {};

  const chunkSize = 50;

  for (
    let offset = 0;
    offset < wikidataIds.length;
    offset += chunkSize
  ) {
    const chunk =
      wikidataIds.slice(
        offset,
        offset + chunkSize,
      );

    const params =
      new URLSearchParams({
        action:
          "wbgetentities",
        format:
          "json",
        ids:
          chunk.join("|"),
        props:
          "labels|aliases",
        languages:
          "pt|en",
        languagefallback:
          "1",
      });

    const response =
      await fetchJson(
        `${WIKIDATA_API}?${params.toString()}`,
        {
          headers: {
            Accept:
              "application/json",
            "User-Agent":
              userAgent,
          },
        },
        wikidataEntitiesSchema,
      );

    for (
      const wikidataId of chunk
    ) {
      const entity =
        response.entities[
          wikidataId
        ];

      if (
        entity === undefined
      ) {
        continue;
      }

      const name =
        entity.labels?.pt
          ?.value ??
        entity.labels?.en
          ?.value ??
        null;

      const aliases =
        uniqueStrings([
          ...(
            entity.aliases?.pt ??
            []
          ).map(
            (alias) =>
              alias.value,
          ),
          ...(
            entity.aliases?.en ??
            []
          ).map(
            (alias) =>
              alias.value,
          ),
        ]).slice(
          0,
          12,
        );

      output[
        wikidataId
      ] = {
        name,
        aliases,
      };
    }
  }

  return output;
}

function createUniquePlayerId(
  name: string,
  usedIds: Set<string>,
): string {
  const base =
    slugify(name) ||
    "jogador";

  let candidate =
    base;

  let suffix = 2;

  while (
    usedIds.has(
      candidate,
    )
  ) {
    candidate =
      `${base}-${suffix}`;

    suffix += 1;
  }

  usedIds.add(
    candidate,
  );

  return candidate;
}

function normalizeFame(
  sitelinks: number,
  minimum: number,
  maximum: number,
): number {
  if (
    maximum <= minimum
  ) {
    return 0.5;
  }

  const raw =
    (sitelinks - minimum) /
    (maximum - minimum);

  return Math.round(
    Math.min(
      1,
      Math.max(
        0,
        raw,
      ),
    ) * 1000,
  ) / 1000;
}

async function main(): Promise<void> {
  const loadedPlayers =
    await loadExistingPlayers();

  const normalizedDataset =
    normalizeExistingPlayers(
      loadedPlayers,
    );

  const existingPlayers =
    playersSchema.parse(
      normalizedDataset.players,
    );

  const datasetWasNormalized =
    JSON.stringify(
      loadedPlayers,
    ) !==
    JSON.stringify(
      existingPlayers,
    );

  if (
    normalizedDataset
      .removedPlayerIds
      .length > 0
  ) {
    console.log(
      `↷ ${normalizedDataset.removedPlayerIds.length} jogador(es) removido(s) após a normalização por ficarem com menos de 3 paradas válidas:`,
    );

    for (
      const playerId of
      normalizedDataset
        .removedPlayerIds
    ) {
      console.log(
        `  - ${playerId}`,
      );
    }
  }

  const clubRegistry =
    createClubRegistry(
      existingPlayers,
    );

  if (
    existingPlayers.length >=
    TARGET_PLAYER_COUNT
  ) {
    if (
      datasetWasNormalized
    ) {
      await writeFile(
        PLAYERS_PATH,
        `${JSON.stringify(
          existingPlayers,
          null,
          2,
        )}\n`,
        "utf8",
      );

      console.log(
        `✓ Dataset já possui ${existingPlayers.length} jogadores e foi normalizado.`,
      );
    } else {
      console.log(
        `O dataset já possui ${existingPlayers.length} jogadores. Nada a fazer.`,
      );
    }

    return;
  }

  if (
    datasetWasNormalized
  ) {
    console.log(
      `✓ Normalização em memória deixou ${existingPlayers.length} jogadores válidos.`,
    );

    console.log(
      `→ Buscando ${TARGET_PLAYER_COUNT - existingPlayers.length} substituto(s) para voltar a ${TARGET_PLAYER_COUNT}.`,
    );
  }

  const candidates =
    await loadCandidates();

  const existingNames =
    new Set(
      existingPlayers.flatMap(
        (player) => [
          normalizeText(
            player.name,
          ),
          ...player.aliases.map(
            normalizeText,
          ),
        ],
      ),
    );

  const accepted:
    BuiltCandidate[] = [];

  const skipped:
    ExpansionReport["skipped"] = [];

  const needed =
    TARGET_PLAYER_COUNT -
    existingPlayers.length;

  for (
    const candidate of candidates
  ) {
    if (
      accepted.length >=
      needed
    ) {
      break;
    }

    if (
      existingNames.has(
        normalizeText(
          candidate.label,
        ),
      )
    ) {
      continue;
    }

    console.log(
      `[${existingPlayers.length + accepted.length + 1}/${TARGET_PLAYER_COUNT}] ${candidate.label}`,
    );

    try {
      const built =
        await loadCandidateCareer(
          candidate,
          clubRegistry,
        );

      if (
        built === null
      ) {
        skipped.push({
          wikidataId:
            candidate.wikidataId,
          label:
            candidate.label,
          reason:
            "menos de 3 paradas válidas com datas e coordenadas",
        });

        console.log(
          "  ↷ descartado",
        );

        continue;
      }

      accepted.push(
        built,
      );

      existingNames.add(
        normalizeText(
          built.label,
        ),
      );

      console.log(
        `  ✓ ${built.career.length} paradas`,
      );
    } catch (
      error
    ) {
      const message =
        error instanceof Error
          ? error.message
          : "erro desconhecido";

      skipped.push({
        wikidataId:
          candidate.wikidataId,
        label:
          candidate.label,
        reason:
          message,
      });

      console.log(
        `  ! ${message}`,
      );
    }
  }

  if (
    accepted.length < needed
  ) {
    throw new Error(
      `Só foi possível gerar ${accepted.length} dos ${needed} jogadores necessários. Aumente CANDIDATE_LIMIT ou revise os descartes no relatório.`,
    );
  }

  const aliasMap =
    await loadAliases(
      accepted.map(
        (candidate) =>
          candidate.wikidataId,
      ),
    );

  const sitelinks =
    accepted.map(
      (candidate) =>
        candidate.sitelinks,
    );

  const minimumSitelinks =
    Math.min(
      ...sitelinks,
    );

  const maximumSitelinks =
    Math.max(
      ...sitelinks,
    );

  const usedIds =
    new Set(
      existingPlayers.map(
        (player) =>
          player.id,
      ),
    );

  const newPlayers:
    Player[] =
    accepted.map(
      (candidate) => {
        const aliasData =
          aliasMap[
            candidate.wikidataId
          ];

        const name =
          aliasData?.name ??
          candidate.label;

        const aliases =
          uniqueStrings([
            candidate.label,
            ...(aliasData
              ?.aliases ??
              []),
          ]).filter(
            (alias) =>
              normalizeText(
                alias,
              ) !==
              normalizeText(
                name,
              ),
          );

        return {
          id:
            createUniquePlayerId(
              name,
              usedIds,
            ),
          name,
          aliases,
          nationality:
            candidate.nationality,
          position:
            candidate.position,
          fame:
            normalizeFame(
              candidate.sitelinks,
              minimumSitelinks,
              maximumSitelinks,
            ),
          career:
            candidate.career,
        };
      },
    );

  const finalPlayers =
    playersSchema.parse([
      ...existingPlayers,
      ...newPlayers,
    ]);

  await writeFile(
    PLAYERS_PATH,
    `${JSON.stringify(
      finalPlayers,
      null,
      2,
    )}\n`,
    "utf8",
  );

  const report:
    ExpansionReport = {
      generatedAt:
        new Date().toISOString(),
      targetCount:
        TARGET_PLAYER_COUNT,
      previousCount:
        existingPlayers.length,
      finalCount:
        finalPlayers.length,
      added:
        newPlayers.map(
          (
            player,
            index,
          ) => ({
            id:
              player.id,
            name:
              player.name,
            wikidataId:
              accepted[index]
                ?.wikidataId ??
              "unknown",
            careerStops:
              player.career.length,
          }),
        ),
      skipped,
    };

  await writeFile(
    REPORT_PATH,
    `${JSON.stringify(
      report,
      null,
      2,
    )}\n`,
    "utf8",
  );

  console.log("");
  console.log(
    `✓ Dataset expandido de ${existingPlayers.length} para ${finalPlayers.length} jogadores.`,
  );
  console.log(
    `✓ Relatório: scripts/expand-players-300.report.json`,
  );
  console.log("");
  console.log(
    "Próximo comando: npm run data:photos",
  );
}

void main().catch(
  (
    error: unknown,
  ) => {
    const message =
      error instanceof Error
        ? error.message
        : "Erro desconhecido";

    console.error(
      message,
    );

    process.exitCode = 1;
  },
);
