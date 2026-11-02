export type CareerInterval = {
  clubId: string;
  clubName: string;
  latitude: number;
  longitude: number;
  startDate: string;
  endDate: string | null;
};

export type CareerTimelineStop = {
  clubId: string;
  clubName: string;
  latitude: number;
  longitude: number;
  startDate: string;
  endDate: string | null;
};

type TimelineEvent = {
  date: string;
  starts: CareerInterval[];
  ends: CareerInterval[];
};

function getEndDateSortValue(
  interval: CareerInterval,
): string {
  return (
    interval.endDate ??
    "9999-12-31"
  );
}

function chooseActiveInterval(
  active: CareerInterval[],
): CareerInterval | null {
  if (active.length === 0) {
    return null;
  }

  const sorted =
    [...active].sort(
      (first, second) => {
        const startComparison =
          second.startDate.localeCompare(
            first.startDate,
          );

        if (
          startComparison !== 0
        ) {
          return startComparison;
        }

        return getEndDateSortValue(
          first,
        ).localeCompare(
          getEndDateSortValue(
            second,
          ),
        );
      },
    );

  return sorted[0] ?? null;
}

function createEvents(
  intervals: CareerInterval[],
): TimelineEvent[] {
  const events =
    new Map<
      string,
      TimelineEvent
    >();

  function getEvent(
    date: string,
  ): TimelineEvent {
    const existing =
      events.get(date);

    if (
      existing !== undefined
    ) {
      return existing;
    }

    const event: TimelineEvent = {
      date,
      starts: [],
      ends: [],
    };

    events.set(
      date,
      event,
    );

    return event;
  }

  for (
    const interval of intervals
  ) {
    getEvent(
      interval.startDate,
    ).starts.push(
      interval,
    );

    if (
      interval.endDate !==
      null
    ) {
      getEvent(
        interval.endDate,
      ).ends.push(
        interval,
      );
    }
  }

  return [
    ...events.values(),
  ].sort(
    (first, second) =>
      first.date.localeCompare(
        second.date,
      ),
  );
}

function closeCurrentStop(
  timeline:
    CareerTimelineStop[],
  date: string,
): void {
  const current =
    timeline.at(-1);

  if (
    current === undefined ||
    current.endDate !== null
  ) {
    return;
  }

  current.endDate = date;
}

function addTimelineStop(
  timeline:
    CareerTimelineStop[],
  interval: CareerInterval,
  date: string,
): void {
  const current =
    timeline.at(-1);

  if (
    current?.clubId ===
    interval.clubId
  ) {
    return;
  }

  closeCurrentStop(
    timeline,
    date,
  );

  timeline.push({
    clubId:
      interval.clubId,
    clubName:
      interval.clubName,
    latitude:
      interval.latitude,
    longitude:
      interval.longitude,
    startDate: date,
    endDate: null,
  });
}

export function buildCareerTimeline(
  intervals: CareerInterval[],
): CareerTimelineStop[] {
  const events =
    createEvents(
      intervals,
    );

  const active =
    new Set<CareerInterval>();

  const timeline:
    CareerTimelineStop[] = [];

  for (
    const event of events
  ) {
    for (
      const ending of event.ends
    ) {
      active.delete(
        ending,
      );
    }

    for (
      const starting of event.starts
    ) {
      active.add(
        starting,
      );
    }

    const selected =
      chooseActiveInterval(
        [...active],
      );

    if (
      selected === null
    ) {
      closeCurrentStop(
        timeline,
        event.date,
      );

      continue;
    }

    addTimelineStop(
      timeline,
      selected,
      event.date,
    );
  }

  const finalStop =
    timeline.at(-1);

  if (
    finalStop !== undefined &&
    finalStop.endDate === null
  ) {
    const matchingIntervals =
      intervals.filter(
        (interval) =>
          interval.clubId ===
          finalStop.clubId,
      );

    const hasOpenInterval =
      matchingIntervals.some(
        (interval) =>
          interval.endDate ===
          null,
      );

    if (
      !hasOpenInterval
    ) {
      const latestEndDate =
        matchingIntervals
          .map(
            (interval) =>
              interval.endDate,
          )
          .filter(
            (
              date,
            ): date is string =>
              date !== null,
          )
          .sort()
          .at(-1);

      if (
        latestEndDate !==
        undefined
      ) {
        finalStop.endDate =
          latestEndDate;
      }
    }
  }

  return timeline;
}