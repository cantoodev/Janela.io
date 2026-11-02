import type {
  Clue,
} from "@/lib/game/clues";

export type GuessPlayer = {
  id: string;
  name: string;
  aliases: string[];
};

export type DailyGameStatus =
  | "playing"
  | "won"
  | "lost";

export type DailyRoutePoint = {
  lat: number;
  lng: number;
  clubName?: string;
  startYear?: number;
  endYear?: number | null;
};

export type DailyClueCareerStop = {
  clubName: string;
  startYear?: number;
  endYear?: number | null;
};

export type DailyClueData = {
  career: DailyClueCareerStop[] | null;
  nationality: string | null;
  position: string | null;
  debutDecade: string | number | null;
};

export type DailyComparisonStatus =
  | "green"
  | "yellow"
  | "gray";

export type DailyGuessHistoryStop = {
  clubName: string;
  status: DailyComparisonStatus;
};

export type DailyGuessHistoryItem = {
  playerId: string;
  playerName: string;
  career: DailyGuessHistoryStop[];
};

export type DailyGameView = {
  dateKey: string;
  edition: number;
  guesses: string[];
  status: DailyGameStatus;
  score: number | null;
  streak: number;
  availableClues: Clue[];
  clues: DailyClueData;
  routePoints: DailyRoutePoint[];
  history: DailyGuessHistoryItem[];
  resultPlayerName: string | null;
};
