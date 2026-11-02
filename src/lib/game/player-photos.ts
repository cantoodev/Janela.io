import { z } from "zod";

import playerPhotosData from "@/data/player-photos.json";

const playerPhotosSchema =
  z.record(
    z.string(),
    z.string().url(),
  );

const playerPhotos =
  playerPhotosSchema.parse(
    playerPhotosData,
  );

export function getPlayerPhotoUrl(
  playerId: string,
): string | null {
  return (
    playerPhotos[
      playerId
    ] ??
    null
  );
}