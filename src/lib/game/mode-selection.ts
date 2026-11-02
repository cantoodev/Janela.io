type GetModePlayerIndexInput = {
  seed: string;
  roundNumber: number;
  totalPlayers: number;
};

function hashString(
  value: string,
): number {
  let hash =
    2166136261;

  for (
    let index = 0;
    index < value.length;
    index += 1
  ) {
    hash ^=
      value.charCodeAt(
        index,
      );

    hash =
      Math.imul(
        hash,
        16777619,
      );
  }

  return hash >>> 0;
}

function createRandom(
  seed: number,
): () => number {
  let state =
    seed >>> 0;

  return () => {
    state +=
      0x6d2b79f5;

    let value =
      state;

    value =
      Math.imul(
        value ^
          (value >>> 15),
        value | 1,
      );

    value ^=
      value +
      Math.imul(
        value ^
          (value >>> 7),
        value | 61,
      );

    return (
      (
        value ^
        (value >>> 14)
      ) >>>
      0
    ) /
      4294967296;
  };
}

function createPlayerOrder(
  seed: string,
  cycle: number,
  totalPlayers: number,
): number[] {
  const order =
    Array.from(
      {
        length:
          totalPlayers,
      },
      (_, index) =>
        index,
    );

  const random =
    createRandom(
      hashString(
        `${seed}:${cycle}`,
      ),
    );

  for (
    let index =
      order.length - 1;
    index > 0;
    index -= 1
  ) {
    const swapIndex =
      Math.floor(
        random() *
          (index + 1),
      );

    const current =
      order[index];

    const swap =
      order[swapIndex];

    if (
      current ===
        undefined ||
      swap === undefined
    ) {
      throw new Error(
        "Não foi possível gerar a ordem dos jogadores.",
      );
    }

    order[index] =
      swap;

    order[swapIndex] =
      current;
  }

  return order;
}

export function getModePlayerIndex({
  seed,
  roundNumber,
  totalPlayers,
}: GetModePlayerIndexInput): number {
  if (
    seed.trim().length ===
    0
  ) {
    throw new Error(
      "Seed inválido.",
    );
  }

  if (
    !Number.isInteger(
      totalPlayers,
    ) ||
    totalPlayers <= 0
  ) {
    throw new Error(
      "Quantidade de jogadores inválida.",
    );
  }

  if (
    !Number.isInteger(
      roundNumber,
    ) ||
    roundNumber <= 0
  ) {
    throw new Error(
      "Número da rodada inválido.",
    );
  }

  const zeroBasedRound =
    roundNumber - 1;

  const cycle =
    Math.floor(
      zeroBasedRound /
        totalPlayers,
    );

  const position =
    zeroBasedRound %
    totalPlayers;

  const order =
    createPlayerOrder(
      seed,
      cycle,
      totalPlayers,
    );

  const playerIndex =
    order[position];

  if (
    playerIndex ===
    undefined
  ) {
    throw new Error(
      "Jogador da rodada não encontrado.",
    );
  }

  return playerIndex;
}