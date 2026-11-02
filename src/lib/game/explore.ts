import {
  z,
} from "zod";

import playerExploreData from "../../data/player-explore.json";
import {
  getPlayerPhotoUrl,
} from "./player-photos";
import type {
  Player,
} from "./types";
import {
  getRevealedDailyRefs,
  type RevealedDailyRef,
} from "./explore-daily";

const playerExploreLocationSchema =
  z.object({
    wikidataPlayerId:
      z.string().regex(
        /^Q\d+$/,
      ),
    wikidataPlaceId:
      z.string().regex(
        /^Q\d+$/,
      ),
    birthPlace:
      z.string().min(1),
    birthCountry:
      z.string().min(1),
    lat:
      z.number().min(-90).max(90),
    lng:
      z.number().min(-180).max(180),
  });

const playerExploreDataSchema =
  z.record(
    z.string(),
    playerExploreLocationSchema,
  );

const playerExploreLocations =
  playerExploreDataSchema.parse(
    playerExploreData,
  );

export type PlayerExploreLocation =
  z.infer<
    typeof playerExploreLocationSchema
  >;

export type ExploreChallenge = {
  edition: number;
  dateKey: string;
  player: Player;
  photoUrl: string | null;
  location:
    PlayerExploreLocation;
};

export type {
  RevealedDailyRef,
};

export {
  getRevealedDailyRefs,
};

export function buildExploreChallenges({
  players,
  now,
}: {
  players: Player[];
  now: Date;
}): ExploreChallenge[] {
  const refs =
    getRevealedDailyRefs({
      now,
      totalPlayers:
        players.length,
    });

  const challenges:
    ExploreChallenge[] =
    [];

  for (
    const ref of refs
  ) {
    const player =
      players[
        ref.playerIndex
      ];

    if (
      player ===
      undefined
    ) {
      continue;
    }

    const location =
      playerExploreLocations[
        player.id
      ];

    if (
      location ===
      undefined
    ) {
      continue;
    }

    challenges.push({
      edition:
        ref.edition,
      dateKey:
        ref.dateKey,
      player,
      photoUrl:
        getPlayerPhotoUrl(
          player.id,
        ),
      location,
    });
  }

  return challenges;
}
