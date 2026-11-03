"use client";

import { z } from "zod";

import {
  createClient,
} from "@/lib/supabase/client";

export const feedbackModeSchema =
  z.enum([
    "daily",
    "quick",
    "survival",
  ]);

export const feedbackRatingSchema =
  z.enum([
    "positive",
    "negative",
  ]);

export const feedbackCategorySchema =
  z.enum([
    "too_difficult",
    "incorrect_information",
    "search_problem",
    "map_problem",
    "other",
  ]);

export type FeedbackMode =
  z.infer<
    typeof feedbackModeSchema
  >;

export type FeedbackRating =
  z.infer<
    typeof feedbackRatingSchema
  >;

export type FeedbackCategory =
  z.infer<
    typeof feedbackCategorySchema
  >;

export type SubmitGameFeedbackInput = {
  mode: FeedbackMode;
  rating: FeedbackRating;
  category:
    | FeedbackCategory
    | null;
  comment: string;
  playerId:
    | string
    | null;
  playerName: string;
  won:
    | boolean
    | null;
  score:
    | number
    | null;
  attemptsUsed:
    | number
    | null;
  dailyEdition?:
    | number
    | null;
  roundNumber?:
    | number
    | null;
};

const feedbackIdSchema =
  z
    .union([
      z
        .number()
        .int()
        .positive(),
      z
        .string()
        .regex(
          /^\d+$/,
        ),
    ])
    .transform(
      (value) =>
        typeof value ===
        "number"
          ? value
          : Number(value),
    )
    .pipe(
      z
        .number()
        .int()
        .positive(),
    );

export async function submitGameFeedback(
  input:
    SubmitGameFeedbackInput,
): Promise<number> {
  const supabase =
    createClient();

  const {
    data,
    error,
  } =
    await supabase.rpc(
      "submit_game_feedback",
      {
        p_mode:
          input.mode,
        p_rating:
          input.rating,
        p_category:
          input.category,
        p_comment:
          input.comment,
        p_player_id:
          input.playerId,
        p_player_name:
          input.playerName,
        p_won:
          input.won,
        p_score:
          input.score,
        p_attempts_used:
          input.attemptsUsed,
        p_daily_edition:
          input.dailyEdition ??
          null,
        p_round_number:
          input.roundNumber ??
          null,
      },
    );

  if (error !== null) {
    throw new Error(
      "Não foi possível enviar o feedback.",
      {
        cause: error,
      },
    );
  }

  return feedbackIdSchema.parse(
    data,
  );
}
