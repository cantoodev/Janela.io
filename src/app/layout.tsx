import type {
  Metadata,
} from "next";
import type {
  ReactNode,
} from "react";
import {
  Geist,
  Geist_Mono,
} from "next/font/google";

import { ThemeProvider } from "@/components/theme/ThemeProvider";
import {
  ServiceWorkerRegistration,
} from "@/components/notifications/ServiceWorkerRegistration";
import {
  APP_DESCRIPTION,
  APP_NAME,
  APP_URL,
} from "@/config/app";

import "./globals.css";

const geistSans =
  Geist({
    subsets: [
      "latin",
    ],
    variable:
      "--font-geist-sans",
  });

const geistMono =
  Geist_Mono({
    subsets: [
      "latin",
    ],
    variable:
      "--font-geist-mono",
  });

export const metadata: Metadata = {
  metadataBase:
    new URL(
      APP_URL,
    ),
  title: {
    default:
      `${APP_NAME} - Descubra o jogador pela carreira`,
    template:
      `%s | ${APP_NAME}`,
  },
  description:
    APP_DESCRIPTION,
  applicationName:
    APP_NAME,
  manifest:
    "/manifest.webmanifest",
  appleWebApp: {
    capable:
      true,
    title:
      APP_NAME,
    statusBarStyle:
      "black-translucent",
  },
  icons: {
    icon: [
      {
        url:
          "/icons/icon-192.png",
        sizes:
          "192x192",
        type:
          "image/png",
      },
      {
        url:
          "/icons/icon-512.png",
        sizes:
          "512x512",
        type:
          "image/png",
      },
    ],
    apple: [
      {
        url:
          "/icons/apple-touch-icon.png",
        sizes:
          "180x180",
        type:
          "image/png",
      },
    ],
  },
  openGraph: {
    type:
      "website",
    locale:
      "pt_BR",
    url:
      APP_URL,
    siteName:
      APP_NAME,
    title:
      APP_NAME,
    description:
      APP_DESCRIPTION,
  },
  twitter: {
    card:
      "summary_large_image",
    title:
      APP_NAME,
    description:
      APP_DESCRIPTION,
  },
};

type RootLayoutProps = {
  children:
    ReactNode;
};

export default function RootLayout({
  children,
}: RootLayoutProps) {
  return (
    <html
      lang="pt-BR"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body
        className={`${geistSans.className} flex min-h-full flex-col`}
      >
        <ThemeProvider>
          <ServiceWorkerRegistration />

          <a
            href="#main-content"
            className="fixed left-4 top-4 z-100 -translate-y-24 rounded-md bg-background px-4 py-2 font-medium text-foreground shadow-md transition-transform focus:translate-y-0 focus:outline-none focus:ring-2 focus:ring-ring"
          >
            Pular para o conteúdo
          </a>

          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}