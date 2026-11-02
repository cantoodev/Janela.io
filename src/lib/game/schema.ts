import { z } from "zod";

import type { CareerStop, Player } from "./types";

const identifierSchema = z
  .string()
  .min(1)
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "O identificador deve usar apenas letras minúsculas, números e hífens.",
  );

export const careerStopSchema = z
  .object({
    clubId: identifierSchema,
    clubName: z.string().trim().min(1),
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
    startYear: z.number().int().min(1800).max(2200),
    endYear: z.number().int().min(1800).max(2200).nullable(),
    crest: z.string().trim().min(1).optional(),
  })
  .strict()
  .superRefine((stop, context) => {
    if (stop.endYear !== null && stop.endYear < stop.startYear) {
      context.addIssue({
        code: "custom",
        path: ["endYear"],
        message: "endYear não pode ser anterior a startYear.",
      });
    }
  }) satisfies z.ZodType<CareerStop>;

export const playerSchema = z
  .object({
    id: identifierSchema,
    name: z.string().trim().min(1),
    aliases: z.array(z.string().trim().min(1)),
    nationality: z.string().trim().min(1),
    position: z.string().trim().min(1),
    fame: z.number().min(0).max(1),
    career: z.array(careerStopSchema).min(3),
  })
  .strict() satisfies z.ZodType<Player>;

export const playersSchema = z.array(playerSchema).min(1).superRefine(
  (players, context) => {
    const ids = new Set<string>();

    players.forEach((player, index) => {
      if (ids.has(player.id)) {
        context.addIssue({
          code: "custom",
          path: [index, "id"],
          message: `ID de jogador duplicado: ${player.id}`,
        });

        return;
      }

      ids.add(player.id);
    });
  },
);