import {
  describe,
  expect,
  it,
} from "vitest";

import {
  buildCareerTimeline,
  type CareerInterval,
} from "./career-timeline";

function createInterval({
  clubId,
  clubName,
  startDate,
  endDate,
}: {
  clubId: string;
  clubName: string;
  startDate: string;
  endDate: string | null;
}): CareerInterval {
  return {
    clubId,
    clubName,
    latitude: 0,
    longitude: 0,
    startDate,
    endDate,
  };
}

describe(
  "buildCareerTimeline",
  () => {
    it(
      "keeps normal transfers in chronological order",
      () => {
        const timeline =
          buildCareerTimeline([
            createInterval({
              clubId: "club-a",
              clubName: "Club A",
              startDate:
                "2000-01-01",
              endDate:
                "2005-01-01",
            }),
            createInterval({
              clubId: "club-b",
              clubName: "Club B",
              startDate:
                "2005-01-01",
              endDate:
                "2010-01-01",
            }),
          ]);

        expect(
          timeline.map(
            (stop) =>
              stop.clubId,
          ),
        ).toEqual([
          "club-a",
          "club-b",
        ]);
      },
    );

    it(
      "returns to the parent club after a loan",
      () => {
        const timeline =
          buildCareerTimeline([
            createInterval({
              clubId: "parent",
              clubName:
                "Parent Club",
              startDate:
                "2007-01-01",
              endDate:
                "2012-01-01",
            }),
            createInterval({
              clubId: "loan",
              clubName:
                "Loan Club",
              startDate:
                "2009-01-01",
              endDate:
                "2009-07-01",
            }),
          ]);

        expect(
          timeline.map(
            (stop) =>
              stop.clubId,
          ),
        ).toEqual([
          "parent",
          "loan",
          "parent",
        ]);
      },
    );

    it(
      "reconstructs two separate loans to the same club",
      () => {
        const timeline =
          buildCareerTimeline([
            createInterval({
              clubId:
                "la-galaxy",
              clubName:
                "LA Galaxy",
              startDate:
                "2007-07-11",
              endDate:
                "2012-11-01",
            }),
            createInterval({
              clubId: "milan",
              clubName: "Milan",
              startDate:
                "2009-01-07",
              endDate:
                "2009-07-01",
            }),
            createInterval({
              clubId: "milan",
              clubName: "Milan",
              startDate:
                "2010-01-01",
              endDate:
                "2010-03-01",
            }),
          ]);

        expect(
          timeline.map(
            (stop) =>
              stop.clubId,
          ),
        ).toEqual([
          "la-galaxy",
          "milan",
          "la-galaxy",
          "milan",
          "la-galaxy",
        ]);
      },
    );

    it(
      "returns to the original club after a short loan",
      () => {
        const timeline =
          buildCareerTimeline([
            createInterval({
              clubId:
                "red-bulls",
              clubName:
                "Red Bulls",
              startDate:
                "2010-01-01",
              endDate:
                "2014-01-01",
            }),
            createInterval({
              clubId:
                "arsenal",
              clubName:
                "Arsenal",
              startDate:
                "2012-01-06",
              endDate:
                "2012-02-15",
            }),
          ]);

        expect(
          timeline.map(
            (stop) =>
              stop.clubId,
          ),
        ).toEqual([
          "red-bulls",
          "arsenal",
          "red-bulls",
        ]);
      },
    );

    it(
      "prefers a shorter interval when two clubs start on the same date",
      () => {
        const timeline =
          buildCareerTimeline([
            createInterval({
              clubId:
                "parent",
              clubName:
                "Parent",
              startDate:
                "2003-01-01",
              endDate:
                "2008-01-01",
            }),
            createInterval({
              clubId:
                "loan",
              clubName:
                "Loan",
              startDate:
                "2003-01-01",
              endDate:
                "2004-01-01",
            }),
          ]);

        expect(
          timeline[0]
            ?.clubId,
        ).toBe(
          "loan",
        );
      },
    );

    it(
      "keeps an active final club open",
      () => {
        const timeline =
          buildCareerTimeline([
            createInterval({
              clubId:
                "club-a",
              clubName:
                "Club A",
              startDate:
                "2020-01-01",
              endDate:
                null,
            }),
          ]);

        expect(
          timeline,
        ).toEqual([
          {
            clubId:
              "club-a",
            clubName:
              "Club A",
            latitude: 0,
            longitude: 0,
            startDate:
              "2020-01-01",
            endDate:
              null,
          },
        ]);
      },
    );
  },
);