import {
  readFile,
  writeFile,
} from "node:fs/promises";
import { resolve } from "node:path";

import { z } from "zod";

const PLAYERS_PATH =
  resolve(
    process.cwd(),
    "src/data/players.json",
  );

const PHOTOS_PATH =
  resolve(
    process.cwd(),
    "src/data/player-photos.json",
  );

const CREDITS_PATH =
  resolve(
    process.cwd(),
    "src/data/player-photo-credits.json",
  );

const OVERRIDES_PATH =
  resolve(
    process.cwd(),
    "src/data/player-photo-overrides.json",
  );

const WIKIDATA_API =
  "https://www.wikidata.org/w/api.php";

const WIKIDATA_ENTITY_BASE =
  "https://www.wikidata.org/wiki/Special:EntityData";

const COMMONS_API =
  "https://commons.wikimedia.org/w/api.php";

const THUMBNAIL_WIDTH =
  160;

const REQUEST_DELAY_MS =
  150;

const playerSchema =
  z.object({
    id: z
      .string()
      .min(1),
    name: z
      .string()
      .min(1),
    aliases: z
      .array(
        z.string(),
      ),
  });

const playersSchema =
  z.array(
    playerSchema,
  );

const photosSchema =
  z.record(
    z.string(),
    z.string().url(),
  );

const overridesSchema =
  z.record(
    z.string(),
    z
      .string()
      .regex(
        /^Q\d+$/,
      ),
  );

const creditSchema =
  z.object({
    wikidataId:
      z.string(),
    commonsFile:
      z.string(),
    sourceUrl:
      z.string().url(),
    license:
      z.string(),
    artist:
      z.string(),
  });

const creditsSchema =
  z.record(
    z.string(),
    creditSchema,
  );

const wikidataSearchSchema =
  z.object({
    search: z.array(
      z.object({
        id: z
          .string()
          .regex(
            /^Q\d+$/,
          ),
        label: z
          .string()
          .optional(),
        description: z
          .string()
          .optional(),
        aliases: z
          .array(
            z.string(),
          )
          .optional(),
      }),
    ),
  });

const wikidataEntitySchema =
  z.object({
    entities:
      z.record(
        z.string(),
        z.object({
          claims:
            z
              .object({
                P18: z
                  .array(
                    z.object({
                      mainsnak:
                        z.object({
                          datavalue:
                            z
                              .object({
                                value:
                                  z.string(),
                              })
                              .optional(),
                        }),
                    }),
                  )
                  .optional(),
              })
              .passthrough(),
        }),
      ),
  });

const commonsSchema =
  z.object({
    query: z
      .object({
        pages:
          z.record(
            z.string(),
            z.object({
              imageinfo:
                z
                  .array(
                    z.object({
                      thumburl:
                        z
                          .string()
                          .url()
                          .optional(),
                      descriptionurl:
                        z
                          .string()
                          .url()
                          .optional(),
                      extmetadata:
                        z
                          .object({
                            LicenseShortName:
                              z
                                .object({
                                  value:
                                    z.string(),
                                })
                                .optional(),
                            Artist:
                              z
                                .object({
                                  value:
                                    z.string(),
                                })
                                .optional(),
                          })
                          .optional(),
                    }),
                  )
                  .optional(),
            }),
          ),
      })
      .optional(),
  });

type Player =
  z.infer<
    typeof playerSchema
  >;

type PhotoCredits =
  z.infer<
    typeof creditsSchema
  >;

type WikidataSearchResult =
  z.infer<
    typeof wikidataSearchSchema
  >["search"][number];

type Candidate = {
  id: string;
  score: number;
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
        "Defina WIKIMEDIA_USER_AGENT antes de executar o script.",
        "Exemplo:",
        'WIKIMEDIA_USER_AGENT="Trajetoria/1.0 (mailto:seu-email@exemplo.com)"',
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

function stripHtml(
  value: string,
): string {
  return value
    .replace(
      /<[^>]+>/g,
      " ",
    )
    .replace(
      /\s+/g,
      " ",
    )
    .trim();
}

function isFootballDescription(
  description:
    | string
    | undefined,
): boolean {
  if (
    description ===
    undefined
  ) {
    return false;
  }

  const normalized =
    normalizeText(
      description,
    );

  return (
    normalized.includes(
      "footballer",
    ) ||
    normalized.includes(
      "football player",
    ) ||
    normalized.includes(
      "association football",
    ) ||
    normalized.includes(
      "soccer player",
    ) ||
    normalized.includes(
      "futebolista",
    ) ||
    normalized.includes(
      "jogador de futebol",
    )
  );
}

function scoreCandidate(
  player: Player,
  result:
    WikidataSearchResult,
): number {
  if (
    !isFootballDescription(
      result.description,
    )
  ) {
    return 0;
  }

  const playerName =
    normalizeText(
      player.name,
    );

  const playerAliases =
    player.aliases.map(
      normalizeText,
    );

  const label =
    normalizeText(
      result.label ?? "",
    );

  const resultAliases =
    (
      result.aliases ??
      []
    ).map(
      normalizeText,
    );

  let score = 5;

  if (
    label ===
    playerName
  ) {
    score += 6;
  }

  if (
    playerAliases.includes(
      label,
    )
  ) {
    score += 4;
  }

  if (
    resultAliases.includes(
      playerName,
    )
  ) {
    score += 3;
  }

  if (
    resultAliases.some(
      (alias) =>
        playerAliases.includes(
          alias,
        ),
    )
  ) {
    score += 2;
  }

  return score;
}

async function fetchJson<T>(
  url: string,
  schema: z.ZodType<T>,
): Promise<T> {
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

async function readJsonFile<T>(
  path: string,
  schema: z.ZodType<T>,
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

async function writeJsonFile(
  path: string,
  value: unknown,
): Promise<void> {
  await writeFile(
    path,
    `${JSON.stringify(
      value,
      null,
      2,
    )}\n`,
    "utf8",
  );
}

async function searchWikidata(
  query: string,
  language:
    | "en"
    | "pt",
): Promise<
  WikidataSearchResult[]
> {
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
      language,
      uselang:
        language,
      search:
        query,
    });

  const result =
    await fetchJson(
      `${WIKIDATA_API}?${params.toString()}`,
      wikidataSearchSchema,
    );

  return result.search;
}

function chooseCandidate(
  player: Player,
  results:
    WikidataSearchResult[],
): string | null {
  const candidates:
    Candidate[] =
    results
      .map(
        (result) => ({
          id:
            result.id,
          score:
            scoreCandidate(
              player,
              result,
            ),
        }),
      )
      .filter(
        (candidate) =>
          candidate.score >=
          10,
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
    candidates[0];

  if (
    best ===
    undefined
  ) {
    return null;
  }

  const second =
    candidates[1];

  if (
    second !==
      undefined &&
    second.score ===
      best.score
  ) {
    return null;
  }

  return best.id;
}

async function findWikidataId(
  player: Player,
): Promise<string | null> {
  const queries = [
    player.name,
    ...player.aliases.slice(
      0,
      2,
    ),
  ];

  const seen =
    new Set<string>();

  for (
    const query of queries
  ) {
    const normalized =
      normalizeText(
        query,
      );

    if (
      normalized.length ===
        0 ||
      seen.has(
        normalized,
      )
    ) {
      continue;
    }

    seen.add(
      normalized,
    );

    const english =
      await searchWikidata(
        query,
        "en",
      );

    const englishCandidate =
      chooseCandidate(
        player,
        english,
      );

    if (
      englishCandidate !==
      null
    ) {
      return englishCandidate;
    }

    const portuguese =
      await searchWikidata(
        query,
        "pt",
      );

    const portugueseCandidate =
      chooseCandidate(
        player,
        portuguese,
      );

    if (
      portugueseCandidate !==
      null
    ) {
      return portugueseCandidate;
    }
  }

  return null;
}

async function getCommonsFileName(
  wikidataId: string,
): Promise<string | null> {
  const entity =
    await fetchJson(
      `${WIKIDATA_ENTITY_BASE}/${wikidataId}.json`,
      wikidataEntitySchema,
    );

  const item =
    entity.entities[
      wikidataId
    ];

  if (
    item ===
    undefined
  ) {
    return null;
  }

  const imageClaim =
    item.claims.P18?.[0];

  const value =
    imageClaim
      ?.mainsnak
      .datavalue
      ?.value;

  return (
    value ??
    null
  );
}

async function getCommonsPhoto(
  fileName: string,
): Promise<{
  photoUrl: string;
  sourceUrl: string;
  license: string;
  artist: string;
} | null> {
  const params =
    new URLSearchParams({
      action:
        "query",
      format:
        "json",
      prop:
        "imageinfo",
      iiprop:
        "url|extmetadata",
      iiurlwidth:
        String(
          THUMBNAIL_WIDTH,
        ),
      iiextmetadatafilter:
        "LicenseShortName|Artist",
      titles:
        `File:${fileName}`,
    });

  const result =
    await fetchJson(
      `${COMMONS_API}?${params.toString()}`,
      commonsSchema,
    );

  const pages =
    result.query
      ?.pages;

  if (
    pages ===
    undefined
  ) {
    return null;
  }

  const page =
    Object.values(
      pages,
    )[0];

  const imageInfo =
    page
      ?.imageinfo?.[0];

  if (
    imageInfo
      ?.thumburl ===
      undefined ||
    imageInfo
      .descriptionurl ===
      undefined
  ) {
    return null;
  }

  return {
    photoUrl:
      imageInfo.thumburl,
    sourceUrl:
      imageInfo.descriptionurl,
    license:
      imageInfo
        .extmetadata
        ?.LicenseShortName
        ?.value ??
      "Desconhecida",
    artist:
      stripHtml(
        imageInfo
          .extmetadata
          ?.Artist
          ?.value ??
          "Não informado",
      ),
  };
}

function orderRecord<T>(
  players: Player[],
  values:
    Record<string, T>,
): Record<string, T> {
  const ordered:
    Record<string, T> =
    {};

  for (
    const player of players
  ) {
    const value =
      values[
        player.id
      ];

    if (
      value !==
      undefined
    ) {
      ordered[
        player.id
      ] =
        value;
    }
  }

  return ordered;
}

async function main():
  Promise<void> {
  const [
    players,
    existingPhotos,
    existingCredits,
    overrides,
  ] =
    await Promise.all([
      readJsonFile(
        PLAYERS_PATH,
        playersSchema,
      ),
      readJsonFile(
        PHOTOS_PATH,
        photosSchema,
      ),
      readJsonFile(
        CREDITS_PATH,
        creditsSchema,
      ),
      readJsonFile(
        OVERRIDES_PATH,
        overridesSchema,
      ),
    ]);

  const refresh =
    process.argv.includes(
      "--refresh",
    );

  const photos = {
    ...existingPhotos,
  };

  const credits:
    PhotoCredits = {
    ...existingCredits,
  };

  const unresolved:
    string[] = [];

  let found =
    0;

  let skipped =
    0;

  for (
    const player of players
  ) {
    if (
      !refresh &&
      photos[
        player.id
      ] !== undefined
    ) {
      skipped += 1;

      console.log(
        `↷ ${player.name} — já possui foto`,
      );

      continue;
    }

    console.log(
      `→ ${player.name}`,
    );

    try {
      const override =
        overrides[
          player.id
        ];

      const wikidataId =
        override ??
        await findWikidataId(
          player,
        );

      if (
        wikidataId ===
        null
      ) {
        unresolved.push(
          player.id,
        );

        console.log(
          "  ? Wikidata ambíguo ou não encontrado",
        );

        continue;
      }

      const commonsFile =
        await getCommonsFileName(
          wikidataId,
        );

      if (
        commonsFile ===
        null
      ) {
        unresolved.push(
          player.id,
        );

        console.log(
          "  ? Item sem imagem P18",
        );

        continue;
      }

      const photo =
        await getCommonsPhoto(
          commonsFile,
        );

      if (
        photo ===
        null
      ) {
        unresolved.push(
          player.id,
        );

        console.log(
          "  ? Imagem não encontrada no Commons",
        );

        continue;
      }

      photos[
        player.id
      ] =
        photo.photoUrl;

      credits[
        player.id
      ] = {
        wikidataId,
        commonsFile,
        sourceUrl:
          photo.sourceUrl,
        license:
          photo.license,
        artist:
          photo.artist,
      };

      found += 1;

      console.log(
        `  ✓ ${wikidataId} → ${commonsFile}`,
      );

      await Promise.all([
        writeJsonFile(
          PHOTOS_PATH,
          orderRecord(
            players,
            photos,
          ),
        ),
        writeJsonFile(
          CREDITS_PATH,
          orderRecord(
            players,
            credits,
          ),
        ),
      ]);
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
    "Fotos concluídas.",
  );

  console.log(
    `Novas/atualizadas: ${found}`,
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
      "Jogadores para revisão:",
    );

    for (
      const playerId of
      unresolved
    ) {
      console.log(
        `- ${playerId}`,
      );
    }

    console.log("");

    console.log(
      "Para resolver manualmente, coloque o QID correto em:",
    );

    console.log(
      "src/data/player-photo-overrides.json",
    );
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