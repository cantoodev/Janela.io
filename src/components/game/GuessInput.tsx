"use client";

import {
  useMemo,
  useState,
} from "react";
import Fuse from "fuse.js";

import {
  Command,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  getPlayerPhotoUrl,
} from "@/lib/game/player-photos";
import type {
  GuessPlayer,
} from "@/lib/game/daily-game";

type GuessInputProps = {
  players: GuessPlayer[];
  selectedPlayerId: string;
  onSelectPlayer:
    (playerId: string) =>
      void;
};

const MIN_QUERY_LENGTH =
  2;

const MAX_RESULTS =
  8;

function PlayerAvatar({
  player,
}: {
  player: GuessPlayer;
}) {
  const photoUrl =
    getPlayerPhotoUrl(
      player.id,
    );

  const initial =
    player.name
      .charAt(0)
      .toUpperCase();

  return (
    <span
      aria-hidden="true"
      className="relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full border bg-muted text-sm font-bold text-muted-foreground transition-transform duration-200 ease-out group-data-[selected=true]:scale-[1.04] motion-reduce:transform-none motion-reduce:transition-none"
    >
      {initial}

      {photoUrl !==
        null && (
        <span
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{
            backgroundImage:
              `url(${JSON.stringify(
                photoUrl,
              )})`,
          }}
        />
      )}
    </span>
  );
}

export function GuessInput({
  players,
  selectedPlayerId,
  onSelectPlayer,
}: GuessInputProps) {
  const [
    query,
    setQuery,
  ] =
    useState("");

  const fuse =
    useMemo(
      () =>
        new Fuse(
          players,
          {
            keys: [
              {
                name: "name",
                weight: 2,
              },
              {
                name: "aliases",
                weight: 1,
              },
            ],
            threshold:
              0.35,
            ignoreLocation:
              true,
            minMatchCharLength:
              2,
          },
        ),
      [
        players,
      ],
    );

  const selectedPlayer =
    players.find(
      (player) =>
        player.id ===
        selectedPlayerId,
    );

  const normalizedQuery =
    query.trim();

  const results =
    useMemo(
      () => {
        if (
          normalizedQuery.length <
          MIN_QUERY_LENGTH
        ) {
          return [];
        }

        return fuse
          .search(
            normalizedQuery,
            {
              limit:
                MAX_RESULTS,
            },
          )
          .map(
            (result) =>
              result.item,
          );
      },
      [
        fuse,
        normalizedQuery,
      ],
    );

  function handleQueryChange(
    value: string,
  ): void {
    setQuery(
      value,
    );

    if (
      selectedPlayer !==
        undefined &&
      value !==
        selectedPlayer.name
    ) {
      onSelectPlayer(
        "",
      );
    }
  }

  function handleSelect(
    player: GuessPlayer,
  ): void {
    onSelectPlayer(
      player.id,
    );

    setQuery(
      player.name,
    );
  }

  function handleClear():
    void {
    onSelectPlayer(
      "",
    );

    setQuery(
      "",
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <Command
        shouldFilter={
          false
        }
        className="overflow-visible rounded-xl border bg-background transition-[border-color,box-shadow,background-color] duration-200 ease-out focus-within:border-emerald-500/40 focus-within:shadow-sm focus-within:ring-2 focus-within:ring-emerald-500/10 motion-reduce:transition-none"
      >
        <CommandInput
          id="player-guess"
          value={
            query
          }
          onValueChange={
            handleQueryChange
          }
          placeholder="Digite o nome do jogador..."
          autoComplete="off"
          className="h-12 text-base transition-colors duration-200 motion-reduce:transition-none"
        />

        {normalizedQuery.length >
          0 &&
          selectedPlayer ===
            undefined && (
            <CommandList className="max-h-64 origin-top border-t animate-in fade-in-0 slide-in-from-top-1 duration-150 motion-reduce:animate-none">
              {normalizedQuery.length <
              MIN_QUERY_LENGTH ? (
                <div className="px-4 py-5 text-center text-sm text-muted-foreground">
                  Digite pelo menos{" "}
                  {
                    MIN_QUERY_LENGTH
                  }{" "}
                  letras.
                </div>
              ) : results.length ===
                0 ? (
                <div className="px-4 py-5 text-center text-sm text-muted-foreground">
                  Nenhum jogador
                  encontrado.
                </div>
              ) : (
                results.map(
                  (
                    player,
                  ) => (
                    <CommandItem
                      key={
                        player.id
                      }
                      value={
                        player.id
                      }
                      onSelect={() =>
                        handleSelect(
                          player,
                        )
                      }
                      className="group min-h-16 cursor-pointer gap-3 px-3 py-2.5 transition-[transform,background-color,color] duration-150 ease-out data-[selected=true]:translate-x-1 active:scale-[0.99] motion-reduce:transform-none motion-reduce:transition-none"
                    >
                      <PlayerAvatar
                        player={
                          player
                        }
                      />

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">
                          {
                            player.name
                          }
                        </p>

                        {player
                          .aliases
                          .length >
                          0 && (
                          <p className="mt-0.5 truncate text-xs text-muted-foreground">
                            {player.aliases.join(
                              ", ",
                            )}
                          </p>
                        )}
                      </div>

                      {selectedPlayerId ===
                        player.id && (
                        <span
                          aria-label="Selecionado"
                          className="shrink-0 text-sm font-bold text-emerald-600 dark:text-emerald-400"
                        >
                          ✓
                        </span>
                      )}
                    </CommandItem>
                  ),
                )
              )}
            </CommandList>
          )}
      </Command>

      {selectedPlayer !==
        undefined && (
        <div className="flex items-center gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-2.5 animate-in fade-in-0 slide-in-from-bottom-1 duration-200 motion-reduce:animate-none">
          <PlayerAvatar
            player={
              selectedPlayer
            }
          />

          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
              Selecionado
            </p>

            <p className="truncate text-sm font-semibold">
              {
                selectedPlayer.name
              }
            </p>
          </div>

          <button
            type="button"
            onClick={
              handleClear
            }
            className="min-h-9 shrink-0 rounded-lg px-3 text-xs font-semibold text-muted-foreground transition-[transform,background-color,color] duration-150 ease-out hover:-translate-y-px hover:bg-background/70 hover:text-foreground active:translate-y-0 active:scale-[0.97] motion-reduce:transform-none motion-reduce:transition-none"
          >
            Trocar
          </button>
        </div>
      )}
    </div>
  );
}
