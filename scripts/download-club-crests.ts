import {
  access,
  mkdir,
  readFile,
  readdir,
  unlink,
  writeFile,
} from "node:fs/promises";
import {
  extname,
  resolve,
} from "node:path";

import {
  z,
} from "zod";

const PLAYERS_PATH =
  resolve(
    process.cwd(),
    "src",
    "data",
    "players.json",
  );

const OVERRIDES_PATH =
  resolve(
    process.cwd(),
    "src",
    "data",
    "club-crest-overrides.json",
  );

const CATALOG_PATH =
  resolve(
    process.cwd(),
    "src",
    "data",
    "club-crests.generated.json",
  );

const UNRESOLVED_PATH =
  resolve(
    process.cwd(),
    "src",
    "data",
    "club-crests-unresolved.json",
  );

const OUTPUT_DIRECTORY =
  resolve(
    process.cwd(),
    "public",
    "crests",
  );

const WIKIDATA_API =
  "https://www.wikidata.org/w/api.php";

const COMMONS_API =
  "https://commons.wikimedia.org/w/api.php";

const REQUEST_INTERVAL_MS =
  650;

const MAX_RETRIES =
  6;

const DEFAULT_RETRY_MS =
  5000;

const userAgent =
  process.env
    .WIKIMEDIA_USER_AGENT
    ?.trim() ||
  "Trajetoria/0.1 (club crest enrichment; local development)";

const clubStopSchema =
  z.object({
    clubId:
      z.string()
        .min(1),
    clubName:
      z.string()
        .min(1),
  });

const playersSchema =
  z.array(
    z.object({
      career:
        z.array(
          clubStopSchema,
        ),
    }),
  );

const overridesSchema =
  z.object({
    byClubId:
      z.record(
        z.string(),
        z.string()
          .regex(
            /^Q\d+$/,
          ),
      )
      .default({}),
    byClubName:
      z.record(
        z.string(),
        z.string()
          .regex(
            /^Q\d+$/,
          ),
      )
      .default({}),
  });

const searchResponseSchema =
  z.object({
    search:
      z.array(
        z.object({
          id:
            z.string()
              .regex(
                /^Q\d+$/,
              ),
          label:
            z.string()
              .optional(),
          description:
            z.string()
              .optional(),
        }),
      ),
  });

const statementSchema =
  z.object({
    rank:
      z.string()
        .optional(),
    mainsnak:
      z.object({
        datavalue:
          z.object({
            value:
              z.unknown(),
          })
          .optional(),
      }),
  });

const entitySchema =
  z.object({
    claims:
      z.record(
        z.string(),
        z.array(
          statementSchema,
        ),
      )
      .optional(),
  });

const entitiesResponseSchema =
  z.object({
    entities:
      z.record(
        z.string(),
        entitySchema,
      ),
  });

const commonsResponseSchema =
  z.object({
    query:
      z.object({
        pages:
          z.record(
            z.string(),
            z.object({
              imageinfo:
                z.array(
                  z.object({
                    url:
                      z.string()
                        .url(),
                    thumburl:
                      z.string()
                        .url()
                        .optional(),
                    mime:
                      z.string()
                        .optional(),
                  }),
                )
                .optional(),
            }),
          ),
      }),
  });

const catalogEntrySchema =
  z.object({
    path:
      z.string()
        .min(1),
    wikidataId:
      z.string()
        .regex(
          /^Q\d+$/,
        ),
    commonsFile:
      z.string()
        .min(1),
    property:
      z.enum([
        "P154",
        "P94",
      ]),
  });

const catalogSchema =
  z.record(
    z.string(),
    catalogEntrySchema,
  );

const unresolvedSchema =
  z.array(
    z.object({
      clubId:
        z.string()
          .min(1),
      clubName:
        z.string()
          .min(1),
      reason:
        z.string()
          .min(1),
    }),
  );

type Club = {
  clubId: string;
  clubName: string;
};

type SearchCandidate = {
  id: string;
  label: string;
  description: string;
};

type CrestProperty =
  | "P154"
  | "P94";

type ResolvedClub = {
  wikidataId: string;
  commonsFile: string;
  property: CrestProperty;
};

type CatalogEntry =
  z.infer<
    typeof catalogEntrySchema
  >;

type Catalog =
  Record<
    string,
    CatalogEntry
  >;

type UnresolvedClub =
  z.infer<
    typeof unresolvedSchema
  >[number];

let lastRequestAt =
  0;

function sleep(
  milliseconds: number,
): Promise<void> {
  return new Promise(
    (resolvePromise) => {
      setTimeout(
        resolvePromise,
        milliseconds,
      );
    },
  );
}

async function waitForRequestSlot():
  Promise<void> {
  const now =
    Date.now();

  const elapsed =
    now -
    lastRequestAt;

  const remaining =
    REQUEST_INTERVAL_MS -
    elapsed;

  if (
    remaining > 0
  ) {
    await sleep(
      remaining,
    );
  }

  lastRequestAt =
    Date.now();
}

function normalizeText(
  value: string,
): string {
  return value
    .normalize(
      "NFD",
    )
    .replace(
      /[\u0300-\u036f]/g,
      "",
    )
    .toLowerCase()
    .replace(
      /[^a-z0-9]+/g,
      " ",
    )
    .trim();
}

function isRecord(
  value: unknown,
): value is
  Record<
    string,
    unknown
  > {
  return (
    typeof value ===
      "object" &&
    value !==
      null &&
    !Array.isArray(
      value,
    )
  );
}

function getApiError(
  value: unknown,
): {
  code: string;
  info: string;
} | null {
  if (
    !isRecord(
      value,
    )
  ) {
    return null;
  }

  const error =
    value.error;

  if (
    !isRecord(
      error,
    )
  ) {
    return null;
  }

  const code =
    error.code;

  const info =
    error.info;

  if (
    typeof code !==
      "string"
  ) {
    return null;
  }

  return {
    code,
    info:
      typeof info ===
        "string"
        ? info
        : code,
  };
}

function getRetryAfterMs(
  response:
    Response,
): number | null {
  const value =
    response.headers.get(
      "retry-after",
    );

  if (
    value ===
    null
  ) {
    return null;
  }

  const seconds =
    Number(
      value,
    );

  if (
    Number.isFinite(
      seconds,
    ) &&
    seconds >= 0
  ) {
    return Math.max(
      1000,
      seconds * 1000,
    );
  }

  const date =
    Date.parse(
      value,
    );

  if (
    Number.isNaN(
      date,
    )
  ) {
    return null;
  }

  return Math.max(
    1000,
    date -
      Date.now(),
  );
}

function getBackoffMs(
  attempt: number,
): number {
  return Math.min(
    60000,
    DEFAULT_RETRY_MS *
      2 ** attempt,
  );
}

async function fetchJson<
  TSchema extends
    z.ZodType,
>(
  url: string,
  schema: TSchema,
): Promise<
  z.infer<TSchema>
> {
  let lastError:
    Error | null =
    null;

  for (
    let attempt = 0;
    attempt <
      MAX_RETRIES;
    attempt += 1
  ) {
    await waitForRequestSlot();

    let response:
      Response;

    try {
      response =
        await fetch(
          url,
          {
            headers: {
              Accept:
                "application/json",
              "Accept-Encoding":
                "gzip, deflate",
              "User-Agent":
                userAgent,
            },
          },
        );
    } catch (
      error:
        unknown
    ) {
      lastError =
        error instanceof
        Error
          ? error
          : new Error(
              "Falha de rede desconhecida.",
            );

      await sleep(
        getBackoffMs(
          attempt,
        ),
      );

      continue;
    }

    if (
      response.status ===
        429 ||
      response.status ===
        503
    ) {
      const waitMs =
        getRetryAfterMs(
          response,
        ) ??
        getBackoffMs(
          attempt,
        );

      lastError =
        new Error(
          `HTTP ${response.status}`,
        );

      console.log(
        `limite temporário da Wikimedia; aguardando ${Math.ceil(waitMs / 1000)}s...`,
      );

      await sleep(
        waitMs,
      );

      continue;
    }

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

    const apiError =
      getApiError(
        json,
      );

    if (
      apiError !==
      null
    ) {
      if (
        apiError.code ===
          "maxlag" ||
        apiError.code ===
          "ratelimited"
      ) {
        const waitMs =
          getRetryAfterMs(
            response,
          ) ??
          getBackoffMs(
            attempt,
          );

        lastError =
          new Error(
            `${apiError.code}: ${apiError.info}`,
          );

        console.log(
          `Wikimedia ocupada (${apiError.code}); aguardando ${Math.ceil(waitMs / 1000)}s...`,
        );

        await sleep(
          waitMs,
        );

        continue;
      }

      throw new Error(
        `${apiError.code}: ${apiError.info}`,
      );
    }

    return schema.parse(
      json,
    );
  }

  throw (
    lastError ??
    new Error(
      "Número máximo de tentativas excedido.",
    )
  );
}

async function fetchBinary(
  url: string,
): Promise<{
  bytes:
    Uint8Array;
  contentType:
    string | null;
}> {
  let lastError:
    Error | null =
    null;

  for (
    let attempt = 0;
    attempt <
      MAX_RETRIES;
    attempt += 1
  ) {
    await waitForRequestSlot();

    let response:
      Response;

    try {
      response =
        await fetch(
          url,
          {
            headers: {
              Accept:
                "image/*,*/*;q=0.8",
              "Accept-Encoding":
                "gzip, deflate",
              "User-Agent":
                userAgent,
            },
          },
        );
    } catch (
      error:
        unknown
    ) {
      lastError =
        error instanceof
        Error
          ? error
          : new Error(
              "Falha de rede desconhecida.",
            );

      await sleep(
        getBackoffMs(
          attempt,
        ),
      );

      continue;
    }

    if (
      response.status ===
        429 ||
      response.status ===
        503
    ) {
      const waitMs =
        getRetryAfterMs(
          response,
        ) ??
        getBackoffMs(
          attempt,
        );

      lastError =
        new Error(
          `HTTP ${response.status}`,
        );

      console.log(
        `limite temporário no download; aguardando ${Math.ceil(waitMs / 1000)}s...`,
      );

      await sleep(
        waitMs,
      );

      continue;
    }

    if (
      !response.ok
    ) {
      throw new Error(
        `HTTP ${response.status} ao baixar imagem.`,
      );
    }

    return {
      bytes:
        new Uint8Array(
          await response
            .arrayBuffer(),
        ),
      contentType:
        response.headers.get(
          "content-type",
        ),
    };
  }

  throw (
    lastError ??
    new Error(
      "Número máximo de tentativas excedido no download.",
    )
  );
}

function getClaimString(
  entity:
    z.infer<
      typeof entitySchema
    >,
  property:
    string,
): string | null {
  const statements =
    entity.claims?.[
      property
    ];

  if (
    statements ===
      undefined ||
    statements.length ===
      0
  ) {
    return null;
  }

  const preferred =
    statements.find(
      (statement) =>
        statement.rank ===
        "preferred",
    ) ??
    statements.find(
      (statement) =>
        statement.rank !==
        "deprecated",
    ) ??
    statements[0];

  const value =
    preferred
      ?.mainsnak
      .datavalue
      ?.value;

  return typeof value ===
    "string"
    ? value
    : null;
}

function getClaimItemIds(
  entity:
    z.infer<
      typeof entitySchema
    >,
  property:
    string,
): string[] {
  const statements =
    entity.claims?.[
      property
    ] ??
    [];

  const ids:
    string[] = [];

  for (
    const statement of
      statements
  ) {
    const value =
      statement
        .mainsnak
        .datavalue
        ?.value;

    if (
      !isRecord(
        value,
      )
    ) {
      continue;
    }

    const id =
      value.id;

    if (
      typeof id ===
        "string" &&
      /^Q\d+$/.test(
        id,
      )
    ) {
      ids.push(
        id,
      );
    }
  }

  return ids;
}

async function loadClubs():
  Promise<Club[]> {
  const raw =
    await readFile(
      PLAYERS_PATH,
      "utf8",
    );

  const parsed:
    unknown =
    JSON.parse(
      raw,
    );

  const players =
    playersSchema.parse(
      parsed,
    );

  const clubs =
    new Map<
      string,
      string
    >();

  for (
    const player of
      players
  ) {
    for (
      const stop of
        player.career
    ) {
      if (
        !clubs.has(
          stop.clubId,
        )
      ) {
        clubs.set(
          stop.clubId,
          stop.clubName,
        );
      }
    }
  }

  return Array.from(
    clubs,
    (
      [
        clubId,
        clubName,
      ],
    ) => ({
      clubId,
      clubName,
    }),
  ).sort(
    (
      left,
      right,
    ) =>
      left.clubName.localeCompare(
        right.clubName,
        "pt-BR",
      ),
  );
}

async function loadOverrides():
  Promise<
    z.infer<
      typeof overridesSchema
    >
  > {
  try {
    const raw =
      await readFile(
        OVERRIDES_PATH,
        "utf8",
      );

    const parsed:
      unknown =
      JSON.parse(
        raw,
      );

    return overridesSchema.parse(
      parsed,
    );
  } catch {
    return {
      byClubId: {},
      byClubName: {},
    };
  }
}

async function loadCatalog():
  Promise<Catalog> {
  try {
    const raw =
      await readFile(
        CATALOG_PATH,
        "utf8",
      );

    const parsed:
      unknown =
      JSON.parse(
        raw,
      );

    return catalogSchema.parse(
      parsed,
    );
  } catch {
    return {};
  }
}

async function loadUnresolved():
  Promise<
    UnresolvedClub[]
  > {
  try {
    const raw =
      await readFile(
        UNRESOLVED_PATH,
        "utf8",
      );

    const parsed:
      unknown =
      JSON.parse(
        raw,
      );

    return unresolvedSchema.parse(
      parsed,
    );
  } catch {
    return [];
  }
}

async function fileExists(
  path: string,
): Promise<boolean> {
  try {
    await access(
      path,
    );

    return true;
  } catch {
    return false;
  }
}

function publicPathToDiskPath(
  publicPath: string,
): string {
  return resolve(
    process.cwd(),
    "public",
    publicPath.replace(
      /^\/+/,
      "",
    ),
  );
}

async function searchWikidata(
  clubName: string,
  language:
    "pt" | "en",
): Promise<
  SearchCandidate[]
> {
  const params =
    new URLSearchParams({
      action:
        "wbsearchentities",
      search:
        clubName,
      language,
      uselang:
        language,
      type:
        "item",
      limit:
        "6",
      format:
        "json",
      maxlag:
        "5",
      origin:
        "*",
    });

  const response =
    await fetchJson(
      `${WIKIDATA_API}?${params.toString()}`,
      searchResponseSchema,
    );

  return response.search.map(
    (candidate) => ({
      id:
        candidate.id,
      label:
        candidate.label ??
        "",
      description:
        candidate.description ??
        "",
    }),
  );
}

async function loadEntities(
  ids:
    readonly string[],
): Promise<
  Record<
    string,
    z.infer<
      typeof entitySchema
    >
  >
> {
  if (
    ids.length ===
    0
  ) {
    return {};
  }

  const params =
    new URLSearchParams({
      action:
        "wbgetentities",
      ids:
        ids.join(
          "|",
        ),
      props:
        "claims",
      format:
        "json",
      maxlag:
        "5",
      origin:
        "*",
    });

  const response =
    await fetchJson(
      `${WIKIDATA_API}?${params.toString()}`,
      entitiesResponseSchema,
    );

  return response.entities;
}

function hasFootballDescription(
  description:
    string,
): boolean {
  const normalized =
    normalizeText(
      description,
    );

  return (
    normalized.includes(
      "football club",
    ) ||
    normalized.includes(
      "association football",
    ) ||
    normalized.includes(
      "soccer club",
    ) ||
    normalized.includes(
      "clube de futebol",
    ) ||
    normalized.includes(
      "futebol clube",
    ) ||
    normalized.includes(
      "football team",
    )
  );
}

function scoreCandidate({
  clubName,
  candidate,
  entity,
}: {
  clubName: string;
  candidate:
    SearchCandidate;
  entity:
    z.infer<
      typeof entitySchema
    >;
}): number {
  let score = 0;

  const wanted =
    normalizeText(
      clubName,
    );

  const label =
    normalizeText(
      candidate.label,
    );

  if (
    label ===
    wanted
  ) {
    score +=
      50;
  } else if (
    label.includes(
      wanted,
    ) ||
    wanted.includes(
      label,
    )
  ) {
    score +=
      20;
  }

  if (
    hasFootballDescription(
      candidate.description,
    )
  ) {
    score +=
      30;
  }

  const sports =
    getClaimItemIds(
      entity,
      "P641",
    );

  if (
    sports.includes(
      "Q2736",
    )
  ) {
    score +=
      35;
  }

  const instances =
    getClaimItemIds(
      entity,
      "P31",
    );

  if (
    instances.includes(
      "Q476028",
    )
  ) {
    score +=
      35;
  }

  if (
    getClaimString(
      entity,
      "P154",
    ) !==
    null
  ) {
    score +=
      25;
  } else if (
    getClaimString(
      entity,
      "P94",
    ) !==
    null
  ) {
    score +=
      12;
  }

  return score;
}

function getResolvedCrest(
  wikidataId:
    string,
  entity:
    z.infer<
      typeof entitySchema
    >,
): ResolvedClub | null {
  const logo =
    getClaimString(
      entity,
      "P154",
    );

  if (
    logo !==
    null
  ) {
    return {
      wikidataId,
      commonsFile:
        logo,
      property:
        "P154",
    };
  }

  const coatOfArms =
    getClaimString(
      entity,
      "P94",
    );

  if (
    coatOfArms !==
    null
  ) {
    return {
      wikidataId,
      commonsFile:
        coatOfArms,
      property:
        "P94",
    };
  }

  return null;
}

async function resolveByQid(
  qid: string,
): Promise<
  ResolvedClub | null
> {
  const entities =
    await loadEntities([
      qid,
    ]);

  const entity =
    entities[qid];

  if (
    entity ===
    undefined
  ) {
    return null;
  }

  return getResolvedCrest(
    qid,
    entity,
  );
}

async function rankSearchResults(
  club:
    Club,
  candidates:
    readonly SearchCandidate[],
): Promise<
  ResolvedClub | null
> {
  if (
    candidates.length ===
    0
  ) {
    return null;
  }

  const entities =
    await loadEntities(
      candidates.map(
        (candidate) =>
          candidate.id,
      ),
    );

  const ranked =
    candidates
      .map(
        (candidate) => {
          const entity =
            entities[
              candidate.id
            ];

          if (
            entity ===
            undefined
          ) {
            return null;
          }

          const resolved =
            getResolvedCrest(
              candidate.id,
              entity,
            );

          if (
            resolved ===
            null
          ) {
            return null;
          }

          return {
            resolved,
            score:
              scoreCandidate({
                clubName:
                  club.clubName,
                candidate,
                entity,
              }),
          };
        },
      )
      .filter(
        (
          value,
        ): value is
          NonNullable<
            typeof value
          > =>
          value !==
          null,
      )
      .sort(
        (
          left,
          right,
        ) =>
          right.score -
          left.score,
      );

  const best =
    ranked[0];

  if (
    best ===
    undefined ||
    best.score <
      30
  ) {
    return null;
  }

  return best.resolved;
}

async function resolveClub(
  club:
    Club,
  overrideQid:
    string | null,
): Promise<
  ResolvedClub | null
> {
  if (
    overrideQid !==
    null
  ) {
    return resolveByQid(
      overrideQid,
    );
  }

  const ptCandidates =
    await searchWikidata(
      club.clubName,
      "pt",
    );

  const fromPortuguese =
    await rankSearchResults(
      club,
      ptCandidates,
    );

  if (
    fromPortuguese !==
    null
  ) {
    return fromPortuguese;
  }

  const enCandidates =
    await searchWikidata(
      club.clubName,
      "en",
    );

  return rankSearchResults(
    club,
    enCandidates,
  );
}

async function getCommonsImageUrl(
  commonsFile:
    string,
): Promise<string> {
  const params =
    new URLSearchParams({
      action:
        "query",
      format:
        "json",
      prop:
        "imageinfo",
      iiprop:
        "url|mime",
      iiurlwidth:
        "256",
      titles:
        `File:${commonsFile}`,
      maxlag:
        "5",
      origin:
        "*",
    });

  const response =
    await fetchJson(
      `${COMMONS_API}?${params.toString()}`,
      commonsResponseSchema,
    );

  const page =
    Object.values(
      response.query.pages,
    )[0];

  const imageInfo =
    page
      ?.imageinfo
      ?.[0];

  if (
    imageInfo ===
    undefined
  ) {
    throw new Error(
      `Commons não retornou imagem para ${commonsFile}.`,
    );
  }

  return (
    imageInfo.thumburl ??
    imageInfo.url
  );
}

function getExtensionFromContentType(
  contentType:
    string | null,
  sourceUrl:
    string,
): string {
  const normalized =
    contentType
      ?.split(
        ";",
      )[0]
      ?.trim()
      .toLowerCase();

  if (
    normalized ===
    "image/svg+xml"
  ) {
    return "svg";
  }

  if (
    normalized ===
    "image/png"
  ) {
    return "png";
  }

  if (
    normalized ===
      "image/jpeg" ||
    normalized ===
      "image/jpg"
  ) {
    return "jpg";
  }

  if (
    normalized ===
    "image/webp"
  ) {
    return "webp";
  }

  if (
    normalized ===
    "image/gif"
  ) {
    return "gif";
  }

  const extension =
    extname(
      new URL(
        sourceUrl,
      ).pathname,
    )
      .replace(
        ".",
        "",
      )
      .toLowerCase();

  return extension ||
    "png";
}

async function removeOldClubFiles(
  clubId: string,
): Promise<void> {
  let entries:
    string[];

  try {
    entries =
      await readdir(
        OUTPUT_DIRECTORY,
      );
  } catch {
    return;
  }

  const prefix =
    `${clubId}.`;

  const oldFiles =
    entries.filter(
      (entry) =>
        entry.startsWith(
          prefix,
        ),
    );

  for (
    const fileName of
      oldFiles
  ) {
    await unlink(
      resolve(
        OUTPUT_DIRECTORY,
        fileName,
      ),
    );
  }
}

async function downloadCrest({
  club,
  resolved,
}: {
  club: Club;
  resolved:
    ResolvedClub;
}): Promise<CatalogEntry> {
  const sourceUrl =
    await getCommonsImageUrl(
      resolved.commonsFile,
    );

  const {
    bytes,
    contentType,
  } =
    await fetchBinary(
      sourceUrl,
    );

  const extension =
    getExtensionFromContentType(
      contentType,
      sourceUrl,
    );

  await removeOldClubFiles(
    club.clubId,
  );

  const fileName =
    `${club.clubId}.${extension}`;

  await writeFile(
    resolve(
      OUTPUT_DIRECTORY,
      fileName,
    ),
    bytes,
  );

  return {
    path:
      `/crests/${fileName}`,
    wikidataId:
      resolved.wikidataId,
    commonsFile:
      resolved.commonsFile,
    property:
      resolved.property,
  };
}

async function saveCatalog(
  catalog:
    Catalog,
): Promise<void> {
  await writeFile(
    CATALOG_PATH,
    `${JSON.stringify(
      catalog,
      null,
      2,
    )}\n`,
    "utf8",
  );
}

async function saveUnresolved(
  unresolved:
    UnresolvedClub[],
): Promise<void> {
  await writeFile(
    UNRESOLVED_PATH,
    `${JSON.stringify(
      unresolved,
      null,
      2,
    )}\n`,
    "utf8",
  );
}

async function main():
  Promise<void> {
  await mkdir(
    OUTPUT_DIRECTORY,
    {
      recursive:
        true,
    },
  );

  const [
    clubs,
    overrides,
    existingCatalog,
    existingUnresolved,
  ] =
    await Promise.all([
      loadClubs(),
      loadOverrides(),
      loadCatalog(),
      loadUnresolved(),
    ]);

  const validClubIds =
    new Set(
      clubs.map(
        (club) =>
          club.clubId,
      ),
    );

  const catalog:
    Catalog = {};

  for (
    const [
      clubId,
      entry,
    ] of Object.entries(
      existingCatalog,
    )
  ) {
    if (
      validClubIds.has(
        clubId,
      )
    ) {
      catalog[
        clubId
      ] =
        entry;
    }
  }

  const unresolvedById =
    new Map<
      string,
      UnresolvedClub
    >(
      existingUnresolved
        .filter(
          (entry) =>
            validClubIds.has(
              entry.clubId,
            ),
        )
        .map(
          (entry) => [
            entry.clubId,
            entry,
          ],
        ),
    );

  console.log(
    `Encontrados ${clubs.length} clubes únicos no players.json.`,
  );

  let cachedCount =
    0;

  let resolvedNow =
    0;

  for (
    let index = 0;
    index <
      clubs.length;
    index += 1
  ) {
    const club =
      clubs[index];

    if (
      club ===
      undefined
    ) {
      continue;
    }

    const existing =
      catalog[
        club.clubId
      ];

    if (
      existing !==
      undefined &&
      await fileExists(
        publicPathToDiskPath(
          existing.path,
        ),
      )
    ) {
      cachedCount +=
        1;

      unresolvedById.delete(
        club.clubId,
      );

      console.log(
        `[${index + 1}/${clubs.length}] ${club.clubName}... cache`,
      );

      continue;
    }

    const overrideQid =
      overrides
        .byClubId[
          club.clubId
        ] ??
      overrides
        .byClubName[
          normalizeText(
            club.clubName,
          )
        ] ??
      null;

    process.stdout.write(
      `[${index + 1}/${clubs.length}] ${club.clubName}... `,
    );

    try {
      const resolved =
        await resolveClub(
          club,
          overrideQid,
        );

      if (
        resolved ===
        null
      ) {
        delete catalog[
          club.clubId
        ];

        unresolvedById.set(
          club.clubId,
          {
            clubId:
              club.clubId,
            clubName:
              club.clubName,
            reason:
              "Nenhum logo/brasão confiável encontrado no Wikidata.",
          },
        );

        await saveUnresolved(
          Array.from(
            unresolvedById.values(),
          ),
        );

        console.log(
          "não resolvido",
        );

        continue;
      }

      const entry =
        await downloadCrest({
          club,
          resolved,
        });

      catalog[
        club.clubId
      ] =
        entry;

      unresolvedById.delete(
        club.clubId,
      );

      resolvedNow +=
        1;

      await Promise.all([
        saveCatalog(
          catalog,
        ),
        saveUnresolved(
          Array.from(
            unresolvedById.values(),
          ),
        ),
      ]);

      console.log(
        `ok (${resolved.wikidataId}, ${resolved.property})`,
      );
    } catch (
      error:
        unknown
    ) {
      const message =
        error instanceof
        Error
          ? error.message
          : "Erro desconhecido.";

      unresolvedById.set(
        club.clubId,
        {
          clubId:
            club.clubId,
          clubName:
            club.clubName,
          reason:
            message,
        },
      );

      await saveUnresolved(
        Array.from(
          unresolvedById.values(),
        ),
      );

      console.log(
        `falhou: ${message}`,
      );
    }
  }

  await Promise.all([
    saveCatalog(
      catalog,
    ),
    saveUnresolved(
      Array.from(
        unresolvedById.values(),
      ),
    ),
  ]);

  console.log("");
  console.log(
    `Já estavam em cache: ${cachedCount}`,
  );
  console.log(
    `Resolvidos nesta execução: ${resolvedNow}`,
  );
  console.log(
    `Escudos disponíveis: ${Object.keys(catalog).length}/${clubs.length}`,
  );

  if (
    unresolvedById.size >
    0
  ) {
    console.log(
      `Ainda não resolvidos: ${unresolvedById.size}`,
    );
    console.log(
      "Veja src/data/club-crests-unresolved.json.",
    );
  } else {
    console.log(
      "Todos os clubes receberam escudo local.",
    );
  }
}

void main().catch(
  (
    error:
      unknown,
  ) => {
    const message =
      error instanceof
      Error
        ? error.message
        : "Erro desconhecido ao processar os escudos.";

    console.error(
      message,
    );

    process.exitCode =
      1;
  },
);
