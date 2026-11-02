"use client";

import dynamic from "next/dynamic";

import type { RoutePoint } from "./RouteMap";

const RouteMap = dynamic(
  () =>
    import("./RouteMap").then(
      (module) =>
        module.RouteMap,
    ),
  {
    ssr: false,
    loading: () => (
      <div
        aria-hidden="true"
        className="fixed inset-0 z-10 h-dvh w-screen bg-muted"
      />
    ),
  },
);

type RouteMapClientProps = {
  points: RoutePoint[];
};

export function RouteMapClient({
  points,
}: RouteMapClientProps) {
  return (
    <RouteMap
      points={points}
    />
  );
}
