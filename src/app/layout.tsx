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
      APP_NAME,
    template:
      `%s | ${APP_NAME}`,
  },
  description:
    APP_DESCRIPTION,
  applicationName:
    APP_NAME,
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