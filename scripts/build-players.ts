import { writeFile } from "node:fs/promises";
import { resolve } from "node:path";

import {
  buildCareerTimeline,
  type CareerInterval,
  type CareerTimelineStop,
} from "./career-timeline";
import {
  CURATED_PLAYERS,
  type CuratedPlayer,
} from "./curated-player-ids";
import { playersSchema } from "../src/lib/game/schema";

const WIKIDATA_ENDPOINT =
  "https://query.wikidata.org/sparql";

const OUTPUT_PATH = resolve(
  process.cwd(),
  "scripts",
  "players.generated.json",
);

const REQUEST_DELAY_MS = 750;

type SparqlBindingValue = {
  type: string;
  value: string;
};

type SparqlBinding = {
  club?: SparqlBindingValue;
  clubLabel?: SparqlBindingValue;
  start?: SparqlBindingValue;
  startPrecision?: SparqlBindingValue;
  end?: SparqlBindingValue;
  endPrecision?: SparqlBindingValue;
  stadium?: SparqlBindingValue;
  stadiumLabel?: SparqlBindingValue;
  coordinate?: SparqlBindingValue;
  sitelinks?: SparqlBindingValue;
};

type SparqlResponse = {
  results: {
    bindings: SparqlBinding[];
  };
};

type RawCareerStop = {
  clubId: string;
  clubName: string;
  latitude: number | null;
  longitude: number | null;
  startDate: string | null;
  endDate: string | null;
};

type GeneratedCareerStop = {
  clubId: string;
  clubName: string;
  lat: number;
  lng: number;
  startYear: number;
  endYear: number | null;
};

type GeneratedPlayer = {
  id: string;
  name: string;
  aliases: string[];
  nationality: string;
  position: string;
  fame: number;
  career: GeneratedCareerStop[];
};

type PlayerWithSitelinks = {
  player: GeneratedPlayer;
  sitelinks: number;
};

function sleep(
  milliseconds: number,
): Promise<void> {
  return new Promise((resolvePromise) => {
    setTimeout(
      resolvePromise,
      milliseconds,
    );
  });
}

function extractEntityId(
  url: string,
): string {
  const parts = url.split("/");
  const id = parts.at(-1);

  if (
    id === undefined ||
    id === ""
  ) {
    throw new Error(
      `Unable to extract Wikidata ID from: ${url}`,
    );
  }

  return id;
}

function slugify(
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
      "-",
    )
    .replace(
      /^-+|-+$/g,
      "",
    );
}

function parsePrecision(
  value: string | undefined,
): number | null {
  if (value === undefined) {
    return null;
  }

  const precision =
    Number(value);

  return Number.isInteger(
    precision,
  )
    ? precision
    : null;
}

function getLastDayOfMonth(
  year: number,
  month: number,
): number {
  return new Date(
    Date.UTC(
      year,
      month,
      0,
    ),
  ).getUTCDate();
}

function normalizeTimeValue({
  value,
  precision,
  boundary,
}: {
  value: string | undefined;
  precision: number | null;
  boundary: "start" | "end";
}): string | null {
  if (value === undefined) {
    return null;
  }

  const date =
    value.slice(0, 10);

  const match =
    /^(\d{4})-(\d{2})-(\d{2})$/.exec(
      date,
    );

  if (match === null) {
    return null;
  }

  const yearText =
    match[1];

  const monthText =
    match[2];

  const dayText =
    match[3];

  if (
    yearText === undefined ||
    monthText === undefined ||
    dayText === undefined
  ) {
    return null;
  }

  const year =
    Number(yearText);

  const month =
    Number(monthText);

  const day =
    Number(dayText);

  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day)
  ) {
    return null;
  }

  if (
    precision === null ||
    precision >= 11
  ) {
    return date;
  }

  if (precision === 10) {
    if (boundary === "start") {
      return `${yearText}-${monthText}-01`;
    }

    const lastDay =
      getLastDayOfMonth(
        year,
        month,
      );

    return `${yearText}-${monthText}-${String(
      lastDay,
    ).padStart(2, "0")}`;
  }

  if (precision <= 9) {
    if (boundary === "start") {
      return `${yearText}-01-01`;
    }

    return `${yearText}-12-31`;
  }

  return date;
}

function getYear(
  date: string | null,
): number | null {
  if (date === null) {
    return null;
  }

  const year =
    Number(
      date.slice(0, 4),
    );

  if (
    !Number.isInteger(year)
  ) {
    return null;
  }

  return year;
}

function parseCoordinate(
  value: string | undefined,
): {
  latitude: number | null;
  longitude: number | null;
} {
  if (value === undefined) {
    return {
      latitude: null,
      longitude: null,
    };
  }

  const match =
    /^Point\(([-\d.]+) ([-\d.]+)\)$/.exec(
      value,
    );

  if (match === null) {
    return {
      latitude: null,
      longitude: null,
    };
  }

  const longitudeText =
    match[1];

  const latitudeText =
    match[2];

  if (
    longitudeText === undefined ||
    latitudeText === undefined
  ) {
    return {
      latitude: null,
      longitude: null,
    };
  }

  const longitude =
    Number(longitudeText);

  const latitude =
    Number(latitudeText);

  if (
    !Number.isFinite(longitude) ||
    !Number.isFinite(latitude)
  ) {
    return {
      latitude: null,
      longitude: null,
    };
  }

  return {
    latitude,
    longitude,
  };
}

function createQuery(
  playerId: string,
): string {
  return `
SELECT
  ?club
  ?clubLabel
  ?start
  ?startPrecision
  ?end
  ?endPrecision
  ?stadium
  ?stadiumLabel
  ?coordinate
  ?sitelinks
WHERE {
  VALUES ?player {
    wd:${playerId}
  }

  ?player p:P54 ?clubStatement.
  ?clubStatement ps:P54 ?club.

  FILTER NOT EXISTS {
    ?club wdt:P31/wdt:P279* wd:Q6979593.
  }

  FILTER NOT EXISTS {
    ?club wdt:P31/wdt:P279* wd:Q2412834.
  }

  OPTIONAL {
    ?clubStatement pqv:P580 ?startValue.
    ?startValue
      wikibase:timeValue ?start;
      wikibase:timePrecision ?startPrecision.
  }

  OPTIONAL {
    ?clubStatement pqv:P582 ?endValue.
    ?endValue
      wikibase:timeValue ?end;
      wikibase:timePrecision ?endPrecision.
  }

  OPTIONAL {
    ?club wdt:P115 ?stadium.
    ?stadium wdt:P625 ?coordinate.
  }

  OPTIONAL {
    ?player wikibase:sitelinks ?sitelinks.
  }

  SERVICE wikibase:label {
    bd:serviceParam wikibase:language "pt,en".
  }
}
ORDER BY ?start ?end
`;
}

async function fetchPlayerBindings(
  playerId: string,
): Promise<SparqlBinding[]> {
  const query =
    createQuery(
      playerId,
    );

  const url = new URL(
    WIKIDATA_ENDPOINT,
  );

  url.searchParams.set(
    "query",
    query,
  );

  url.searchParams.set(
    "format",
    "json",
  );

  const response =
    await fetch(
      url,
      {
        headers: {
          Accept:
            "application/sparql-results+json",
          "User-Agent":
            "Trajetoria/0.1 (local-development; Wikidata data builder)",
        },
      },
    );

  if (!response.ok) {
    throw new Error(
      `Wikidata request failed for ${playerId}: ${response.status} ${response.statusText}`,
    );
  }

  const data: unknown =
    await response.json();

  if (
    typeof data !== "object" ||
    data === null ||
    !("results" in data)
  ) {
    throw new Error(
      `Unexpected Wikidata response for ${playerId}.`,
    );
  }

  return (
    data as SparqlResponse
  ).results.bindings;
}

function deduplicateCareerRows(
  rows: RawCareerStop[],
): RawCareerStop[] {
  const unique =
    new Map<
      string,
      RawCareerStop
    >();

  for (const row of rows) {
    const key = [
      row.clubId,
      row.startDate ?? "",
      row.endDate ?? "",
    ].join("|");

    const existing =
      unique.get(key);

    if (
      existing === undefined
    ) {
      unique.set(
        key,
        row,
      );

      continue;
    }

    const existingHasCoordinates =
      existing.latitude !== null &&
      existing.longitude !== null;

    const rowHasCoordinates =
      row.latitude !== null &&
      row.longitude !== null;

    if (
      !existingHasCoordinates &&
      rowHasCoordinates
    ) {
      unique.set(
        key,
        row,
      );
    }
  }

  return [
    ...unique.values(),
  ];
}

function normalizeCareerRows(
  bindings: SparqlBinding[],
  excludedClubIds: string[],
): RawCareerStop[] {
  const exclusions =
    new Set(
      excludedClubIds,
    );

  const rows:
    RawCareerStop[] = [];

  for (
    const binding of bindings
  ) {
    const clubUrl =
      binding.club?.value;

    const clubName =
      binding.clubLabel?.value;

    if (
      clubUrl === undefined ||
      clubName === undefined
    ) {
      continue;
    }

    const clubId =
      extractEntityId(
        clubUrl,
      );

    if (
      exclusions.has(
        clubId,
      )
    ) {
      continue;
    }

    const coordinate =
      parseCoordinate(
        binding.coordinate
          ?.value,
      );

    const startPrecision =
      parsePrecision(
        binding.startPrecision
          ?.value,
      );

    const endPrecision =
      parsePrecision(
        binding.endPrecision
          ?.value,
      );

    rows.push({
      clubId,
      clubName,
      latitude:
        coordinate.latitude,
      longitude:
        coordinate.longitude,
      startDate:
        normalizeTimeValue({
          value:
            binding.start?.value,
          precision:
            startPrecision,
          boundary:
            "start",
        }),
      endDate:
        normalizeTimeValue({
          value:
            binding.end?.value,
          precision:
            endPrecision,
          boundary:
            "end",
        }),
    });
  }

  return deduplicateCareerRows(
    rows,
  );
}

function toCareerIntervals(
  rows: RawCareerStop[],
): CareerInterval[] {
  return rows.filter(
    (
      row,
    ): row is RawCareerStop & {
      latitude: number;
      longitude: number;
      startDate: string;
    } =>
      row.latitude !== null &&
      row.longitude !== null &&
      row.startDate !== null,
  );
}

function toGeneratedCareer(
  timeline: CareerTimelineStop[],
): GeneratedCareerStop[] {
  return timeline.map(
    (stop) => {
      const startYear =
        getYear(
          stop.startDate,
        );

      if (
        startYear === null
      ) {
        throw new Error(
          `Invalid start date for ${stop.clubName}: ${stop.startDate}`,
        );
      }

      const endYear =
        getYear(
          stop.endDate,
        );

      if (
        endYear !== null &&
        endYear < startYear
      ) {
        throw new Error(
          `Invalid generated period for ${stop.clubName}: ${stop.startDate} → ${stop.endDate}`,
        );
      }

      return {
        clubId:
          stop.clubId.toLowerCase(),
        clubName:
          stop.clubName,
        lat:
          stop.latitude,
        lng:
          stop.longitude,
        startYear,
        endYear,
      };
    },
  );
}

function getSitelinks(
  bindings: SparqlBinding[],
): number {
  const raw =
    bindings.find(
      (binding) =>
        binding.sitelinks
          ?.value !== undefined,
    )?.sitelinks?.value;

  if (
    raw === undefined
  ) {
    return 0;
  }

  const value =
    Number(raw);

  return Number.isFinite(
    value,
  )
    ? value
    : 0;
}

async function buildPlayer(
  curatedPlayer: CuratedPlayer,
): Promise<PlayerWithSitelinks> {
  const bindings =
    await fetchPlayerBindings(
      curatedPlayer.wikidataId,
    );

  const rawCareer =
    normalizeCareerRows(
      bindings,
      curatedPlayer.excludedClubIds,
    );

  const intervals =
    toCareerIntervals(
      rawCareer,
    );

  const timeline =
    buildCareerTimeline(
      intervals,
    );

  const career =
    toGeneratedCareer(
      timeline,
    );

  if (
    career.length < 3
  ) {
    throw new Error(
      `${curatedPlayer.name} has fewer than 3 valid club career stops after timeline reconstruction.`,
    );
  }

  return {
    sitelinks:
      getSitelinks(
        bindings,
      ),
    player: {
      id: slugify(
        curatedPlayer.name,
      ),
      name:
        curatedPlayer.name,
      aliases:
        curatedPlayer.aliases,
      nationality:
        curatedPlayer.nationality,
      position:
        curatedPlayer.position,
      fame: 0,
      career,
    },
  };
}

function normalizeFame(
  players: PlayerWithSitelinks[],
): GeneratedPlayer[] {
  const sitelinks =
    players.map(
      (item) =>
        item.sitelinks,
    );

  const min =
    Math.min(
      ...sitelinks,
    );

  const max =
    Math.max(
      ...sitelinks,
    );

  return players.map(
    ({
      player,
      sitelinks: value,
    }) => {
      const fame =
        max === min
          ? 1
          : (value - min) /
            (max - min);

      return {
        ...player,
        fame:
          Math.round(
            fame * 1000,
          ) / 1000,
      };
    },
  );
}

async function main(): Promise<void> {
  const built:
    PlayerWithSitelinks[] =
      [];

  for (
    const [
      index,
      curatedPlayer,
    ] of CURATED_PLAYERS.entries()
  ) {
    console.log(
      `[${index + 1}/${CURATED_PLAYERS.length}] ${curatedPlayer.name}...`,
    );

    const result =
      await buildPlayer(
        curatedPlayer,
      );

    built.push(
      result,
    );

    console.log(
      `  ${result.player.career.length} paradas na linha do tempo | ${result.sitelinks} sitelinks`,
    );

    if (
      index <
      CURATED_PLAYERS.length -
        1
    ) {
      await sleep(
        REQUEST_DELAY_MS,
      );
    }
  }

  const generatedPlayers =
    normalizeFame(
      built,
    );

  const validation =
    playersSchema.safeParse(
      generatedPlayers,
    );

  if (
    !validation.success
  ) {
    throw new Error(
      [
        "Generated player data failed schema validation.",
        JSON.stringify(
          validation.error.format(),
          null,
          2,
        ),
      ].join("\n"),
    );
  }

  await writeFile(
    OUTPUT_PATH,
    `${JSON.stringify(
      validation.data,
      null,
      2,
    )}\n`,
    "utf8",
  );

  console.log("");

  console.log(
    `Schema validado: ${validation.data.length} jogadores.`,
  );

  console.log(
    `Gerado: ${OUTPUT_PATH}`,
  );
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
        "Unknown build error.",
      );
    }

    process.exitCode = 1;
  },
);