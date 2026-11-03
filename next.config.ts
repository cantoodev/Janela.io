import type {
  NextConfig,
} from "next";

const siteUrl =
  process.env
    .NEXT_PUBLIC_SITE_URL
    ?.trim()
    .replace(
      /\/+$/,
      "",
    ) ??
  "http://localhost:3000";

const supabaseUrl =
  process.env
    .NEXT_PUBLIC_SUPABASE_URL
    ?.trim()
    .replace(
      /\/+$/,
      "",
    );

const isProduction =
  process.env.NODE_ENV ===
  "production";

const isHttpsSite =
  siteUrl.startsWith(
    "https://",
  );

const isCspReportOnly =
  process.env
    .CSP_REPORT_ONLY !==
  "false";

function getSupabaseWebSocketUrl():
  string | null {
  if (
    supabaseUrl ===
      undefined ||
    supabaseUrl ===
      ""
  ) {
    return null;
  }

  if (
    supabaseUrl.startsWith(
      "https://",
    )
  ) {
    return supabaseUrl.replace(
      /^https:\/\//,
      "wss://",
    );
  }

  if (
    supabaseUrl.startsWith(
      "http://",
    )
  ) {
    return supabaseUrl.replace(
      /^http:\/\//,
      "ws://",
    );
  }

  return null;
}

function buildContentSecurityPolicy():
  string {
  const supabaseWebSocketUrl =
    getSupabaseWebSocketUrl();

  const imageSources = [
    "'self'",
    "blob:",
    "data:",
    "https://tiles.openfreemap.org",
  ];

  const connectSources = [
    "'self'",
    "https://tiles.openfreemap.org",
  ];

  if (
    supabaseUrl !==
      undefined &&
    supabaseUrl !==
      ""
  ) {
    imageSources.push(
      supabaseUrl,
    );

    connectSources.push(
      supabaseUrl,
    );
  }

  if (
    supabaseWebSocketUrl !==
    null
  ) {
    connectSources.push(
      supabaseWebSocketUrl,
    );
  }

  const directives = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    `img-src ${imageSources.join(" ")}`,
    "font-src 'self' data:",
    `connect-src ${connectSources.join(" ")}`,
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "manifest-src 'self'",
    "media-src 'none'",
  ];

  if (
    !isCspReportOnly &&
    isProduction &&
    isHttpsSite
  ) {
    directives.push(
      "upgrade-insecure-requests",
    );
  }

  return directives.join(
    "; ",
  );
}

const securityHeaders = [
  {
    key:
      isCspReportOnly
        ? "Content-Security-Policy-Report-Only"
        : "Content-Security-Policy",
    value:
      buildContentSecurityPolicy(),
  },
  {
    key:
      "Referrer-Policy",
    value:
      "strict-origin-when-cross-origin",
  },
  {
    key:
      "X-Content-Type-Options",
    value:
      "nosniff",
  },
  {
    key:
      "X-Frame-Options",
    value:
      "DENY",
  },
  {
    key:
      "X-Permitted-Cross-Domain-Policies",
    value:
      "none",
  },
  {
    key:
      "Permissions-Policy",
    value:
      [
        "camera=()",
        "microphone=()",
        "geolocation=()",
        "payment=()",
        "usb=()",
      ].join(
        ", ",
      ),
  },
];

if (
  isProduction &&
  isHttpsSite
) {
  securityHeaders.push({
    key:
      "Strict-Transport-Security",
    value:
      "max-age=31536000",
  });
}

const nextConfig:
  NextConfig = {
    poweredByHeader:
      false,
    cacheComponents:
      true,
    partialPrefetching:
      true,
    allowedDevOrigins: [
      "192.168.1.8",
    ],
    experimental: {
      serverActions: {
        bodySizeLimit:
          "3mb",
      },
    },
    turbopack: {
      rules: {
        "*.css": {
          loaders: [
            "@tailwindcss/turbopack",
          ],
          as:
            "*.css",
        },
      },
    },
    async headers() {
      return [
        {
          source:
            "/sw.js",
          headers: [
            {
              key:
                "Cache-Control",
              value:
                "no-cache, no-store, must-revalidate",
            },
            {
              key:
                "Service-Worker-Allowed",
              value:
                "/",
            },
          ],
        },
        {
          source:
            "/:path*",
          headers:
            securityHeaders,
        },
      ];
    },
  };

export default nextConfig;
