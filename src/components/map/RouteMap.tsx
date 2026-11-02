"use client";

import {
  useEffect,
  useRef,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import * as maplibregl from "maplibre-gl";
import type {
  GeoJSONSource,
  MapLayerMouseEvent,
} from "maplibre-gl";
import { useTheme } from "next-themes";

import "maplibre-gl/dist/maplibre-gl.css";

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

const LINE_SOURCE_ID =
  "career-route-line-source";
const POINT_SOURCE_ID =
  "career-route-point-source";

const LINE_CASING_LAYER_ID =
  "career-route-line-casing-layer";
const LINE_LAYER_ID =
  "career-route-line-layer";
const LINE_DIRECTION_LAYER_ID =
  "career-route-direction-layer";
const POINT_LAYER_ID =
  "career-route-point-layer";
const POINT_LABEL_LAYER_ID =
  "career-route-label-layer";
const POINT_HIT_LAYER_ID =
  "career-route-hit-layer";

export type RoutePoint = {
  lat: number;
  lng: number;
  clubName?: string;
  startYear?: number;
  endYear?: number | null;
};

type RouteMapProps = {
  points: RoutePoint[];
};

type Coordinate = [number, number];

function subscribeToClient(): () => void {
  return () => undefined;
}

function getClientSnapshot(): boolean {
  return true;
}

function getServerSnapshot(): boolean {
  return false;
}

function normalizeLongitude(
  longitude: number,
): number {
  let value = longitude;

  while (value > 180) {
    value -= 360;
  }

  while (value < -180) {
    value += 360;
  }

  return value;
}

function getWrappedDelta(
  startLongitude: number,
  endLongitude: number,
): number {
  let delta =
    endLongitude -
    startLongitude;

  if (delta > 180) {
    delta -= 360;
  }

  if (delta < -180) {
    delta += 360;
  }

  return delta;
}

function createCurvedSegment(
  start: RoutePoint,
  end: RoutePoint,
  segmentIndex: number,
): Coordinate[] {
  const deltaLng =
    getWrappedDelta(
      start.lng,
      end.lng,
    );

  const deltaLat =
    end.lat - start.lat;

  const distance =
    Math.hypot(
      deltaLng,
      deltaLat,
    );

  if (distance < 1) {
    return [
      [start.lng, start.lat],
      [end.lng, end.lat],
    ];
  }

  const midpointLng =
    start.lng +
    deltaLng / 2;

  const midpointLat =
    start.lat +
    deltaLat / 2;

  const normalLng =
    -deltaLat / distance;

  const normalLat =
    deltaLng / distance;

  const direction =
    segmentIndex % 2 === 0
      ? 1
      : -1;

  const curvature =
    Math.min(
      7,
      Math.max(
        0.35,
        distance * 0.075,
      ),
    );

  const controlLng =
    midpointLng +
    normalLng *
      curvature *
      direction;

  const controlLat =
    midpointLat +
    normalLat *
      curvature *
      direction;

  const steps = 28;

  return Array.from(
    { length: steps + 1 },
    (_, index) => {
      const t =
        index / steps;

      const inverseT =
        1 - t;

      const lng =
        inverseT *
          inverseT *
          start.lng +
        2 *
          inverseT *
          t *
          controlLng +
        t *
          t *
          (start.lng +
            deltaLng);

      const lat =
        inverseT *
          inverseT *
          start.lat +
        2 *
          inverseT *
          t *
          controlLat +
        t * t * end.lat;

      return [
        normalizeLongitude(
          lng,
        ),
        lat,
      ];
    },
  );
}

function buildLineData(
  points: RoutePoint[],
) {
  const features = [];

  for (
    let index = 0;
    index < points.length - 1;
    index += 1
  ) {
    const start =
      points[index];

    const end =
      points[index + 1];

    if (
      start === undefined ||
      end === undefined
    ) {
      continue;
    }

    features.push({
      type: "Feature" as const,
      properties: {
        segment:
          index + 1,
      },
      geometry: {
        type: "LineString" as const,
        coordinates:
          createCurvedSegment(
            start,
            end,
            index,
          ),
      },
    });
  }

  return {
    type: "FeatureCollection" as const,
    features,
  };
}

function buildPointData(
  points: RoutePoint[],
) {
  return {
    type: "FeatureCollection" as const,
    features:
      points.map(
        (
          point,
          index,
        ) => {
          const isStart =
            index === 0;

          const isEnd =
            index ===
            points.length - 1;

          const kind =
            isStart
              ? "start"
              : isEnd
                ? "end"
                : "middle";

          return {
            type: "Feature" as const,
            id: index,
            properties: {
              index,
              order:
                index + 1,
              kind,
            },
            geometry: {
              type: "Point" as const,
              coordinates: [
                point.lng,
                point.lat,
              ],
            },
          };
        },
      ),
  };
}

function getRouteBounds(
  points: RoutePoint[],
): maplibregl.LngLatBounds | null {
  const firstPoint =
    points[0];

  if (
    firstPoint === undefined
  ) {
    return null;
  }

  const bounds =
    new maplibregl.LngLatBounds(
      [
        firstPoint.lng,
        firstPoint.lat,
      ],
      [
        firstPoint.lng,
        firstPoint.lat,
      ],
    );

  for (
    const point of points.slice(
      1,
    )
  ) {
    bounds.extend([
      point.lng,
      point.lat,
    ]);
  }

  return bounds;
}

function fitRoute(
  map: maplibregl.Map,
  points: RoutePoint[],
): void {
  const bounds =
    getRouteBounds(
      points,
    );

  if (bounds === null) {
    return;
  }

  const isMobile =
    window.innerWidth < 768;

  map.fitBounds(
    bounds,
    {
      padding: isMobile
        ? {
            top: 100,
            right: 40,
            bottom: 330,
            left: 40,
          }
        : {
            top: 120,
            right: 80,
            bottom: 80,
            left: 520,
          },
      duration: 650,
      maxZoom: 5.75,
    },
  );
}

function installRouteLayers(
  map: maplibregl.Map,
  points: RoutePoint[],
  isDark: boolean,
): void {
  const lineData =
    buildLineData(
      points,
    );

  const pointData =
    buildPointData(
      points,
    );

  map.addSource(
    LINE_SOURCE_ID,
    {
      type: "geojson",
      data: lineData,
    },
  );

  map.addSource(
    POINT_SOURCE_ID,
    {
      type: "geojson",
      data: pointData,
    },
  );

  const routeColor =
    isDark
      ? "#f8fafc"
      : "#334155";

  const casingColor =
    isDark
      ? "#020617"
      : "#ffffff";

  const neutralFill =
    isDark
      ? "#0f172a"
      : "#ffffff";

  const neutralStroke =
    isDark
      ? "#cbd5e1"
      : "#475569";

  const startFill =
    isDark
      ? "#e2e8f0"
      : "#1e293b";

  const startLabel =
    isDark
      ? "#0f172a"
      : "#ffffff";

  map.addLayer({
    id:
      LINE_CASING_LAYER_ID,
    type: "line",
    source:
      LINE_SOURCE_ID,
    layout: {
      "line-cap":
        "round",
      "line-join":
        "round",
    },
    paint: {
      "line-color":
        casingColor,
      "line-width": 5,
      "line-opacity":
        isDark
          ? 0.48
          : 0.72,
    },
  });

  map.addLayer({
    id: LINE_LAYER_ID,
    type: "line",
    source:
      LINE_SOURCE_ID,
    layout: {
      "line-cap":
        "round",
      "line-join":
        "round",
    },
    paint: {
      "line-color":
        routeColor,
      "line-width": [
        "interpolate",
        ["linear"],
        ["zoom"],
        2,
        1.6,
        6,
        2.4,
      ],
      "line-opacity":
        isDark
          ? 0.88
          : 0.82,
    },
  });

  map.addLayer({
    id:
      LINE_DIRECTION_LAYER_ID,
    type: "symbol",
    source:
      LINE_SOURCE_ID,
    layout: {
      "symbol-placement":
        "line-center",
      "text-field": ">",
      "text-font": [
        "Noto Sans Regular",
      ],
      "text-size": 12,
      "text-rotation-alignment":
        "map",
      "text-keep-upright":
        false,
      "text-allow-overlap":
        true,
    },
    paint: {
      "text-color":
        routeColor,
      "text-halo-color":
        casingColor,
      "text-halo-width": 1.5,
      "text-opacity": 0.9,
    },
  });

  map.addLayer({
    id:
      POINT_LAYER_ID,
    type: "circle",
    source:
      POINT_SOURCE_ID,
    paint: {
      "circle-radius": [
        "match",
        ["get", "kind"],
        "start",
        7,
        "end",
        8,
        4.5,
      ],
      "circle-color": [
        "match",
        ["get", "kind"],
        "start",
        startFill,
        "end",
        "#16a34a",
        neutralFill,
      ],
      "circle-stroke-color": [
        "match",
        ["get", "kind"],
        "start",
        neutralFill,
        "end",
        neutralFill,
        neutralStroke,
      ],
      "circle-stroke-width": [
        "match",
        ["get", "kind"],
        "middle",
        1.5,
        2.5,
      ],
      "circle-opacity": 1,
    },
  });

  map.addLayer({
    id:
      POINT_LABEL_LAYER_ID,
    type: "symbol",
    source:
      POINT_SOURCE_ID,
    layout: {
      "text-field": [
        "to-string",
        ["get", "order"],
      ],
      "text-font": [
        "Noto Sans Regular",
      ],
      "text-size": [
        "match",
        ["get", "kind"],
        "middle",
        10,
        11,
      ],
      "text-offset": [
        0,
        -1.25,
      ],
      "text-anchor":
        "bottom",
      "text-allow-overlap":
        false,
      "text-ignore-placement":
        false,
    },
    paint: {
      "text-color": [
        "match",
        ["get", "kind"],
        "start",
        startLabel,
        isDark
          ? "#f8fafc"
          : "#0f172a",
      ],
      "text-halo-color":
        isDark
          ? "#0f172a"
          : "#ffffff",
      "text-halo-width": 2,
      "text-halo-blur": 0.5,
    },
  });

  map.addLayer({
    id:
      POINT_HIT_LAYER_ID,
    type: "circle",
    source:
      POINT_SOURCE_ID,
    paint: {
      "circle-radius": 18,
      "circle-color":
        "#000000",
      "circle-opacity": 0.01,
    },
  });
}

function updateRouteData(
  map: maplibregl.Map,
  points: RoutePoint[],
): void {
  const lineSource =
    map.getSource(
      LINE_SOURCE_ID,
    ) as GeoJSONSource | undefined;

  const pointSource =
    map.getSource(
      POINT_SOURCE_ID,
    ) as GeoJSONSource | undefined;

  if (
    lineSource !== undefined
  ) {
    lineSource.setData(
      buildLineData(
        points,
      ),
    );
  }

  if (
    pointSource !== undefined
  ) {
    pointSource.setData(
      buildPointData(
        points,
      ),
    );
  }
}

function formatYears(
  point: RoutePoint,
): string | null {
  if (
    point.startYear ===
    undefined
  ) {
    return null;
  }

  const endYear =
    point.endYear === null
      ? "Atual"
      : point.endYear ??
        point.startYear;

  return `${point.startYear}–${endYear}`;
}

function createPopupContent({
  point,
  index,
  total,
  isDark,
}: {
  point: RoutePoint;
  index: number;
  total: number;
  isDark: boolean;
}): HTMLDivElement {
  const root =
    document.createElement(
      "div",
    );

  root.style.minWidth =
    "150px";

  const eyebrow =
    document.createElement(
      "p",
    );

  eyebrow.textContent =
    index === 0
      ? "Início da carreira"
      : index === total - 1
        ? "Parada mais recente"
        : `Parada ${index + 1} de ${total}`;

  eyebrow.style.margin =
    "0";
  eyebrow.style.fontSize =
    "10px";
  eyebrow.style.fontWeight =
    "700";
  eyebrow.style.letterSpacing =
    "0.08em";
  eyebrow.style.textTransform =
    "uppercase";
  eyebrow.style.color =
    isDark
      ? "#94a3b8"
      : "#64748b";

  const title =
    document.createElement(
      "p",
    );

  title.textContent =
    point.clubName ??
    `Parada ${index + 1}`;

  title.style.margin =
    "4px 0 0";
  title.style.fontSize =
    "14px";
  title.style.fontWeight =
    "700";
  title.style.lineHeight =
    "1.25";
  title.style.color =
    isDark
      ? "#f8fafc"
      : "#0f172a";

  root.append(
    eyebrow,
    title,
  );

  const years =
    formatYears(
      point,
    );

  if (years !== null) {
    const period =
      document.createElement(
        "p",
      );

    period.textContent =
      years;

    period.style.margin =
      "4px 0 0";
    period.style.fontSize =
      "12px";
    period.style.color =
      isDark
        ? "#cbd5e1"
        : "#475569";

    root.append(
      period,
    );
  }

  return root;
}

function stylePopup(
  popup: maplibregl.Popup,
  isDark: boolean,
): void {
  const element =
    popup.getElement();

  const content =
    element.querySelector(
      ".maplibregl-popup-content",
    );

  const tip =
    element.querySelector(
      ".maplibregl-popup-tip",
    );

  if (
    content instanceof
    HTMLElement
  ) {
    content.style.padding =
      "12px 14px";
    content.style.borderRadius =
      "14px";
    content.style.background =
      isDark
        ? "#0f172a"
        : "#ffffff";
    content.style.border =
      isDark
        ? "1px solid rgba(148,163,184,0.24)"
        : "1px solid rgba(15,23,42,0.10)";
    content.style.boxShadow =
      "0 12px 30px rgba(15,23,42,0.18)";
  }

  if (
    tip instanceof
    HTMLElement
  ) {
    tip.style.display =
      "none";
  }
}

export function RouteMap({
  points,
}: RouteMapProps) {
  const canUsePortal =
    useSyncExternalStore(
      subscribeToClient,
      getClientSnapshot,
      getServerSnapshot,
    );

  const { resolvedTheme } =
    useTheme();

  const containerRef =
    useRef<HTMLDivElement | null>(
      null,
    );

  const mapRef =
    useRef<maplibregl.Map | null>(
      null,
    );

  const popupRef =
    useRef<maplibregl.Popup | null>(
      null,
    );

  const pointsRef =
    useRef<RoutePoint[]>(
      points,
    );

  const isDarkRef =
    useRef(false);

  const currentStyleRef =
    useRef(
      LIGHT_MAP_STYLE,
    );

  useEffect(() => {
    pointsRef.current =
      points;

    const map =
      mapRef.current;

    if (
      map === null ||
      !map.isStyleLoaded()
    ) {
      return;
    }

    updateRouteData(
      map,
      points,
    );

    fitRoute(
      map,
      points,
    );
  }, [points]);

  useEffect(() => {
    if (
      !canUsePortal ||
      containerRef.current ===
        null ||
      mapRef.current !== null
    ) {
      return;
    }

    const map =
      new maplibregl.Map({
        container:
          containerRef.current,
        style:
          LIGHT_MAP_STYLE,
        center: [0, 20],
        zoom: 1.5,
      });

    currentStyleRef.current =
      LIGHT_MAP_STYLE;

    mapRef.current = map;

    map.addControl(
      new maplibregl.NavigationControl({
        showCompass: false,
      }),
      "bottom-right",
    );

    const handleStyleLoad =
      () => {
        installRouteLayers(
          map,
          pointsRef.current,
          isDarkRef.current,
        );

        fitRoute(
          map,
          pointsRef.current,
        );
      };

    const handlePointClick = (
      event: MapLayerMouseEvent,
    ) => {
      const feature =
        event.features?.[0];

      const rawIndex =
        feature?.properties
          ?.index;

      const index =
        typeof rawIndex ===
        "number"
          ? rawIndex
          : Number(
              rawIndex,
            );

      const point =
        pointsRef.current[
          index
        ];

      if (
        point === undefined ||
        !Number.isInteger(
          index,
        )
      ) {
        return;
      }

      popupRef.current?.remove();

      const popup =
        new maplibregl.Popup({
          closeButton: false,
          closeOnClick: true,
          offset: 14,
          maxWidth: "260px",
        })
          .setLngLat([
            point.lng,
            point.lat,
          ])
          .setDOMContent(
            createPopupContent({
              point,
              index,
              total:
                pointsRef.current
                  .length,
              isDark:
                isDarkRef.current,
            }),
          )
          .addTo(map);

      stylePopup(
        popup,
        isDarkRef.current,
      );

      popupRef.current =
        popup;
    };

    const handleMouseEnter =
      () => {
        map.getCanvas().style.cursor =
          "pointer";
      };

    const handleMouseLeave =
      () => {
        map.getCanvas().style.cursor =
          "";
      };

    const handleResize =
      () => {
        map.resize();

        fitRoute(
          map,
          pointsRef.current,
        );
      };

    map.on(
      "style.load",
      handleStyleLoad,
    );

    map.on(
      "click",
      POINT_HIT_LAYER_ID,
      handlePointClick,
    );

    map.on(
      "mouseenter",
      POINT_HIT_LAYER_ID,
      handleMouseEnter,
    );

    map.on(
      "mouseleave",
      POINT_HIT_LAYER_ID,
      handleMouseLeave,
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

      popupRef.current?.remove();
      popupRef.current = null;

      map.remove();
      mapRef.current = null;
    };
  }, [canUsePortal]);

  useEffect(() => {
    const isDark =
      resolvedTheme ===
      "dark";

    isDarkRef.current =
      isDark;

    const map =
      mapRef.current;

    if (map === null) {
      return;
    }

    const nextStyle =
      isDark
        ? DARK_MAP_STYLE
        : LIGHT_MAP_STYLE;

    if (
      currentStyleRef.current ===
      nextStyle
    ) {
      return;
    }

    popupRef.current?.remove();
    popupRef.current = null;

    currentStyleRef.current =
      nextStyle;

    map.setStyle(
      nextStyle,
    );
  }, [resolvedTheme]);

  if (!canUsePortal) {
    return null;
  }

  return createPortal(
    <div
      ref={containerRef}
      aria-label="Mapa da trajetória do jogador"
      className="fixed inset-0 z-10 h-dvh w-screen bg-muted"
    />,
    document.body,
  );
}
