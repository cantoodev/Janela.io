import "server-only";

const EXACT_PUSH_HOSTS =
  new Set([
    "fcm.googleapis.com",
    "android.googleapis.com",
    "updates.push.services.mozilla.com",
    "push.services.mozilla.com",
  ]);

function isHostOrSubdomain(
  hostname: string,
  domain: string,
): boolean {
  return (
    hostname ===
      domain ||
    hostname.endsWith(
      `.${domain}`,
    )
  );
}

export function isAllowedPushEndpoint(
  value: string,
): boolean {
  let endpoint:
    URL;

  try {
    endpoint =
      new URL(
        value,
      );
  } catch {
    return false;
  }

  if (
    endpoint.protocol !==
      "https:" ||
    endpoint.username !==
      "" ||
    endpoint.password !==
      "" ||
    (
      endpoint.port !==
        "" &&
      endpoint.port !==
        "443"
    )
  ) {
    return false;
  }

  const hostname =
    endpoint.hostname
      .toLowerCase();

  return (
    EXACT_PUSH_HOSTS.has(
      hostname,
    ) ||
    isHostOrSubdomain(
      hostname,
      "push.apple.com",
    ) ||
    isHostOrSubdomain(
      hostname,
      "notify.windows.com",
    )
  );
}
