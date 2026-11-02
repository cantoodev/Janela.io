"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type ResultDialogProps = {
  won: boolean;
  playerName: string;
  score: number;
  attemptsUsed: number;
  maxAttempts: number;
  shareText: string;
};

type ShareStatus =
  | "idle"
  | "shared"
  | "copied"
  | "failed";

export function ResultDialog({
  won,
  playerName,
  score,
  attemptsUsed,
  maxAttempts,
  shareText,
}: ResultDialogProps) {
  const [
    shareStatus,
    setShareStatus,
  ] =
    useState<ShareStatus>(
      "idle",
    );

  async function handleShare(): Promise<void> {
    setShareStatus(
      "idle",
    );

    try {
      if (
        navigator.share !==
        undefined
      ) {
        await navigator.share({
          text: shareText,
        });

        setShareStatus(
          "shared",
        );

        return;
      }

      await navigator.clipboard.writeText(
        shareText,
      );

      setShareStatus(
        "copied",
      );
    } catch (error) {
      if (
        error instanceof
          DOMException &&
        error.name ===
          "AbortError"
      ) {
        return;
      }

      setShareStatus(
        "failed",
      );
    }
  }

  function getShareButtonLabel(): string {
    if (
      shareStatus ===
      "shared"
    ) {
      return "Resultado compartilhado";
    }

    if (
      shareStatus ===
      "copied"
    ) {
      return "Resultado copiado";
    }

    if (
      shareStatus ===
      "failed"
    ) {
      return "Tentar novamente";
    }

    return "Compartilhar resultado";
  }

  return (
    <Dialog defaultOpen>
      <DialogContent className="w-[calc(100%-2rem)] max-w-md overflow-hidden rounded-3xl p-0">
        <div className="p-5 sm:p-6">
          <DialogHeader className="items-center text-center">
            <div
              aria-hidden="true"
              className={`mb-2 flex size-14 items-center justify-center rounded-full text-2xl ${
                won
                  ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              {won
                ? "✓"
                : "×"}
            </div>

            <DialogTitle className="text-2xl font-bold tracking-tight">
              {won
                ? "Mandou bem!"
                : "Fim de jogo"}
            </DialogTitle>

            <DialogDescription className="max-w-sm leading-relaxed">
              {won
                ? `Você descobriu o jogador na ${attemptsUsed}ª tentativa.`
                : `Você utilizou as ${maxAttempts} tentativas disponíveis.`}
            </DialogDescription>
          </DialogHeader>

          <div className="mt-6 flex flex-col gap-3">
            <div className="rounded-2xl bg-muted/50 p-4 text-center">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Resposta
              </p>

              <p className="mt-1 text-xl font-bold">
                {playerName}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-2xl bg-muted/50 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Pontuação
                </p>

                <p className="mt-1 text-2xl font-bold">
                  {score}
                </p>

                <p className="text-xs text-muted-foreground">
                  pontos
                </p>
              </div>

              <div className="rounded-2xl bg-muted/50 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Tentativas
                </p>

                <p className="mt-1 text-2xl font-bold">
                  {attemptsUsed}
                  <span className="text-base font-medium text-muted-foreground">
                    /{maxAttempts}
                  </span>
                </p>

                <p className="text-xs text-muted-foreground">
                  utilizadas
                </p>
              </div>
            </div>

            {won && (
              <div className="flex items-center justify-center gap-2 rounded-xl bg-emerald-500/10 px-3 py-2.5 text-sm font-medium text-emerald-700 dark:text-emerald-400">
                <span
                  aria-hidden="true"
                  className="size-2 rounded-full bg-emerald-500"
                />

                Jogador descoberto
              </div>
            )}

            <Button
              type="button"
              size="lg"
              onClick={
                handleShare
              }
              className="mt-1 min-h-12 w-full font-semibold"
            >
              {getShareButtonLabel()}
            </Button>

            <div
              aria-live="polite"
              className="min-h-5"
            >
              {shareStatus ===
                "copied" && (
                <p className="text-center text-xs text-muted-foreground">
                  O resultado foi
                  copiado para sua
                  área de transferência.
                </p>
              )}

              {shareStatus ===
                "shared" && (
                <p className="text-center text-xs text-muted-foreground">
                  Resultado
                  compartilhado com
                  sucesso.
                </p>
              )}

              {shareStatus ===
                "failed" && (
                <p className="text-center text-xs text-destructive">
                  Não foi possível
                  compartilhar o
                  resultado.
                </p>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}