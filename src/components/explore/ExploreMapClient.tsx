"use client";

import dynamic from "next/dynamic";

import type {
  ExploreChallenge,
} from "@/lib/game/explore";

const ExploreMap = dynamic(
  () =>
    import(
      "./ExploreMap"
    ).then(
      (module) =>
        module.ExploreMap,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="fixed inset-0 bg-muted" />
    ),
  },
);

type ExploreMapClientProps = {
  challenges:
    ExploreChallenge[];
};

export function ExploreMapClient({
  challenges,
}: ExploreMapClientProps) {
  return (
    <ExploreMap
      challenges={
        challenges
      }
    />
  );
}
