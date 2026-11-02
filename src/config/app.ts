export const APP_NAME =
  "Janela.io";

export const APP_DESCRIPTION =
  "Descubra o jogador de futebol pela rota da carreira.";

const configuredSiteUrl =
  process.env
    .NEXT_PUBLIC_SITE_URL
    ?.trim();

export const APP_URL =
  (
    configuredSiteUrl ===
      undefined ||
    configuredSiteUrl ===
      ""
      ? "http://localhost:3000"
      : configuredSiteUrl
  ).replace(
    /\/+$/,
    "",
  );
