export type GameMode =
  | "daily"
  | "quick"
  | "survival";

export const GAME_MODE_ROUTES:
  Record<GameMode, string> = {
    daily: "/play",
    quick: "/play/quick",
    survival:
      "/play/survival",
  };

export const GAME_MODE_LABELS:
  Record<GameMode, string> = {
    daily: "Diário",
    quick: "Rápido",
    survival:
      "Sobrevivência",
  };