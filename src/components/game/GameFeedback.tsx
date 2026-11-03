"use client";

import {
  useState,
} from "react";

import { Button } from "@/components/ui/button";
import {
  submitGameFeedback,
  type FeedbackCategory,
  type FeedbackMode,
} from "@/lib/game/feedback-client";

const NEGATIVE_OPTIONS:
  readonly {
    value:
      FeedbackCategory;
    label: string;
  }[] = [
    {
      value:
        "too_difficult",
      label:
        "Jogador difícil demais",
    },
    {
      value:
        "incorrect_information",
      label:
        "Informação incorreta",
    },
    {
      value:
        "search_problem",
      label:
        "Busca ruim",
    },
    {
      value:
        "map_problem",
      label:
        "Problema no mapa",
    },
    {
      value:
        "other",
      label:
        "Outro",
    },
  ];

type GameFeedbackProps = {
  mode: FeedbackMode;
  playerId?:
    | string
    | null;
  playerName: string;
  won?:
    | boolean
    | null;
  score?:
    | number
    | null;
  attemptsUsed?:
    | number
    | null;
  dailyEdition?:
    | number
    | null;
  roundNumber?:
    | number
    | null;
};

export function GameFeedback({
  mode,
  playerId = null,
  playerName,
  won = null,
  score = null,
  attemptsUsed = null,
  dailyEdition = null,
  roundNumber = null,
}: GameFeedbackProps) {
  const [
    negativeOpen,
    setNegativeOpen,
  ] =
    useState(false);

  const [
    selectedCategory,
    setSelectedCategory,
  ] =
    useState<
      FeedbackCategory | null
    >(
      null,
    );

  const [
    comment,
    setComment,
  ] =
    useState("");

  const [
    isSubmitting,
    setIsSubmitting,
  ] =
    useState(false);

  const [
    submitted,
    setSubmitted,
  ] =
    useState(false);

  const [
    errorMessage,
    setErrorMessage,
  ] =
    useState<
      string | null
    >(
      null,
    );

  async function sendPositive():
    Promise<void> {
    if (
      isSubmitting ||
      submitted
    ) {
      return;
    }

    setIsSubmitting(
      true,
    );

    setErrorMessage(
      null,
    );

    try {
      await submitGameFeedback({
        mode,
        rating:
          "positive",
        category:
          null,
        comment:
          "",
        playerId,
        playerName,
        won,
        score,
        attemptsUsed,
        dailyEdition,
        roundNumber,
      });

      setSubmitted(
        true,
      );
    } catch {
      setErrorMessage(
        "Não foi possível enviar agora. Tente novamente.",
      );
    } finally {
      setIsSubmitting(
        false,
      );
    }
  }

  async function sendNegative():
    Promise<void> {
    if (
      selectedCategory ===
        null ||
      isSubmitting ||
      submitted
    ) {
      return;
    }

    setIsSubmitting(
      true,
    );

    setErrorMessage(
      null,
    );

    try {
      await submitGameFeedback({
        mode,
        rating:
          "negative",
        category:
          selectedCategory,
        comment,
        playerId,
        playerName,
        won,
        score,
        attemptsUsed,
        dailyEdition,
        roundNumber,
      });

      setSubmitted(
        true,
      );
    } catch {
      setErrorMessage(
        "Não foi possível enviar agora. Tente novamente.",
      );
    } finally {
      setIsSubmitting(
        false,
      );
    }
  }

  if (submitted) {
    return (
      <div
        role="status"
        className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-700 dark:text-emerald-400"
      >
        Obrigado pelo
        feedback! 💚
      </div>
    );
  }

  return (
    <section
      aria-labelledby="game-feedback-title"
      className="rounded-2xl border bg-muted/20 p-4"
    >
      <div>
        <p
          id="game-feedback-title"
          className="text-sm font-bold"
        >
          Como foi essa
          partida?
        </p>

        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          Seu feedback ajuda
          a melhorar o
          Janela.io durante o
          beta.
        </p>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={
            isSubmitting
          }
          onClick={() => {
            void sendPositive();
          }}
          className="min-h-11"
        >
          👍 Boa partida
        </Button>

        <Button
          type="button"
          variant="outline"
          disabled={
            isSubmitting
          }
          onClick={() => {
            setNegativeOpen(
              true,
            );

            setErrorMessage(
              null,
            );
          }}
          className="min-h-11"
        >
          👎 Algo estava errado
        </Button>
      </div>

      {negativeOpen && (
        <div className="mt-4 border-t pt-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            O que aconteceu?
          </p>

          <div className="mt-2 flex flex-wrap gap-2">
            {NEGATIVE_OPTIONS.map(
              (
                option,
              ) => {
                const selected =
                  selectedCategory ===
                  option.value;

                return (
                  <button
                    key={
                      option.value
                    }
                    type="button"
                    aria-pressed={
                      selected
                    }
                    onClick={() => {
                      setSelectedCategory(
                        option.value,
                      );
                    }}
                    className={`rounded-full border px-3 py-2 text-xs font-semibold transition-[border-color,background-color,color,transform] duration-150 active:scale-[0.98] motion-reduce:transform-none motion-reduce:transition-none ${
                      selected
                        ? "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400"
                        : "bg-background text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {
                      option.label
                    }
                  </button>
                );
              },
            )}
          </div>

          <label
            htmlFor="game-feedback-comment"
            className="mt-4 block text-xs font-semibold"
          >
            Quer explicar
            melhor?{" "}
            <span className="font-normal text-muted-foreground">
              (opcional)
            </span>
          </label>

          <textarea
            id="game-feedback-comment"
            value={comment}
            maxLength={500}
            rows={3}
            onChange={(
              event,
            ) => {
              setComment(
                event.target
                  .value,
              );
            }}
            placeholder="Ex.: o ano do primeiro clube parece estar errado."
            className="mt-2 min-h-24 w-full resize-y rounded-xl border bg-background px-3 py-2 text-sm outline-none transition-[border-color,box-shadow] focus:border-emerald-500/40 focus:ring-2 focus:ring-emerald-500/10"
          />

          <div className="mt-1 text-right text-[11px] text-muted-foreground">
            {comment.length}
            /500
          </div>

          {errorMessage !==
            null && (
            <p
              role="alert"
              className="mt-2 text-xs font-medium text-red-600 dark:text-red-400"
            >
              {
                errorMessage
              }
            </p>
          )}

          <Button
            type="button"
            disabled={
              selectedCategory ===
                null ||
              isSubmitting
            }
            onClick={() => {
              void sendNegative();
            }}
            className="mt-3 min-h-11 w-full"
          >
            {isSubmitting
              ? "Enviando..."
              : "Enviar feedback"}
          </Button>
        </div>
      )}

      {!negativeOpen &&
        errorMessage !==
          null && (
        <p
          role="alert"
          className="mt-3 text-xs font-medium text-red-600 dark:text-red-400"
        >
          {
            errorMessage
          }
        </p>
      )}
    </section>
  );
}
