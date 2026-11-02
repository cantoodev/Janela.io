"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  createPortal,
} from "react-dom";
import * as maplibregl from "maplibre-gl";
import {
  useTheme,
} from "next-themes";

import "maplibre-gl/dist/maplibre-gl.css";

import type {
  ExploreChallenge,
} from "@/lib/game/explore";

maplibregl.setWorkerUrl(
  new URL(
    "maplibre-gl/dist/maplibre-gl-worker.mjs",
    import.meta.url,
  ).toString(),
);

const LIGHT_MAP_STYLE =
  "https://tiles.openfreemap.org/styles/positron";

const DARK_MAP_STYLE =
  "https://tiles.openfreemap.org/styles/dark";

type ExploreMapProps = {
  challenges:
    ExploreChallenge[];
};

function subscribeToClient():
  () => void {
  return () =>
    undefined;
}

function getClientSnapshot():
  boolean {
  return true;
}

function getServerSnapshot():
  boolean {
  return false;
}

function normalizeText(
  value: string,
): string {
  return value
    .normalize("NFD")
    .replace(
      /\p{Diacritic}/gu,
      "",
    )
    .toLowerCase()
    .trim();
}

function formatChallengeDate(
  dateKey: string,
): string {
  const parts =
    dateKey.split("-");

  const year =
    Number(
      parts[0] ??
        "0",
    );

  const month =
    Number(
      parts[1] ??
        "1",
    );

  const day =
    Number(
      parts[2] ??
        "1",
    );

  const date =
    new Date(
      Date.UTC(
        year,
        month - 1,
        day,
        12,
      ),
    );

  return new Intl.DateTimeFormat(
    "pt-BR",
    {
      day:
        "2-digit",
      month:
        "long",
      year:
        "numeric",
      timeZone:
        "UTC",
    },
  ).format(
    date,
  );
}

function getCareerSummary(
  challenge:
    ExploreChallenge,
): string {
  return challenge.player.career
    .map(
      (stop) =>
        stop.clubName,
    )
    .join(" → ");
}

function ChallengePanel({
  challenge,
  onClose,
}: {
  challenge:
    ExploreChallenge;
  onClose:
    () => void;
}) {
  return (
    <aside className="fixed inset-x-3 bottom-20 z-40 max-h-[68dvh] overflow-y-auto overscroll-contain rounded-3xl border bg-background/96 shadow-2xl backdrop-blur-xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:bottom-4 md:left-auto md:right-4 md:top-24 md:max-h-none md:w-[390px]">
      <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-background/92 px-5 py-4 backdrop-blur-xl">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400">
            Desafio diário #
            {
              challenge.edition
            }
          </p>

          <p className="mt-1 text-xs text-muted-foreground">
            {formatChallengeDate(
              challenge.dateKey,
            )}
          </p>
        </div>

        <button
          type="button"
          aria-label="Fechar detalhes"
          onClick={
            onClose
          }
          className="grid size-9 place-items-center rounded-full border bg-background text-lg leading-none text-muted-foreground transition-colors hover:text-foreground"
        >
          ×
        </button>
      </div>

      <div className="p-5">
        <div className="flex items-center gap-4">
          <div className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-full border-4 border-background bg-muted text-xl font-bold shadow-lg ring-2 ring-emerald-500/30">
            <span
              aria-hidden="true"
              className="absolute inset-0 grid place-items-center"
            >
              {challenge.player.name
                .charAt(0)
                .toUpperCase()}
            </span>

            {challenge
              .photoUrl !==
              null && (
              <span
                aria-hidden="true"
                className="absolute inset-0 bg-cover bg-center bg-no-repeat"
                style={{
                  backgroundImage:
                    `url(${challenge.photoUrl})`,
                }}
              />
            )}
          </div>

          <div className="min-w-0">
            <h2 className="truncate text-xl font-black tracking-[-0.03em]">
              {
                challenge.player
                  .name
              }
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              {
                challenge.player
                  .nationality
              }{" "}
              ·{" "}
              {
                challenge.player
                  .position
              }
            </p>

            <p className="mt-1 text-xs text-muted-foreground">
              Nasceu em{" "}
              <span className="font-medium text-foreground">
                {
                  challenge.location
                    .birthPlace
                }
              </span>
              {challenge.location
                .birthCountry !==
              "Não informado"
                ? `, ${challenge.location.birthCountry}`
                : ""}
            </p>
          </div>
        </div>

        <section className="mt-5 rounded-2xl border bg-muted/25 p-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
            Trajetória
          </p>

          <p className="mt-2 text-sm font-medium leading-6">
            {getCareerSummary(
              challenge,
            )}
          </p>
        </section>

        <section className="mt-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold">
                Resultado do desafio
              </h3>

              <p className="mt-0.5 text-xs text-muted-foreground">
                Estatísticas globais entram no próximo bloco.
              </p>
            </div>

            <span className="rounded-full border bg-muted/50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
              Em breve
            </span>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <div className="rounded-xl border bg-background p-3">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                Jogaram
              </p>
              <p className="mt-1 text-xl font-bold">
                —
              </p>
            </div>

            <div className="rounded-xl border bg-background p-3">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                Acertaram
              </p>
              <p className="mt-1 text-xl font-bold">
                —
              </p>
            </div>
          </div>
        </section>

        <section className="mt-5">
          <h3 className="text-sm font-bold">
            Top 3
          </h3>

          <div className="mt-3 overflow-hidden rounded-2xl border">
            {[1, 2, 3].map(
              (position) => (
                <div
                  key={
                    position
                  }
                  className="flex items-center gap-3 border-b px-4 py-3 last:border-b-0"
                >
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-muted text-xs font-bold">
                    {
                      position
                    }
                  </span>

                  <span className="flex-1 text-sm text-muted-foreground">
                    Ranking seguro será conectado aqui
                  </span>

                  <span className="text-sm font-semibold text-muted-foreground">
                    —
                  </span>
                </div>
              ),
            )}
          </div>
        </section>
      </div>
    </aside>
  );
}

export function ExploreMap({
  challenges,
}: ExploreMapProps) {
  const containerRef =
    useRef<HTMLDivElement | null>(
      null,
    );

  const mapRef =
    useRef<maplibregl.Map | null>(
      null,
    );

  const currentStyleRef =
    useRef(
      LIGHT_MAP_STYLE,
    );

  const markersRef =
    useRef<
      maplibregl.Marker[]
    >(
      [],
    );

  const {
    resolvedTheme,
  } =
    useTheme();

  const canUsePortal =
    useSyncExternalStore(
      subscribeToClient,
      getClientSnapshot,
      getServerSnapshot,
    );

  const [
    query,
    setQuery,
  ] =
    useState("");

  const [
    selectedChallengeId,
    setSelectedChallengeId,
  ] =
    useState<
      string | null
    >(
      null,
    );

  const filteredChallenges =
    useMemo(
      () => {
        const normalizedQuery =
          normalizeText(
            query,
          );

        if (
          normalizedQuery.length ===
          0
        ) {
          return challenges;
        }

        return challenges.filter(
          (challenge) => {
            const searchValue =
              normalizeText(
                [
                  challenge.player
                    .name,
                  challenge.location
                    .birthPlace,
                  challenge.location
                    .birthCountry,
                  challenge.player
                    .nationality,
                ].join(
                  " ",
                ),
              );

            return searchValue.includes(
              normalizedQuery,
            );
          },
        );
      },
      [
        challenges,
        query,
      ],
    );

  const selectedChallenge =
    useMemo(
      () =>
        challenges.find(
          (challenge) =>
            `${challenge.dateKey}:${challenge.player.id}` ===
            selectedChallengeId,
        ) ??
        null,
      [
        challenges,
        selectedChallengeId,
      ],
    );

  useEffect(
    () => {
      if (
        !canUsePortal ||
        containerRef.current ===
          null ||
        mapRef.current !==
          null
      ) {
        return;
      }

      const map =
        new maplibregl.Map({
          container:
            containerRef.current,
          style:
            LIGHT_MAP_STYLE,
          center: [
            -15,
            18,
          ],
          zoom:
            1.7,
          minZoom:
            1.2,
          maxZoom:
            10,
        });

      currentStyleRef.current =
        LIGHT_MAP_STYLE;

      mapRef.current =
        map;

      map.addControl(
        new maplibregl.NavigationControl({
          showCompass:
            false,
        }),
        "bottom-right",
      );

      const handleStyleLoad =
        () => {
          map.resize();
        };

      const handleResize =
        () => {
          map.resize();
        };

      map.on(
        "style.load",
        handleStyleLoad,
      );

      map.on(
        "click",
        () => {
          setSelectedChallengeId(
            null,
          );
        },
      );

      window.addEventListener(
        "resize",
        handleResize,
      );

      return () => {
        window.removeEventListener(
          "resize",
          handleResize,
        );

        markersRef.current.forEach(
          (marker) => {
            marker.remove();
          },
        );

        markersRef.current =
          [];

        map.remove();

        mapRef.current =
          null;
      };
    },
    [
      canUsePortal,
    ],
  );

  useEffect(
    () => {
      const map =
        mapRef.current;

      if (
        map ===
        null
      ) {
        return;
      }

      const nextStyle =
        resolvedTheme ===
        "dark"
          ? DARK_MAP_STYLE
          : LIGHT_MAP_STYLE;

      if (
        currentStyleRef.current ===
        nextStyle
      ) {
        return;
      }

      currentStyleRef.current =
        nextStyle;

      map.setStyle(
        nextStyle,
      );
    },
    [
      resolvedTheme,
    ],
  );

  useEffect(
    () => {
      const map =
        mapRef.current;

      if (
        map ===
        null
      ) {
        return;
      }

      markersRef.current.forEach(
        (marker) => {
          marker.remove();
        },
      );

      markersRef.current =
        [];

      if (
        filteredChallenges.length ===
        0
      ) {
        return;
      }

      const bounds =
        new maplibregl.LngLatBounds();

      for (
        const challenge of
        filteredChallenges
      ) {
        const markerElement =
          document.createElement(
            "div",
          );

        markerElement.className =
          "grid size-12 place-items-center";

        const button =
          document.createElement(
            "button",
          );

        button.type =
          "button";

        button.className =
          "relative grid size-12 place-items-center overflow-hidden rounded-full border-[3px] border-background bg-background text-sm font-black text-foreground shadow-[0_8px_28px_rgba(0,0,0,0.25)] ring-2 ring-foreground/20 transition-transform duration-150 hover:scale-110 focus-visible:scale-110 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-500/40";

        button.title =
          `${challenge.player.name} · Daily #${challenge.edition}`;

        button.setAttribute(
          "aria-label",
          `Abrir desafio diário ${challenge.edition}: ${challenge.player.name}`,
        );

        markerElement.appendChild(
          button,
        );

        const fallback =
          document.createElement(
            "span",
          );

        fallback.textContent =
          challenge.player.name
            .charAt(0)
            .toUpperCase();

        fallback.className =
          "absolute inset-0 grid place-items-center bg-muted";

        button.appendChild(
          fallback,
        );

        if (
          challenge.photoUrl !==
          null
        ) {
          const image =
            document.createElement(
              "img",
            );

          image.src =
            challenge.photoUrl;

          image.alt =
            "";

          image.className =
            "absolute inset-0 size-full object-cover";

          image.addEventListener(
            "error",
            () => {
              image.remove();
            },
            {
              once:
                true,
            },
          );

          button.appendChild(
            image,
          );
        }

        button.addEventListener(
          "click",
          (
            event,
          ) => {
            event.stopPropagation();

            setSelectedChallengeId(
              `${challenge.dateKey}:${challenge.player.id}`,
            );
          },
        );

        const marker =
          new maplibregl.Marker({
            element:
              markerElement,
            anchor:
              "center",
          })
            .setLngLat([
              challenge.location
                .lng,
              challenge.location
                .lat,
            ])
            .addTo(
              map,
            );

        markersRef.current.push(
          marker,
        );

        bounds.extend([
          challenge.location
            .lng,
          challenge.location
            .lat,
        ]);
      }

      if (
        filteredChallenges.length ===
        1
      ) {
        const challenge =
          filteredChallenges[0];

        if (
          challenge !==
          undefined
        ) {
          map.easeTo({
            center: [
              challenge.location
                .lng,
              challenge.location
                .lat,
            ],
            zoom:
              4,
            duration:
              700,
          });
        }

        return;
      }

      map.fitBounds(
        bounds,
        {
          padding: {
            top:
              150,
            right:
              80,
            bottom:
              120,
            left:
              80,
          },
          maxZoom:
            5,
          duration:
            700,
        },
      );
    },
    [
      canUsePortal,
      filteredChallenges,
    ],
  );

  useEffect(
    () => {
      if (
        selectedChallenge ===
        null
      ) {
        return;
      }

      function handleKeyDown(
        event:
          KeyboardEvent,
      ): void {
        if (
          event.key ===
          "Escape"
        ) {
          setSelectedChallengeId(
            null,
          );
        }
      }

      window.addEventListener(
        "keydown",
        handleKeyDown,
      );

      return () => {
        window.removeEventListener(
          "keydown",
          handleKeyDown,
        );
      };
    },
    [
      selectedChallenge,
    ],
  );

  if (
    !canUsePortal
  ) {
    return null;
  }

  return (
    <>
      {createPortal(
        <div
          ref={
            containerRef
          }
          aria-label="Mapa dos desafios diários já revelados"
          className="fixed inset-0 z-10 h-dvh w-screen bg-muted"
        />,
        document.body,
      )}

      <div className="pointer-events-none fixed left-0 right-0 top-20 z-30 px-3 sm:top-24 sm:px-5">
        <div className="mx-auto flex w-full max-w-7xl items-start justify-between gap-3">
          <div className="pointer-events-auto w-full max-w-sm">
            <div className="rounded-2xl border bg-background/94 p-2 shadow-xl backdrop-blur-xl">
              <div className="mb-1.5 flex items-center justify-between px-1.5 pt-1">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400">
                    Arquivo do Daily
                  </p>

                  <p className="mt-0.5 text-xs font-semibold text-muted-foreground">
                    {
                      challenges.length
                    }{" "}
                    {challenges.length ===
                    1
                      ? "desafio revelado"
                      : "desafios revelados"}
                  </p>
                </div>
              </div>

              <label
                htmlFor="explore-search"
                className="sr-only"
              >
                Buscar jogador no mapa
              </label>

              <input
                id="explore-search"
                type="search"
                value={
                  query
                }
                onChange={
                  (
                    event,
                  ) => {
                    setQuery(
                      event.target
                        .value,
                    );
                  }
                }
                placeholder="Buscar jogador ou local..."
                className="h-10 w-full rounded-xl bg-muted/60 px-3 text-sm outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>
        </div>
      </div>

      {filteredChallenges.length ===
        0 && (
        <div className="pointer-events-none fixed inset-0 z-20 grid place-items-center px-6">
          <div className="max-w-sm rounded-3xl border bg-background/94 p-6 text-center shadow-2xl backdrop-blur-xl">
            <p className="text-base font-bold">
              Nenhum desafio encontrado
            </p>

            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Os jogadores aparecem aqui depois que o desafio diário é encerrado.
            </p>
          </div>
        </div>
      )}

      {selectedChallenge !==
        null && (
        <ChallengePanel
          challenge={
            selectedChallenge
          }
          onClose={() => {
            setSelectedChallengeId(
              null,
            );
          }}
        />
      )}
    </>
  );
}
