"use client";

import {
  useState,
} from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type DailyChallengeAvailableDialogProps = {
  initialOpen: boolean;
  challengeNumber: number;
};

export function DailyChallengeAvailableDialog({
  initialOpen,
  challengeNumber,
}: DailyChallengeAvailableDialogProps) {
  const [
    open,
    setOpen,
  ] =
    useState(
      initialOpen,
    );

  return (
    <Dialog
      open={
        open
      }
      onOpenChange={
        setOpen
      }
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="mb-2 flex">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-400">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-50" />

                <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
              </span>

              Daily disponível
            </span>
          </div>

          <DialogTitle className="text-2xl tracking-tight">
            Desafio diário #
            {
              challengeNumber
            }
          </DialogTitle>

          <DialogDescription className="text-sm leading-6">
            O desafio de hoje está esperando por você.
            Descubra o jogador usando apenas os caminhos
            da carreira antes que as pistas entreguem tudo.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() =>
              setOpen(
                false,
              )
            }
            className="inline-flex min-h-10 items-center justify-center rounded-xl border px-4 text-sm font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            Agora não
          </button>

          <button
            type="button"
            onClick={() =>
              setOpen(
                false,
              )
            }
            className="inline-flex min-h-10 items-center justify-center rounded-xl bg-emerald-500 px-5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-emerald-600"
          >
            Jogar agora
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}