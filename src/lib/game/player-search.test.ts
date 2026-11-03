import {
  describe,
  expect,
  it,
} from "vitest";

import type {
  GuessPlayer,
} from "@/lib/game/daily-game";

import {
  createPlayerSearch,
} from "./player-search";

const PLAYERS:
  GuessPlayer[] = [
    {
      id:
        "vinicius-junior",
      name:
        "Vinícius Júnior",
      aliases: [
        "Vini Jr",
        "Vini",
      ],
    },
    {
      id:
        "neymar",
      name:
        "Neymar",
      aliases: [
        "Neymar Jr",
      ],
    },
    {
      id:
        "kaka",
      name:
        "Kaká",
      aliases: [
        "Ricardo Kaká",
      ],
    },
    {
      id:
        "cristiano-ronaldo",
      name:
        "Cristiano Ronaldo",
      aliases: [
        "CR7",
      ],
    },
    {
      id:
        "ronaldo-nazario",
      name:
        "Ronaldo Nazário",
      aliases: [
        "Ronaldo Fenômeno",
      ],
    },
  ];

describe(
  "createPlayerSearch",
  () => {
    const search =
      createPlayerSearch(
        PLAYERS,
      );

    it(
      "ignora acentos",
      () => {
        expect(
          search.search(
            "kaka",
          )[0]?.id,
        ).toBe(
          "kaka",
        );
      },
    );

    it(
      "encontra por apelido",
      () => {
        expect(
          search.search(
            "cr7",
          )[0]?.id,
        ).toBe(
          "cristiano-ronaldo",
        );
      },
    );

    it(
      "aceita palavras em ordem diferente",
      () => {
        expect(
          search.search(
            "junior vini",
          )[0]?.id,
        ).toBe(
          "vinicius-junior",
        );
      },
    );

    it(
      "prioriza prefixos de nome e sobrenome",
      () => {
        expect(
          search.search(
            "vini",
          )[0]?.id,
        ).toBe(
          "vinicius-junior",
        );
      },
    );

    it(
      "tolera pequenos erros de digitação",
      () => {
        expect(
          search.search(
            "neymr",
          )[0]?.id,
        ).toBe(
          "neymar",
        );
      },
    );

    it(
      "respeita o limite de resultados",
      () => {
        expect(
          search.search(
            "ron",
            1,
          ),
        ).toHaveLength(
          1,
        );
      },
    );
  },
);
