import type {
  AttemptNumber,
  Clue,
} from "@/lib/game/clues";
import type {
  Player,
} from "@/lib/game/types";

export const GAME_DIFFICULTIES =
  [
    "easy",
    "medium",
    "hard",
  ] as const;

export type GameDifficulty =
  (typeof GAME_DIFFICULTIES)[number];

export type GameDifficultyOption = {
  id: GameDifficulty;
  label: string;
  description: string;
  clueDescription: string;
  scoreMultiplier: number;
};

const MIN_DIFFICULTY_POOL_SIZE =
  6;

const EASY_POOL_RATIO =
  0.27;

const MEDIUM_POOL_RATIO =
  0.6;

const CLUES_BY_DIFFICULTY:
  Readonly<
    Record<
      GameDifficulty,
      Readonly<
        Record<
          AttemptNumber,
          readonly Clue[]
        >
      >
    >
  > = {
    easy: {
      1: [
        "route",
        "debut-decade",
      ],
      2: [
        "route",
        "debut-decade",
        "position",
      ],
      3: [
        "route",
        "debut-decade",
        "position",
        "nationality",
      ],
      4: [
        "route",
        "debut-decade",
        "position",
        "nationality",
        "clubs",
      ],
      5: [
        "route",
        "debut-decade",
        "position",
        "nationality",
        "clubs",
        "years",
      ],
      6: [
        "route",
        "debut-decade",
        "position",
        "nationality",
        "clubs",
        "years",
      ],
    },
    medium: {
      1: [
        "route",
      ],
      2: [
        "route",
        "debut-decade",
      ],
      3: [
        "route",
        "debut-decade",
        "position",
      ],
      4: [
        "route",
        "debut-decade",
        "position",
        "nationality",
      ],
      5: [
        "route",
        "debut-decade",
        "position",
        "nationality",
        "clubs",
      ],
      6: [
        "route",
        "debut-decade",
        "position",
        "nationality",
        "clubs",
        "years",
      ],
    },
    hard: {
      1: [
        "route",
      ],
      2: [
        "route",
      ],
      3: [
        "route",
        "debut-decade",
      ],
      4: [
        "route",
        "debut-decade",
        "position",
      ],
      5: [
        "route",
        "debut-decade",
        "position",
        "nationality",
      ],
      6: [
        "route",
        "debut-decade",
        "position",
        "nationality",
        "clubs",
      ],
    },
  };

export const DEFAULT_GAME_DIFFICULTY:
  GameDifficulty =
  "medium";

export const GAME_DIFFICULTY_OPTIONS:
  readonly GameDifficultyOption[] =
  [
    {
      id:
        "easy",
      label:
        "Fácil",
      description:
        "Prioriza os jogadores mais conhecidos e entrega pistas mais cedo.",
      clueDescription:
        "Clubes visíveis no mapa desde o início; década na 1ª; anos na 5ª.",
      scoreMultiplier:
        0.6,
    },
    {
      id:
        "medium",
      label:
        "Médio",
      description:
        "Equilíbrio entre nomes populares, variedade e pistas progressivas.",
      clueDescription:
        "Progressão padrão: clubes na 5ª e anos na 6ª tentativa.",
      scoreMultiplier:
        1,
    },
    {
      id:
        "hard",
      label:
        "Difícil",
      description:
        "Usa todo o pool e segura as informações mais reveladoras por mais tempo.",
      clueDescription:
        "Sem primeiro clube no mapa; clubes só na 6ª e anos permanecem ocultos.",
      scoreMultiplier:
        1.5,
    },
  ];

export function getGameDifficultyOption(
  difficulty:
    GameDifficulty,
): GameDifficultyOption {
  const option =
    GAME_DIFFICULTY_OPTIONS
      .find(
        (item) =>
          item.id ===
          difficulty,
      );

  if (
    option ===
    undefined
  ) {
    throw new Error(
      "Dificuldade inválida.",
    );
  }

  return option;
}

export function getAvailableCluesForDifficulty({
  difficulty,
  attempt,
}: {
  difficulty: GameDifficulty;
  attempt: AttemptNumber;
}): readonly Clue[] {
  return CLUES_BY_DIFFICULTY[
    difficulty
  ][attempt];
}

export function shouldRevealClubOnMap({
  difficulty,
  index,
  hasClubs,
}: {
  difficulty: GameDifficulty;
  index: number;
  hasClubs: boolean;
}): boolean {
  if (
    difficulty ===
    "easy"
  ) {
    return true;
  }

  if (
    hasClubs
  ) {
    return true;
  }

  return (
    difficulty ===
      "medium" &&
    index ===
      0
  );
}

function sortByFame(
  players:
    readonly Player[],
): Player[] {
  return [
    ...players,
  ].sort(
    (
      left,
      right,
    ) => {
      const fameDifference =
        right.fame -
        left.fame;

      if (
        fameDifference !==
        0
      ) {
        return fameDifference;
      }

      return left.id.localeCompare(
        right.id,
      );
    },
  );
}

export function getDifficultyPoolSize({
  totalPlayers,
  difficulty,
}: {
  totalPlayers: number;
  difficulty: GameDifficulty;
}): number {
  const total =
    Math.max(
      0,
      Math.floor(
        totalPlayers,
      ),
    );

  if (
    total <=
      MIN_DIFFICULTY_POOL_SIZE ||
    difficulty ===
      "hard"
  ) {
    return total;
  }

  const easyCount =
    Math.min(
      total,
      Math.max(
        MIN_DIFFICULTY_POOL_SIZE,
        Math.ceil(
          total *
            EASY_POOL_RATIO,
        ),
      ),
    );

  if (
    difficulty ===
    "easy"
  ) {
    return easyCount;
  }

  return Math.min(
    total,
    Math.max(
      easyCount +
        1,
      Math.ceil(
        total *
          MEDIUM_POOL_RATIO,
      ),
    ),
  );
}

export function filterPlayersByDifficulty(
  players:
    readonly Player[],
  difficulty:
    GameDifficulty,
): Player[] {
  const sorted =
    sortByFame(
      players,
    );

  const size =
    getDifficultyPoolSize({
      totalPlayers:
        sorted.length,
      difficulty,
    });

  return sorted.slice(
    0,
    size,
  );
}

export function applyDifficultyScore(
  score: number,
  difficulty:
    GameDifficulty,
): number {
  if (
    score <=
    0
  ) {
    return 0;
  }

  const {
    scoreMultiplier,
  } =
    getGameDifficultyOption(
      difficulty,
    );

  return Math.max(
    0,
    Math.round(
      score *
        scoreMultiplier,
    ),
  );
}
