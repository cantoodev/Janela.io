import {
  describe,
  expect,
  it,
} from "vitest";

import {
  filterQuickPlayers,
  getQuickNationalityOptions,
  getQuickPoolOptions,
  pickQuickTarget,
} from "./quick-pools";
import type {
  Player,
} from "./types";

function makePlayer({
  id,
  nationality,
  clubName,
  lat,
  lng,
}: {
  id: string;
  nationality: string;
  clubName: string;
  lat: number;
  lng: number;
}): Player {
  return {
    id,
    name: id,
    aliases: [],
    nationality,
    position:
      "Meia",
    fame: 0.5,
    career: [
      {
        clubId:
          `${id}-1`,
        clubName,
        lat,
        lng,
        startYear:
          2000,
        endYear:
          2002,
      },
      {
        clubId:
          `${id}-2`,
        clubName:
          "Outro Clube",
        lat: 0,
        lng: 0,
        startYear:
          2002,
        endYear:
          2004,
      },
      {
        clubId:
          `${id}-3`,
        clubName:
          "Terceiro Clube",
        lat: 1,
        lng: 1,
        startYear:
          2004,
        endYear:
          2006,
      },
    ],
  };
}

const brazilianPlayer =
  makePlayer({
    id: "brasileiro",
    nationality:
      "Brasil",
    clubName:
      "Clube Atlético Mineiro",
    lat: -19.93,
    lng: -43.94,
  });

const englishPlayer =
  makePlayer({
    id: "ingles",
    nationality:
      "Inglaterra",
    clubName:
      "Manchester United",
    lat: 53.46,
    lng: -2.29,
  });

const spanishPlayer =
  makePlayer({
    id: "espanhol",
    nationality:
      "Espanha",
    clubName:
      "Real Madrid CF",
    lat: 40.45,
    lng: -3.69,
  });

const outsidePlayer =
  makePlayer({
    id: "fora",
    nationality:
      "Argentina",
    clubName:
      "Rosario Central",
    lat: -32.95,
    lng: -60.66,
  });

describe(
  "quick pools",
  () => {
    it(
      "mantém todos os jogadores no pool livre",
      () => {
        const players = [
          brazilianPlayer,
          englishPlayer,
          spanishPlayer,
          outsidePlayer,
        ];

        const filtered =
          filterQuickPlayers(
            players,
            "all",
          );

        expect(
          filtered.map(
            (player) =>
              player.id,
          ),
        ).toEqual([
          "brasileiro",
          "ingles",
          "espanhol",
          "fora",
        ]);

        expect(
          filtered,
        ).not.toBe(
          players,
        );
      },
    );

    it(
      "seleciona passagem pelo futebol brasileiro sem alterar a carreira",
      () => {
        const players = [
          brazilianPlayer,
          englishPlayer,
        ];

        const filtered =
          filterQuickPlayers(
            players,
            "brazil",
          );

        expect(
          filtered,
        ).toHaveLength(
          1,
        );

        expect(
          filtered[0],
        ).toBe(
          brazilianPlayer,
        );

        expect(
          filtered[0]
            ?.career,
        ).toHaveLength(
          3,
        );
      },
    );

    it(
      "inclui Inglaterra e Espanha no pool Top 5",
      () => {
        const filtered =
          filterQuickPlayers(
            [
              englishPlayer,
              spanishPlayer,
              outsidePlayer,
            ],
            "top-five",
          );

        expect(
          filtered.map(
            (player) =>
              player.id,
          ),
        ).toEqual([
          "ingles",
          "espanhol",
        ]);
      },
    );

    it(
      "filtra uma liga específica",
      () => {
        expect(
          filterQuickPlayers(
            [
              englishPlayer,
              spanishPlayer,
            ],
            "premier-league",
          ).map(
            (player) =>
              player.id,
          ),
        ).toEqual([
          "ingles",
        ]);

        expect(
          filterQuickPlayers(
            [
              englishPlayer,
              spanishPlayer,
            ],
            "la-liga",
          ).map(
            (player) =>
              player.id,
          ),
        ).toEqual([
          "espanhol",
        ]);
      },
    );

    it(
      "reconhece grandes clubes por nome normalizado",
      () => {
        const filtered =
          filterQuickPlayers(
            [
              brazilianPlayer,
              englishPlayer,
              spanishPlayer,
              outsidePlayer,
            ],
            "big-clubs",
          );

        expect(
          filtered.map(
            (player) =>
              player.id,
          ),
        ).toEqual([
          "brasileiro",
          "ingles",
          "espanhol",
        ]);
      },
    );

    it(
      "filtra por nacionalidade ignorando acentos e caixa",
      () => {
        const portugalPlayers =
          Array.from(
            {
              length: 6,
            },
            (
              _,
              index,
            ) =>
              makePlayer({
                id:
                  `pt-${index}`,
                nationality:
                  "Portugal",
                clubName:
                  "FC Porto",
                lat: 41.16,
                lng: -8.58,
              }),
          );

        const filtered =
          filterQuickPlayers(
            portugalPlayers,
            "nationality:portugal",
          );

        expect(
          filtered,
        ).toHaveLength(
          6,
        );
      },
    );

    it(
      "só oferece nacionalidades com pool mínimo",
      () => {
        const brazilPlayers =
          Array.from(
            {
              length: 6,
            },
            (
              _,
              index,
            ) =>
              makePlayer({
                id:
                  `br-${index}`,
                nationality:
                  "Brasil",
                clubName:
                  "Santos",
                lat: -23.96,
                lng: -46.33,
              }),
          );

        const lonePlayer =
          makePlayer({
            id: "unico",
            nationality:
              "País Único",
            clubName:
              "Clube X",
            lat: 10,
            lng: 10,
          });

        const options =
          getQuickNationalityOptions(
            [
              ...brazilPlayers,
              lonePlayer,
            ],
          );

        expect(
          options,
        ).toHaveLength(
          1,
        );

        expect(
          options[0]
            ?.label,
        ).toBe(
          "Brasil",
        );
      },
    );

    it(
      "retorna contagens dos pools estáticos",
      () => {
        const options =
          getQuickPoolOptions([
            brazilianPlayer,
            englishPlayer,
            spanishPlayer,
            outsidePlayer,
          ]);

        const all =
          options.find(
            (option) =>
              option.id ===
              "all",
          );

        const topFive =
          options.find(
            (option) =>
              option.id ===
              "top-five",
          );

        expect(
          all?.count,
        ).toBe(
          4,
        );

        expect(
          topFive?.count,
        ).toBe(
          2,
        );
      },
    );

    it(
      "evita repetir imediatamente o mesmo alvo quando há alternativa",
      () => {
        const first =
          makePlayer({
            id: "a",
            nationality:
              "Brasil",
            clubName:
              "Santos",
            lat: -23.96,
            lng: -46.33,
          });

        const second =
          makePlayer({
            id: "b",
            nationality:
              "Brasil",
            clubName:
              "Flamengo",
            lat: -22.91,
            lng: -43.23,
          });

        const picked =
          pickQuickTarget({
            players: [
              first,
              second,
            ],
            poolId:
              "all",
            previousPlayerId:
              "a",
            random:
              () => 0,
          });

        expect(
          picked?.id,
        ).toBe(
          "b",
        );
      },
    );
  },
);
