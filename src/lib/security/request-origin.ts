import "server-only";

import type {
  NextRequest,
} from "next/server";

function parseOrigin(
  value:
    string | null | undefined,
): string | null {
  if (
    value ===
      null ||
    value ===
      undefined ||
    value.trim() ===
      ""
  ) {
    return null;
  }

  try {
    return new URL(
      value,
    ).origin;
  } catch {
    return null;
  }
}

function getConfiguredSiteOrigin():
  string | null {
  return parseOrigin(
    process.env
      .NEXT_PUBLIC_SITE_URL,
  );
}

export function isTrustedSameOriginRequest(
  request:
    NextRequest,
): boolean {
  const origin =
    parseOrigin(
      request.headers.get(
        "origin",
      ),
    );

  if (
    origin ===
    null
  ) {
    return false;
  }

  const configuredOrigin =
    getConfiguredSiteOrigin();

  if (
    process.env.NODE_ENV ===
    "production"
  ) {
    return (
      configuredOrigin !==
        null &&
      origin ===
        configuredOrigin
    );
  }

  const requestOrigin =
    parseOrigin(
      request.nextUrl.origin,
    );

  return (
    origin ===
      requestOrigin ||
    (
      configuredOrigin !==
        null &&
      origin ===
        configuredOrigin
    )
  );
}
