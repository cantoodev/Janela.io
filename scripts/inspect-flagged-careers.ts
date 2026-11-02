import {
  CURATED_PLAYERS,
  type CuratedPlayer,
} from "./curated-player-ids";

const WIKIDATA_ENDPOINT =
  "https://query.wikidata.org/sparql";

const FLAGGED_PLAYER_IDS =
  new Set([
    "Q45901", // Thierry Henry
    "Q1354960", // Mohamed Salah
    "Q10520", // David Beckham
    "Q21621995", // Kylian Mbappé
    "Q455462", // Antoine Griezmann
  ]);

type SparqlBindingValue = {
  type: string;
  value: string;
};

type SparqlBinding = {
  clubStatement?: SparqlBindingValue;
  club?: SparqlBindingValue;
  clubLabel?: SparqlBindingValue;
  start?: SparqlBindingValue;
  end?: SparqlBindingValue;
};

type SparqlResponse = {
  results: {
    bindings: SparqlBinding[];
  };
};

function createQuery(
  playerId: string,
): string {
  return `
SELECT
  ?clubStatement
  ?club
  ?clubLabel
  ?start
  ?end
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
    ?clubStatement pq:P580 ?start.
  }

  OPTIONAL {
    ?clubStatement pq:P582 ?end.
  }

  SERVICE wikibase:label {
    bd:serviceParam wikibase:language "pt,en".
  }
}
ORDER BY ?start ?end
`;
}

async function fetchBindings(
  playerId: string,
): Promise<SparqlBinding[]> {
  const url = new URL(
    WIKIDATA_ENDPOINT,
  );

  url.searchParams.set(
    "query",
    createQuery(playerId),
  );

  url.searchParams.set(
    "format",
    "json",
  );

  const response =
    await fetch(url, {
      headers: {
        Accept:
          "application/sparql-results+json",
        "User-Agent":
          "Trajetoria/0.1 (local-development; career inspection)",
      },
    });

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

function getEntityId(
  value: string | undefined,
): string {
  if (value === undefined) {
    return "sem-id";
  }

  return (
    value.split("/").at(-1) ??
    "sem-id"
  );
}

function formatDate(
  value: string | undefined,
): string {
  if (value === undefined) {
    return "????-??-??";
  }

  return value.slice(0, 10);
}

async function inspectPlayer(
  player: CuratedPlayer,
): Promise<void> {
  const bindings =
    await fetchBindings(
      player.wikidataId,
    );

  console.log("");
  console.log(
    `=== ${player.name} (${player.wikidataId}) ===`,
  );

  bindings.forEach(
    (binding, index) => {
      const clubName =
        binding.clubLabel?.value ??
        "SEM NOME";

      const clubId =
        getEntityId(
          binding.club?.value,
        );

      const statementId =
        getEntityId(
          binding.clubStatement
            ?.value,
        );

      console.log(
        [
          `${index + 1}.`,
          clubName,
          `(${clubId})`,
          `${formatDate(binding.start?.value)} → ${formatDate(binding.end?.value)}`,
          `| statement: ${statementId}`,
        ].join(" "),
      );
    },
  );
}

async function main(): Promise<void> {
  const players =
    CURATED_PLAYERS.filter(
      (player) =>
        FLAGGED_PLAYER_IDS.has(
          player.wikidataId,
        ),
    );

  console.log(
    `Jogadores inspecionados: ${players.length}`,
  );

  for (const player of players) {
    await inspectPlayer(player);
  }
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
        "Erro desconhecido durante a inspeção.",
      );
    }

    process.exitCode = 1;
  },
);