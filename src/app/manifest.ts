import type {
  MetadataRoute,
} from "next";

import {
  APP_DESCRIPTION,
  APP_NAME,
} from "@/config/app";

export default function manifest():
  MetadataRoute.Manifest {
  return {
    id:
      "/",
    name:
      APP_NAME,
    short_name:
      "Janela.io",
    description:
      APP_DESCRIPTION,
    start_url:
      "/",
    scope:
      "/",
    display:
      "standalone",
    orientation:
      "any",
    background_color:
      "#09090b",
    theme_color:
      "#09090b",
    lang:
      "pt-BR",
    categories: [
      "games",
      "sports",
    ],
    icons: [
      {
        src:
          "/icons/icon-192.png",
        sizes:
          "192x192",
        type:
          "image/png",
        purpose:
          "any",
      },
      {
        src:
          "/icons/icon-512.png",
        sizes:
          "512x512",
        type:
          "image/png",
        purpose:
          "any",
      },
      {
        src:
          "/icons/icon-maskable-512.png",
        sizes:
          "512x512",
        type:
          "image/png",
        purpose:
          "maskable",
      },
    ],
  };
}
