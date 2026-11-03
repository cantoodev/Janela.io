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

const LINE_CASING_LAYER_ID =
  "career-route-line-casing-layer";

const LINE_LAYER_ID =
  "career-route-line-layer";

const MARKER_SIZE =
  38;

const MARKER_MIN_DISTANCE =
  44;

const MARKER_OFFSET_CANDIDATES:
  readonly (
    readonly [
      number,
      number,
    ]
  )[] = [
    [0, 0],
    [0, -46],
    [46, 0],
    [0, 46],
    [-46, 0],
    [34, -34],
    [34, 34],
    [-34, 34],
    [-34, -34],
    [0, -62],
    [62, 0],
    [0, 62],
    [-62, 0],
    [48, -48],
    [48, 48],
    [-48, 48],
    [-48, -48],
  ];

export type RoutePoint = {
  lat: number;
  lng: number;
  clubName?: string;
  crest?: string;
  startYear?: number;
  endYear?: number | null;
};

type RouteMapProps = {
  points: RoutePoint[];
};

type Coordinate = [
  number,
  number,
];

type RouteLineFeature = {
  type:
    "Feature";
  properties: {
    segment:
      number;
  };
  geometry: {
    type:
      "LineString";
    coordinates:
      Coordinate[];
  };
};

type RouteLineData = {
  type:
    "FeatureCollection";
  features:
    RouteLineFeature[];
};

type MarkerRecord = {
  marker:
    maplibregl.Marker;
  holder:
    HTMLDivElement;
  badge:
    HTMLButtonElement;
  connector:
    HTMLSpanElement;
  startClubCard:
    HTMLDivElement | null;
  collisionRadius:
    number;
  index:
    number;
  offsetX:
    number;
  offsetY:
    number;
  revealed:
    boolean;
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

function prefersReducedMotion():
  boolean {
  return window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
}

function normalizeLongitude(
  longitude:
    number,
): number {
  let value =
    longitude;

  while (
    value >
    180
  ) {
    value -=
      360;
  }

  while (
    value <
    -180
  ) {
    value +=
      360;
  }

  return value;
}

function getWrappedDelta(
  startLongitude:
    number,
  endLongitude:
    number,
): number {
  let delta =
    endLongitude -
    startLongitude;

  if (
    delta >
    180
  ) {
    delta -=
      360;
  }

  if (
    delta <
    -180
  ) {
    delta +=
      360;
  }

  return delta;
}

function createCurvedSegment(
  start:
    RoutePoint,
  end:
    RoutePoint,
  segmentIndex:
    number,
): Coordinate[] {
  const deltaLng =
    getWrappedDelta(
      start.lng,
      end.lng,
    );

  const deltaLat =
    end.lat -
    start.lat;

  const distance =
    Math.hypot(
      deltaLng,
      deltaLat,
    );

  if (
    distance <
    1
  ) {
    return [
      [
        start.lng,
        start.lat,
      ],
      [
        end.lng,
        end.lat,
      ],
    ];
  }

  const midpointLng =
    start.lng +
    deltaLng /
      2;

  const midpointLat =
    start.lat +
    deltaLat /
      2;

  const normalLng =
    -deltaLat /
    distance;

  const normalLat =
    deltaLng /
    distance;

  const direction =
    segmentIndex %
      2 ===
    0
      ? 1
      : -1;

  const curvature =
    Math.min(
      7,
      Math.max(
        0.35,
        distance *
          0.075,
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

  const steps =
    28;

  return Array.from(
    {
      length:
        steps + 1,
    },
    (
      _,
      index,
    ) => {
      const t =
        index /
        steps;

      const inverseT =
        1 -
        t;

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
          (
            start.lng +
            deltaLng
          );

      const lat =
        inverseT *
          inverseT *
          start.lat +
        2 *
          inverseT *
          t *
          controlLat +
        t *
          t *
          end.lat;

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
  points:
    RoutePoint[],
): RouteLineData {
  const features:
    RouteLineFeature[] =
    [];

  for (
    let index =
      0;
    index <
    points.length -
      1;
    index += 1
  ) {
    const start =
      points[
        index
      ];

    const end =
      points[
        index + 1
      ];

    if (
      start ===
        undefined ||
      end ===
        undefined
    ) {
      continue;
    }

    features.push({
      type:
        "Feature",
      properties: {
        segment:
          index + 1,
      },
      geometry: {
        type:
          "LineString",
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
    type:
      "FeatureCollection",
    features,
  };
}

function buildAnimatedLineData(
  fullData:
    RouteLineData,
  progress:
    number,
): RouteLineData {
  const segmentCount =
    fullData.features
      .length;

  if (
    segmentCount ===
      0 ||
    progress >=
      1
  ) {
    return fullData;
  }

  if (
    progress <=
    0
  ) {
    return {
      type:
        "FeatureCollection",
      features: [],
    };
  }

  const features:
    RouteLineFeature[] =
    [];

  for (
    let index =
      0;
    index <
    segmentCount;
    index += 1
  ) {
    const feature =
      fullData.features[
        index
      ];

    if (
      feature ===
      undefined
    ) {
      continue;
    }

    const segmentStart =
      index /
      segmentCount;

    const segmentEnd =
      (
        index +
        1
      ) /
      segmentCount;

    if (
      progress >=
      segmentEnd
    ) {
      features.push(
        feature,
      );

      continue;
    }

    if (
      progress <=
      segmentStart
    ) {
      continue;
    }

    const localProgress =
      (
        progress -
        segmentStart
      ) /
      (
        segmentEnd -
        segmentStart
      );

    const coordinates =
      feature
        .geometry
        .coordinates;

    const lastIndex =
      coordinates.length -
      1;

    if (
      lastIndex <
      1
    ) {
      features.push(
        feature,
      );

      continue;
    }

    const visibleLastIndex =
      Math.max(
        1,
        Math.min(
          lastIndex,
          Math.ceil(
            lastIndex *
              localProgress,
          ),
        ),
      );

    features.push({
      ...feature,
      geometry: {
        ...feature
          .geometry,
        coordinates:
          coordinates.slice(
            0,
            visibleLastIndex +
              1,
          ),
      },
    });
  }

  return {
    type:
      "FeatureCollection",
    features,
  };
}

function getRouteGeometryKey(
  points:
    RoutePoint[],
): string {
  return points
    .map(
      (
        point,
      ) =>
        `${point.lat.toFixed(5)},${point.lng.toFixed(5)}`,
    )
    .join(
      "|",
    );
}

function getRouteBounds(
  points:
    RoutePoint[],
):
  | maplibregl.LngLatBounds
  | null {
  const firstPoint =
    points[0];

  if (
    firstPoint ===
    undefined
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
    const point of
      points.slice(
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
  map:
    maplibregl.Map,
  points:
    RoutePoint[],
): void {
  const bounds =
    getRouteBounds(
      points,
    );

  if (
    bounds ===
    null
  ) {
    return;
  }

  const isMobile =
    window.innerWidth <
    768;

  map.fitBounds(
    bounds,
    {
      padding:
        isMobile
          ? {
              top: 104,
              right: 112,
              bottom: 334,
              left: 112,
            }
          : {
              top: 120,
              right: 90,
              bottom: 90,
              left: 530,
            },
      duration:
        prefersReducedMotion()
          ? 0
          : 560,
      maxZoom:
        5.75,
    },
  );
}

function installRouteLayers(
  map:
    maplibregl.Map,
  points:
    RoutePoint[],
  isDark:
    boolean,
  startEmpty:
    boolean,
): void {
  const fullData =
    buildLineData(
      points,
    );

  const initialData =
    startEmpty
      ? buildAnimatedLineData(
          fullData,
          0,
        )
      : fullData;

  const source =
    map.getSource(
      LINE_SOURCE_ID,
    ) as
      | GeoJSONSource
      | undefined;

  if (
    source ===
    undefined
  ) {
    map.addSource(
      LINE_SOURCE_ID,
      {
        type:
          "geojson",
        data:
          initialData,
      },
    );
  } else {
    source.setData(
      initialData,
    );
  }

  const routeColor =
    "#10b981";

  const casingColor =
    isDark
      ? "#020617"
      : "#ffffff";

  if (
    map.getLayer(
      LINE_CASING_LAYER_ID,
    ) ===
    undefined
  ) {
    map.addLayer({
      id:
        LINE_CASING_LAYER_ID,
      type:
        "line",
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
        "line-width": [
          "interpolate",
          [
            "linear",
          ],
          [
            "zoom",
          ],
          2,
          6,
          6,
          8,
        ],
        "line-opacity":
          isDark
            ? 0.72
            : 0.92,
      },
    });
  }

  if (
    map.getLayer(
      LINE_LAYER_ID,
    ) ===
    undefined
  ) {
    map.addLayer({
      id:
        LINE_LAYER_ID,
      type:
        "line",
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
          [
            "linear",
          ],
          [
            "zoom",
          ],
          2,
          2.6,
          6,
          4,
        ],
        "line-opacity":
          0.95,
      },
    });
  }
}

function updateRouteLineData(
  map:
    maplibregl.Map,
  points:
    RoutePoint[],
): void {
  const source =
    map.getSource(
      LINE_SOURCE_ID,
    ) as
      | GeoJSONSource
      | undefined;

  if (
    source ===
    undefined
  ) {
    return;
  }

  source.setData(
    buildLineData(
      points,
    ),
  );
}

function formatYears(
  point:
    RoutePoint,
):
  | string
  | null {
  if (
    point.startYear ===
    undefined
  ) {
    return null;
  }

  const endYear =
    point.endYear ===
    null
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
  point:
    RoutePoint;
  index:
    number;
  total:
    number;
  isDark:
    boolean;
}): HTMLDivElement {
  const root =
    document.createElement(
      "div",
    );

  root.style.minWidth =
    "168px";

  const eyebrow =
    document.createElement(
      "p",
    );

  eyebrow.textContent =
    index ===
    0
      ? "Início da carreira"
      : index ===
          total - 1
        ? "Parada mais recente"
        : `Parada ${index + 1} de ${total}`;

  eyebrow.style.margin =
    "0";

  eyebrow.style.fontSize =
    "10px";

  eyebrow.style.fontWeight =
    "800";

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
    "5px 0 0";

  title.style.fontSize =
    "14px";

  title.style.fontWeight =
    "800";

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

  if (
    years !==
    null
  ) {
    const period =
      document.createElement(
        "p",
      );

    period.textContent =
      years;

    period.style.margin =
      "5px 0 0";

    period.style.fontSize =
      "12px";

    period.style.fontWeight =
      "600";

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
  popup:
    maplibregl.Popup,
  isDark:
    boolean,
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
      "13px 15px";

    content.style.borderRadius =
      "16px";

    content.style.background =
      isDark
        ? "rgba(15, 23, 42, 0.97)"
        : "rgba(255, 255, 255, 0.98)";

    content.style.border =
      isDark
        ? "1px solid rgba(148, 163, 184, 0.24)"
        : "1px solid rgba(15, 23, 42, 0.12)";

    content.style.boxShadow =
      isDark
        ? "0 16px 36px rgba(0, 0, 0, 0.34)"
        : "0 16px 36px rgba(15, 23, 42, 0.18)";

    content.style.backdropFilter =
      "blur(12px)";
  }

  if (
    tip instanceof
    HTMLElement
  ) {
    tip.style.display =
      "none";
  }
}

function createMarkerRecord({
  map,
  point,
  index,
  total,
  reducedMotion,
  onActivate,
}: {
  map:
    maplibregl.Map;
  point:
    RoutePoint;
  index:
    number;
  total:
    number;
  reducedMotion:
    boolean;
  onActivate:
    (
      index:
        number,
    ) => void;
}): MarkerRecord {
  const root =
    document.createElement(
      "div",
    );

  root.style.width =
    "1px";

  root.style.height =
    "1px";

  root.style.pointerEvents =
    "none";

  const connector =
    document.createElement(
      "span",
    );

  connector.style.position =
    "absolute";

  connector.style.left =
    "0";

  connector.style.top =
    "0";

  connector.style.height =
    "2px";

  connector.style.borderRadius =
    "999px";

  connector.style.transformOrigin =
    "left center";

  connector.style.pointerEvents =
    "none";

  connector.style.opacity =
    "0";

  connector.style.transition =
    reducedMotion
      ? "none"
      : "opacity 160ms ease-out";

  const holder =
    document.createElement(
      "div",
    );

  holder.style.position =
    "absolute";

  holder.style.left =
    "0";

  holder.style.top =
    "0";

  holder.style.width =
    `${MARKER_SIZE}px`;

  holder.style.height =
    `${MARKER_SIZE}px`;

  holder.style.display =
    "flex";

  holder.style.alignItems =
    "center";

  holder.style.justifyContent =
    "center";

  holder.style.opacity =
    "0";

  holder.style.pointerEvents =
    "none";

  holder.style.transition =
    reducedMotion
      ? "none"
      : "transform 220ms cubic-bezier(0.2, 0.8, 0.2, 1), opacity 180ms ease-out";

  holder.style.overflow =
    "visible";

  const startClubName =
    index === 0
      ? point.clubName ??
        null
      : null;

  const startClubCrest =
    index === 0
      ? point.crest ??
        null
      : null;

  const startClubCard =
    startClubName !==
    null
      ? document.createElement(
          "div",
        )
      : null;

  if (
    startClubCard !==
    null &&
    startClubName !==
      null
  ) {
    startClubCard.title =
      startClubName;

    startClubCard.style.position =
      "absolute";

    startClubCard.style.left =
      "50%";

    startClubCard.style.top =
      "-14px";

    startClubCard.style.display =
      "flex";

    startClubCard.style.flexDirection =
      "column";

    startClubCard.style.gap =
      "7px";

    startClubCard.style.minWidth =
      "168px";

    startClubCard.style.maxWidth =
      "220px";

    startClubCard.style.padding =
      "10px 12px";

    startClubCard.style.borderRadius =
      "14px";

    startClubCard.style.fontFamily =
      "inherit";

    startClubCard.style.lineHeight =
      "1.1";

    startClubCard.style.whiteSpace =
      "normal";

    startClubCard.style.overflowWrap =
      "anywhere";

    startClubCard.style.transform =
      "translate(-50%, -100%)";

    startClubCard.style.pointerEvents =
      "none";

    startClubCard.style.zIndex =
      "1";

    const headerRow =
      document.createElement(
        "div",
      );

    headerRow.style.display =
      "flex";

    headerRow.style.alignItems =
      "center";

    headerRow.style.justifyContent =
      "space-between";

    headerRow.style.gap =
      "10px";

    const headerText =
      document.createElement(
        "span",
      );

    headerText.textContent =
      "Primeiro clube";

    headerText.style.fontSize =
      "11px";

    headerText.style.fontWeight =
      "800";

    headerText.style.textTransform =
      "uppercase";

    headerText.style.letterSpacing =
      "0.08em";

    headerText.style.opacity =
      "0.78";

    headerText.style.flex =
      "1";

    headerRow.append(
      headerText,
    );

    if (
      startClubCrest !==
      null
    ) {
      const crestBox =
        document.createElement(
          "div",
        );

      crestBox.style.display =
        "grid";

      crestBox.style.placeItems =
        "center";

      crestBox.style.width =
        "28px";

      crestBox.style.height =
        "28px";

      crestBox.style.borderRadius =
        "9999px";

      crestBox.style.overflow =
        "hidden";

      crestBox.style.flexShrink =
        "0";

      const crestImage =
        document.createElement(
          "img",
        );

      crestImage.src =
        startClubCrest;

      crestImage.alt =
        "";

      crestImage.width =
        24;

      crestImage.height =
        24;

      crestImage.style.width =
        "24px";

      crestImage.style.height =
        "24px";

      crestImage.style.objectFit =
        "contain";

      crestBox.append(
        crestImage,
      );

      headerRow.append(
        crestBox,
      );
    }

    const clubName =
      document.createElement(
        "div",
      );

    clubName.textContent =
      startClubName;

    clubName.style.fontSize =
      "13px";

    clubName.style.fontWeight =
      "800";

    clubName.style.lineHeight =
      "1.2";

    startClubCard.append(
      headerRow,
      clubName,
    );
  }

  const badge =
    document.createElement(
      "button",
    );

  badge.type =
    "button";

  badge.textContent =
    String(
      index + 1,
    );

  const markerLabel =
    index === 0 &&
    point.clubName !==
      undefined
      ? `Parada 1 de ${total}: ${point.clubName}`
      : `Parada ${index + 1} de ${total}`;

  badge.setAttribute(
    "aria-label",
    markerLabel,
  );

  badge.title =
    markerLabel;

  badge.style.width =
    "100%";

  badge.style.height =
    "100%";

  badge.style.display =
    "grid";

  badge.style.placeItems =
    "center";

  badge.style.borderRadius =
    "999px";

  badge.style.fontFamily =
    "inherit";

  badge.style.fontSize =
    "13px";

  badge.style.fontWeight =
    "800";

  badge.style.lineHeight =
    "1";

  badge.style.cursor =
    "pointer";

  badge.style.pointerEvents =
    "auto";

  badge.style.outline =
    "none";

  badge.style.transition =
    reducedMotion
      ? "none"
      : "transform 140ms ease-out, box-shadow 160ms ease-out, border-color 160ms ease-out";

  const handleEnter =
    () => {
      badge.style.transform =
        "scale(1.07)";
    };

  const handleLeave =
    () => {
      badge.style.transform =
        "scale(1)";
    };

  const handleFocus =
    () => {
      badge.style.transform =
        "scale(1.07)";

      badge.style.outline =
        "3px solid rgba(16, 185, 129, 0.24)";

      badge.style.outlineOffset =
        "2px";
    };

  const handleBlur =
    () => {
      badge.style.transform =
        "scale(1)";

      badge.style.outline =
        "none";
    };

  const handleClick =
    (
      event:
        MouseEvent,
    ) => {
      event.stopPropagation();

      onActivate(
        index,
      );
    };

  badge.addEventListener(
    "mouseenter",
    handleEnter,
  );

  badge.addEventListener(
    "mouseleave",
    handleLeave,
  );

  badge.addEventListener(
    "focus",
    handleFocus,
  );

  badge.addEventListener(
    "blur",
    handleBlur,
  );

  badge.addEventListener(
    "click",
    handleClick,
  );

  if (
    startClubCard !==
    null
  ) {
    holder.append(
      startClubCard,
    );
  }

  holder.append(
    badge,
  );

  root.append(
    connector,
    holder,
  );

  const marker =
    new maplibregl.Marker({
      element:
        root,
      anchor:
        "center",
    })
      .setLngLat([
        0,
        0,
      ])
      .addTo(
        map,
      );

  return {
    marker,
    holder,
    badge,
    connector,
    startClubCard,
    collisionRadius:
      startClubCard ===
      null
        ? MARKER_MIN_DISTANCE /
          2
        : Math.min(
            132,
            Math.max(
              88,
              (
                startClubName
                  ?.length ??
                0
              ) *
                4.1 +
                44,
            ),
          ),
    index,
    offsetX:
      0,
    offsetY:
      0,
    revealed:
      false,
  };
}

function styleMarker(
  record:
    MarkerRecord,
  isDark:
    boolean,
  total:
    number,
): void {
  const isEnd =
    record.index ===
    total - 1;

  record.badge.style.background =
    isDark
      ? "rgba(15, 23, 42, 0.96)"
      : "rgba(255, 255, 255, 0.97)";

  record.badge.style.color =
    isDark
      ? "#f8fafc"
      : "#0f172a";

  record.badge.style.border =
    isEnd
      ? "2px solid #10b981"
      : isDark
        ? "2px solid rgba(203, 213, 225, 0.42)"
        : "2px solid rgba(15, 23, 42, 0.22)";

  record.badge.style.boxShadow =
    isEnd
      ? isDark
        ? "0 0 0 4px rgba(16, 185, 129, 0.14), 0 8px 22px rgba(0, 0, 0, 0.34)"
        : "0 0 0 4px rgba(16, 185, 129, 0.12), 0 8px 22px rgba(15, 23, 42, 0.18)"
      : isDark
        ? "0 8px 22px rgba(0, 0, 0, 0.34)"
        : "0 8px 22px rgba(15, 23, 42, 0.16)";

  record.connector.style.background =
    isDark
      ? "rgba(226, 232, 240, 0.46)"
      : "rgba(15, 23, 42, 0.30)";

  if (
    record.startClubCard !==
    null
  ) {
    record.startClubCard.style.background =
      isDark
        ? "rgba(15, 23, 42, 0.96)"
        : "rgba(255, 255, 255, 0.98)";

    record.startClubCard.style.color =
      isDark
        ? "#f8fafc"
        : "#0f172a";

    record.startClubCard.style.border =
      isDark
        ? "1px solid rgba(203, 213, 225, 0.24)"
        : "1px solid rgba(15, 23, 42, 0.12)";

    record.startClubCard.style.boxShadow =
      isDark
        ? "0 12px 28px rgba(0, 0, 0, 0.34)"
        : "0 12px 28px rgba(15, 23, 42, 0.14)";

    const [
      headerRow,
    ] =
      Array.from(
        record.startClubCard
          .children,
      );

    if (
      headerRow instanceof
      HTMLDivElement
    ) {
      const crestBox =
        headerRow.lastElementChild;

      if (
        crestBox instanceof
        HTMLDivElement
      ) {
        crestBox.style.background =
          isDark
            ? "rgba(255, 255, 255, 0.08)"
            : "rgba(15, 23, 42, 0.05)";

        crestBox.style.border =
          isDark
            ? "1px solid rgba(203, 213, 225, 0.18)"
            : "1px solid rgba(15, 23, 42, 0.08)";
      }
    }
  }
}

function applyMarkerTheme(
  records:
    MarkerRecord[],
  isDark:
    boolean,
  total:
    number,
): void {
  for (
    const record of
      records
  ) {
    styleMarker(
      record,
      isDark,
      total,
    );
  }
}

function renderMarkerPosition(
  record:
    MarkerRecord,
): void {
  const scale =
    record.revealed
      ? 1
      : 0.72;

  record.holder.style.transform =
    `translate(-50%, -50%) translate(${record.offsetX}px, ${record.offsetY}px) scale(${scale})`;

  record.holder.style.opacity =
    record.revealed
      ? "1"
      : "0";

  const distance =
    Math.hypot(
      record.offsetX,
      record.offsetY,
    );

  if (
    distance <
    4
  ) {
    record.connector.style.opacity =
      "0";

    record.connector.style.width =
      "0";

    return;
  }

  const angle =
    Math.atan2(
      record.offsetY,
      record.offsetX,
    ) *
    (
      180 /
      Math.PI
    );

  record.connector.style.width =
    `${Math.max(
      0,
      distance -
        MARKER_SIZE /
          2,
    )}px`;

  record.connector.style.transform =
    `rotate(${angle}deg)`;

  record.connector.style.opacity =
    record.revealed
      ? "0.72"
      : "0";
}

function setMarkerRevealed(
  record:
    MarkerRecord,
  revealed:
    boolean,
): void {
  if (
    record.revealed ===
    revealed
  ) {
    return;
  }

  record.revealed =
    revealed;

  renderMarkerPosition(
    record,
  );
}

function revealAllMarkers(
  records:
    MarkerRecord[],
): void {
  for (
    const record of
      records
  ) {
    setMarkerRevealed(
      record,
      true,
    );
  }
}

function hideAllMarkers(
  records:
    MarkerRecord[],
): void {
  for (
    const record of
      records
  ) {
    record.revealed =
      false;

    renderMarkerPosition(
      record,
    );
  }
}

function revealMarkersForProgress(
  records:
    MarkerRecord[],
  progress:
    number,
  pointCount:
    number,
): void {
  for (
    const record of
      records
  ) {
    const threshold =
      pointCount <=
      1
        ? 0
        : record.index /
          (
            pointCount -
            1
          );

    setMarkerRevealed(
      record,
      progress +
          0.001 >=
        threshold,
    );
  }
}

function reflowMarkerOffsets(
  map:
    maplibregl.Map,
  records:
    MarkerRecord[],
): void {
  const placed:
    {
      x:
        number;
      y:
        number;
      radius:
        number;
    }[] = [];

  for (
    const record of
      records
  ) {
    const base =
      map.project(
        record.marker
          .getLngLat(),
      );

    let selectedX =
      0;

    let selectedY =
      0;

    let foundFreePosition =
      false;

    for (
      const candidate of
        MARKER_OFFSET_CANDIDATES
    ) {
      const [
        offsetX,
        offsetY,
      ] =
        candidate;

      const candidateX =
        base.x +
        offsetX;

      const candidateY =
        base.y +
        offsetY;

      const collides =
        placed.some(
          (
            position,
          ) =>
            Math.hypot(
              candidateX -
                position.x,
              candidateY -
                position.y,
            ) <
            record.collisionRadius +
              position.radius,
        );

      if (
        collides
      ) {
        continue;
      }

      selectedX =
        offsetX;

      selectedY =
        offsetY;

      foundFreePosition =
        true;

      break;
    }

    if (
      !foundFreePosition
    ) {
      const fallbackIndex =
        record.index %
        8;

      const angle =
        fallbackIndex *
        (
          Math.PI /
          4
        );

      const radius =
        76 +
        Math.floor(
          record.index /
          8,
        ) *
          18;

      selectedX =
        Math.round(
          Math.cos(
            angle,
          ) *
            radius,
        );

      selectedY =
        Math.round(
          Math.sin(
            angle,
          ) *
            radius,
        );
    }

    record.offsetX =
      selectedX;

    record.offsetY =
      selectedY;

    placed.push({
      x:
        base.x +
        selectedX,
      y:
        base.y +
        selectedY,
      radius:
        record.collisionRadius,
    });

    renderMarkerPosition(
      record,
    );
  }
}

function clearMarkers(
  records:
    MarkerRecord[],
): void {
  for (
    const record of
      records
  ) {
    record.marker.remove();
  }

  records.length =
    0;
}

function showPointPopup({
  map,
  index,
  points,
  isDark,
  popupRef,
}: {
  map:
    maplibregl.Map;
  index:
    number;
  points:
    RoutePoint[];
  isDark:
    boolean;
  popupRef:
    {
      current:
        maplibregl.Popup | null;
    };
}): void {
  const point =
    points[
      index
    ];

  if (
    point ===
    undefined
  ) {
    return;
  }

  popupRef.current?.remove();

  const popup =
    new maplibregl.Popup({
      closeButton:
        false,
      closeOnClick:
        true,
      offset:
        22,
      maxWidth:
        "280px",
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
            points.length,
          isDark,
        }),
      )
      .addTo(
        map,
      );

  stylePopup(
    popup,
    isDark,
  );

  popupRef.current =
    popup;
}

function rebuildMarkers({
  map,
  points,
  records,
  isDark,
  reducedMotion,
  onActivate,
}: {
  map:
    maplibregl.Map;
  points:
    RoutePoint[];
  records:
    MarkerRecord[];
  isDark:
    boolean;
  reducedMotion:
    boolean;
  onActivate:
    (
      index:
        number,
    ) => void;
}): void {
  clearMarkers(
    records,
  );

  for (
    let index =
      0;
    index <
    points.length;
    index += 1
  ) {
    const point =
      points[
        index
      ];

    if (
      point ===
      undefined
    ) {
      continue;
    }

    const record =
      createMarkerRecord({
        map,
        point,
        index,
        total:
          points.length,
        reducedMotion,
        onActivate,
      });

    record.marker.setLngLat([
      point.lng,
      point.lat,
    ]);

    styleMarker(
      record,
      isDark,
      points.length,
    );

    records.push(
      record,
    );
  }

  reflowMarkerOffsets(
    map,
    records,
  );
}

function cancelRouteAnimation(
  frameRef:
    {
      current:
        number | null;
    },
): void {
  if (
    frameRef.current ===
    null
  ) {
    return;
  }

  window.cancelAnimationFrame(
    frameRef.current,
  );

  frameRef.current =
    null;
}

function animateRoute({
  map,
  points,
  records,
  frameRef,
  reducedMotion,
  onComplete,
}: {
  map:
    maplibregl.Map;
  points:
    RoutePoint[];
  records:
    MarkerRecord[];
  frameRef:
    {
      current:
        number | null;
    };
  reducedMotion:
    boolean;
  onComplete:
    () => void;
}): void {
  cancelRouteAnimation(
    frameRef,
  );

  const source =
    map.getSource(
      LINE_SOURCE_ID,
    ) as
      | GeoJSONSource
      | undefined;

  if (
    source ===
    undefined
  ) {
    return;
  }

  const fullData =
    buildLineData(
      points,
    );

  if (
    reducedMotion ||
    points.length <=
      1
  ) {
    source.setData(
      fullData,
    );

    revealAllMarkers(
      records,
    );

    onComplete();

    return;
  }

  hideAllMarkers(
    records,
  );

  revealMarkersForProgress(
    records,
    0,
    points.length,
  );

  source.setData(
    buildAnimatedLineData(
      fullData,
      0,
    ),
  );

  const startedAt =
    performance.now();

  const duration =
    Math.min(
      1450,
      Math.max(
        900,
        680 +
          points.length *
            95,
      ),
    );

  const runFrame =
    (
      now:
        number,
    ) => {
      const currentSource =
        map.getSource(
          LINE_SOURCE_ID,
        ) as
          | GeoJSONSource
          | undefined;

      if (
        currentSource ===
        undefined
      ) {
        frameRef.current =
          null;

        return;
      }

      const rawProgress =
        Math.min(
          1,
          (
            now -
            startedAt
          ) /
            duration,
        );

      const easedProgress =
        1 -
        Math.pow(
          1 -
            rawProgress,
          3,
        );

      currentSource.setData(
        buildAnimatedLineData(
          fullData,
          easedProgress,
        ),
      );

      revealMarkersForProgress(
        records,
        easedProgress,
        points.length,
      );

      if (
        rawProgress <
        1
      ) {
        frameRef.current =
          window.requestAnimationFrame(
            runFrame,
          );

        return;
      }

      currentSource.setData(
        fullData,
      );

      revealAllMarkers(
        records,
      );

      frameRef.current =
        null;

      onComplete();
    };

  frameRef.current =
    window.requestAnimationFrame(
      runFrame,
    );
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

  const {
    resolvedTheme,
  } =
    useTheme();

  const containerRef =
    useRef<
      HTMLDivElement | null
    >(
      null,
    );

  const mapRef =
    useRef<
      maplibregl.Map | null
    >(
      null,
    );

  const popupRef =
    useRef<
      maplibregl.Popup | null
    >(
      null,
    );

  const pointsRef =
    useRef<
      RoutePoint[]
    >(
      points,
    );

  const markerRecordsRef =
    useRef<
      MarkerRecord[]
    >(
      [],
    );

  const animationFrameRef =
    useRef<
      number | null
    >(
      null,
    );

  const isDarkRef =
    useRef(
      false,
    );

  const currentStyleRef =
    useRef(
      LIGHT_MAP_STYLE,
    );

  const routeGeometryKeyRef =
    useRef(
      getRouteGeometryKey(
        points,
      ),
    );

  const hasAnimatedRouteRef =
    useRef(
      false,
    );

  useEffect(
    () => {
      pointsRef.current =
        points;

      const map =
        mapRef.current;

      if (
        map ===
        null
      ) {
        return;
      }

      const nextGeometryKey =
        getRouteGeometryKey(
          points,
        );

      const geometryChanged =
        nextGeometryKey !==
        routeGeometryKeyRef
          .current;

      routeGeometryKeyRef.current =
        nextGeometryKey;

      if (
        !geometryChanged
      ) {
        return;
      }

      popupRef.current?.remove();

      popupRef.current =
        null;

      cancelRouteAnimation(
        animationFrameRef,
      );

      hasAnimatedRouteRef.current =
        false;

      const reducedMotion =
        prefersReducedMotion();

      rebuildMarkers({
        map,
        points,
        records:
          markerRecordsRef
            .current,
        isDark:
          isDarkRef.current,
        reducedMotion,
        onActivate:
          (
            markerIndex,
          ) => {
            showPointPopup({
              map,
              index:
                markerIndex,
              points:
                pointsRef.current,
              isDark:
                isDarkRef.current,
              popupRef,
            });
          },
      });

      if (
        !map.isStyleLoaded()
      ) {
        return;
      }

      const source =
        map.getSource(
          LINE_SOURCE_ID,
        ) as
          | GeoJSONSource
          | undefined;

      if (
        source !==
        undefined
      ) {
        const fullData =
          buildLineData(
            points,
          );

        source.setData(
          reducedMotion
            ? fullData
            : buildAnimatedLineData(
                fullData,
                0,
              ),
        );
      }

      fitRoute(
        map,
        points,
      );

      animateRoute({
        map,
        points,
        records:
          markerRecordsRef
            .current,
        frameRef:
          animationFrameRef,
        reducedMotion,
        onComplete:
          () => {
            hasAnimatedRouteRef.current =
              true;
          },
      });
    },
    [
      points,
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
            0,
            20,
          ],
          zoom:
            1.5,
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

      const reducedMotion =
        prefersReducedMotion();

      const markerRecords =
        markerRecordsRef.current;

      const rebuildCurrentMarkers =
        () => {
          rebuildMarkers({
            map,
            points:
              pointsRef.current,
            records:
              markerRecordsRef
                .current,
            isDark:
              isDarkRef.current,
            reducedMotion,
            onActivate:
              (
                markerIndex,
              ) => {
                showPointPopup({
                  map,
                  index:
                    markerIndex,
                  points:
                    pointsRef.current,
                  isDark:
                    isDarkRef.current,
                  popupRef,
                });
              },
          });
        };

      rebuildCurrentMarkers();

      const handleStyleLoad =
        () => {
          const currentPoints =
            pointsRef.current;

          const shouldAnimate =
            !hasAnimatedRouteRef
              .current &&
            !prefersReducedMotion();

          installRouteLayers(
            map,
            currentPoints,
            isDarkRef.current,
            shouldAnimate,
          );

          applyMarkerTheme(
            markerRecordsRef
              .current,
            isDarkRef.current,
            currentPoints
              .length,
          );

          reflowMarkerOffsets(
            map,
            markerRecordsRef
              .current,
          );

          fitRoute(
            map,
            currentPoints,
          );

          if (
            shouldAnimate
          ) {
            animateRoute({
              map,
              points:
                currentPoints,
              records:
                markerRecordsRef
                  .current,
              frameRef:
                animationFrameRef,
              reducedMotion:
                false,
              onComplete:
                () => {
                  hasAnimatedRouteRef.current =
                    true;
                },
            });

            return;
          }

          updateRouteLineData(
            map,
            currentPoints,
          );

          revealAllMarkers(
            markerRecordsRef
              .current,
          );

          hasAnimatedRouteRef.current =
            true;
        };

      const handleMoveEnd =
        () => {
          reflowMarkerOffsets(
            map,
            markerRecordsRef
              .current,
          );
        };

      const handleResize =
        () => {
          map.resize();

          fitRoute(
            map,
            pointsRef.current,
          );

          reflowMarkerOffsets(
            map,
            markerRecordsRef
              .current,
          );
        };

      map.on(
        "style.load",
        handleStyleLoad,
      );

      map.on(
        "moveend",
        handleMoveEnd,
      );

      map.on(
        "zoomend",
        handleMoveEnd,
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

        cancelRouteAnimation(
          animationFrameRef,
        );

        popupRef.current?.remove();

        popupRef.current =
          null;

        clearMarkers(
          markerRecords,
        );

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
      const isDark =
        resolvedTheme ===
        "dark";

      isDarkRef.current =
        isDark;

      applyMarkerTheme(
        markerRecordsRef
          .current,
        isDark,
        pointsRef.current
          .length,
      );

      const map =
        mapRef.current;

      if (
        map ===
        null
      ) {
        return;
      }

      const nextStyle =
        isDark
          ? DARK_MAP_STYLE
          : LIGHT_MAP_STYLE;

      if (
        currentStyleRef
          .current ===
        nextStyle
      ) {
        return;
      }

      popupRef.current?.remove();

      popupRef.current =
        null;

      cancelRouteAnimation(
        animationFrameRef,
      );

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

  if (
    !canUsePortal
  ) {
    return null;
  }

  return createPortal(
    <div
      ref={
        containerRef
      }
      aria-label="Mapa da trajetória do jogador"
      className="fixed inset-0 z-10 h-dvh w-screen bg-muted"
    />,
    document.body,
  );
}
