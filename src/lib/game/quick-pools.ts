import type {
  Player,
} from "@/lib/game/types";

export const MIN_QUICK_POOL_SIZE =
  6;

export type QuickPoolId =
  | "all"
  | "brazil"
  | "top-five"
  | "premier-league"
  | "la-liga"
  | "bundesliga"
  | "serie-a"
  | "ligue-1"
  | "big-clubs"
  | `nationality:${string}`;

export type QuickPoolOption = {
  id: QuickPoolId;
  label: string;
  description: string;
  count: number;
};

type GeoBox = {
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
};

const BRAZIL_BOX:
  GeoBox = {
    minLat: -33.8,
    maxLat: 5.3,
    minLng: -74.0,
    maxLng: -34.7,
  };

const LEAGUE_BOXES:
  Readonly<
    Record<
      Exclude<
        QuickPoolId,
        | "all"
        | "brazil"
        | "top-five"
        | "big-clubs"
        | `nationality:${string}`
      >,
      GeoBox
    >
  > = {
    "premier-league": {
      minLat: 49.8,
      maxLat: 55.9,
      minLng: -6.5,
      maxLng: 2.0,
    },
    "la-liga": {
      minLat: 35.7,
      maxLat: 43.9,
      minLng: -9.6,
      maxLng: 4.5,
    },
    bundesliga: {
      minLat: 47.2,
      maxLat: 55.1,
      minLng: 5.8,
      maxLng: 15.1,
    },
    "serie-a": {
      minLat: 36.5,
      maxLat: 47.1,
      minLng: 6.6,
      maxLng: 18.8,
    },
    "ligue-1": {
      minLat: 41.3,
      maxLat: 51.3,
      minLng: -5.3,
      maxLng: 9.7,
    },
  };

const BIG_CLUB_ALIASES =
  [
    "real madrid",
    "barcelona",
    "atletico madrid",
    "bayern munich",
    "bayern munchen",
    "borussia dortmund",
    "manchester united",
    "manchester city",
    "liverpool",
    "arsenal",
    "chelsea",
    "tottenham hotspur",
    "juventus",
    "internazionale",
    "inter milan",
    "ac milan",
    "milan",
    "napoli",
    "paris saint germain",
    "olympique de marseille",
    "ajax",
    "psv",
    "feyenoord",
    "benfica",
    "porto",
    "sporting",
    "celtic",
    "rangers",
    "flamengo",
    "palmeiras",
    "corinthians",
    "sao paulo",
    "santos",
    "atletico mineiro",
    "cruzeiro",
    "gremio",
    "internacional",
    "boca juniors",
    "river plate",
  ] as const;

const STATIC_POOL_META:
  ReadonlyArray<
    Omit<
      QuickPoolOption,
      "count"
    >
  > = [
    {
      id: "all",
      label: "Livre",
      description:
        "Todos os jogadores disponíveis no modo Rápido.",
    },
    {
      id: "brazil",
      label: "Futebol brasileiro",
      description:
        "Jogadores que passaram por pelo menos um clube localizado no Brasil.",
    },
    {
      id: "top-five",
      label: "Top 5 ligas",
      description:
        "Jogadores com passagem pelo futebol de Inglaterra, Espanha, Alemanha, Itália ou França.",
    },
    {
      id:
        "premier-league",
      label:
        "Premier League",
      description:
        "Jogadores com passagem por clubes localizados na Inglaterra.",
    },
    {
      id: "la-liga",
      label: "La Liga",
      description:
        "Jogadores com passagem por clubes localizados na Espanha.",
    },
    {
      id: "bundesliga",
      label: "Bundesliga",
      description:
        "Jogadores com passagem por clubes localizados na Alemanha.",
    },
    {
      id: "serie-a",
      label: "Serie A",
      description:
        "Jogadores com passagem por clubes localizados na Itália.",
    },
    {
      id: "ligue-1",
      label: "Ligue 1",
      description:
        "Jogadores com passagem por clubes localizados na França.",
    },
    {
      id: "big-clubs",
      label: "Grandes clubes",
      description:
        "Jogadores que passaram por pelo menos um gigante selecionado do futebol mundial.",
    },
  ];

export function normalizeQuickText(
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

function isInsideGeoBox(
  lat: number,
  lng: number,
  box: GeoBox,
): boolean {
  return (
    lat >=
      box.minLat &&
    lat <=
      box.maxLat &&
    lng >=
      box.minLng &&
    lng <=
      box.maxLng
  );
}

function playerHasStopInside(
  player: Player,
  box: GeoBox,
): boolean {
  return player.career.some(
    (stop) =>
      isInsideGeoBox(
        stop.lat,
        stop.lng,
        box,
      ),
  );
}

function playerHasTopFiveStop(
  player: Player,
): boolean {
  return Object.values(
    LEAGUE_BOXES,
  ).some(
    (box) =>
      playerHasStopInside(
        player,
        box,
      ),
  );
}

function matchesBigClubAlias(
  clubName: string,
): boolean {
  const normalized =
    normalizeQuickText(
      clubName,
    );

  return BIG_CLUB_ALIASES.some(
    (alias) =>
      normalized ===
        alias ||
      normalized.startsWith(
        `${alias} `,
      ) ||
      normalized.endsWith(
        ` ${alias}`,
      ) ||
      normalized.includes(
        ` ${alias} `,
      ),
  );
}

function playerHasBigClub(
  player: Player,
): boolean {
  return player.career.some(
    (stop) =>
      matchesBigClubAlias(
        stop.clubName,
      ),
  );
}

function getNationalityFromPoolId(
  poolId:
    QuickPoolId,
): string | null {
  if (
    !poolId.startsWith(
      "nationality:",
    )
  ) {
    return null;
  }

  return poolId.slice(
    "nationality:"
      .length,
  );
}

function isLeaguePoolId(
  poolId:
    QuickPoolId,
): poolId is
  keyof typeof LEAGUE_BOXES {
  return (
    poolId ===
      "premier-league" ||
    poolId ===
      "la-liga" ||
    poolId ===
      "bundesliga" ||
    poolId ===
      "serie-a" ||
    poolId ===
      "ligue-1"
  );
}

export function filterQuickPlayers(
  players:
    readonly Player[],
  poolId:
    QuickPoolId,
): Player[] {
  if (
    poolId ===
    "all"
  ) {
    return [
      ...players,
    ];
  }

  if (
    poolId ===
    "brazil"
  ) {
    return players.filter(
      (player) =>
        playerHasStopInside(
          player,
          BRAZIL_BOX,
        ),
    );
  }

  if (
    poolId ===
    "top-five"
  ) {
    return players.filter(
      playerHasTopFiveStop,
    );
  }

  if (
    poolId ===
    "big-clubs"
  ) {
    return players.filter(
      playerHasBigClub,
    );
  }

  if (
    isLeaguePoolId(
      poolId,
    )
  ) {
    const box =
      LEAGUE_BOXES[
        poolId
      ];

    return players.filter(
      (player) =>
        playerHasStopInside(
          player,
          box,
        ),
    );
  }

  const nationality =
    getNationalityFromPoolId(
      poolId,
    );

  if (
    nationality ===
    null
  ) {
    return [];
  }

  const normalizedNationality =
    normalizeQuickText(
      nationality,
    );

  return players.filter(
    (player) =>
      normalizeQuickText(
        player.nationality,
      ) ===
      normalizedNationality,
  );
}

export function getQuickPoolCount(
  players:
    readonly Player[],
  poolId:
    QuickPoolId,
): number {
  return filterQuickPlayers(
    players,
    poolId,
  ).length;
}

export function isQuickPoolPlayable(
  players:
    readonly Player[],
  poolId:
    QuickPoolId,
): boolean {
  return (
    getQuickPoolCount(
      players,
      poolId,
    ) >=
    MIN_QUICK_POOL_SIZE
  );
}

export function getQuickPoolOptions(
  players:
    readonly Player[],
): QuickPoolOption[] {
  return STATIC_POOL_META.map(
    (option) => ({
      ...option,
      count:
        getQuickPoolCount(
          players,
          option.id,
        ),
    }),
  );
}

export function getQuickNationalityOptions(
  players:
    readonly Player[],
): QuickPoolOption[] {
  const counts =
    new Map<
      string,
      {
        label: string;
        count: number;
      }
    >();

  for (
    const player of
      players
  ) {
    const label =
      player.nationality
        .trim();

    if (
      label.length ===
      0
    ) {
      continue;
    }

    const key =
      normalizeQuickText(
        label,
      );

    const existing =
      counts.get(
        key,
      );

    counts.set(
      key,
      {
        label:
          existing
            ?.label ??
          label,
        count:
          (
            existing
              ?.count ??
            0
          ) + 1,
      },
    );
  }

  return Array.from(
    counts.entries(),
  )
    .filter(
      (
        [
          ,
          value,
        ],
      ) =>
        value.count >=
        MIN_QUICK_POOL_SIZE,
    )
    .map(
      (
        [
          key,
          value,
        ],
      ): QuickPoolOption => {
        const id:
          QuickPoolId =
          `nationality:${key}`;

        return {
          id,
          label:
            value.label,
          description:
            `Apenas jogadores de nacionalidade ${value.label}.`,
          count:
            value.count,
        };
      },
    )
    .sort(
      (
        left,
        right,
      ) =>
        left.label.localeCompare(
          right.label,
          "pt-BR",
        ),
    );
}

export function pickQuickTarget({
  players,
  poolId,
  previousPlayerId = null,
  random = Math.random,
}: {
  players:
    readonly Player[];
  poolId:
    QuickPoolId;
  previousPlayerId?:
    string | null;
  random?:
    () => number;
}): Player | null {
  const pool =
    filterQuickPlayers(
      players,
      poolId,
    );

  if (
    pool.length ===
    0
  ) {
    return null;
  }

  const candidates =
    pool.length > 1 &&
    previousPlayerId !==
      null
      ? pool.filter(
          (player) =>
            player.id !==
            previousPlayerId,
        )
      : pool;

  const source =
    candidates.length >
    0
      ? candidates
      : pool;

  const rawIndex =
    Math.floor(
      random() *
        source.length,
    );

  const index =
    Math.min(
      source.length - 1,
      Math.max(
        0,
        rawIndex,
      ),
    );

  return (
    source[index] ??
    null
  );
}
