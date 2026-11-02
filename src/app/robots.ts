import type {
  MetadataRoute,
} from "next";

import {
  APP_URL,
} from "@/config/app";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent:
        "*",
      allow:
        "/",
      disallow: [
        "/api/",
        "/auth/",
        "/explore",
        "/login",
        "/onboarding",
        "/play",
        "/profile",
        "/ranking",
        "/register",
      ],
    },
    sitemap:
      `${APP_URL}/sitemap.xml`,
  };
}
