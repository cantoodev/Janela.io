"use server";

import {
  z,
} from "zod";

import type {
  DailyGameView,
} from "@/lib/game/daily-game";
import {
  submitDailyGuessOnServer,
} from "@/lib/game/daily-server";

const playerIdSchema =
  z
    .string()
    .trim()
    .min(1)
    .max(160);

export async function submitDailyGuessAction(
  playerId: string,
): Promise<DailyGameView> {
  const parsedPlayerId =
    playerIdSchema.safeParse(
      playerId,
    );

  if (!parsedPlayerId.success) {
    throw new Error(
      "Jogador selecionado inválido.",
    );
  }

  return submitDailyGuessOnServer(
    parsedPlayerId.data,
  );
}
