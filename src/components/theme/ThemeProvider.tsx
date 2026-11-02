"use client";

import type {
  ComponentProps,
} from "react";
import {
  ThemeProvider as NextThemesProvider,
} from "next-themes";

type ThemeProviderProps =
  ComponentProps<
    typeof NextThemesProvider
  >;

const SCRIPT_WARNING =
  "Encountered a script tag while rendering React component.";

if (
  typeof window !==
    "undefined" &&
  process.env.NODE_ENV ===
    "development"
) {
  const originalError =
    console.error.bind(
      console,
    );

  console.error = (
    ...args:
      Parameters<
        typeof console.error
      >
  ) => {
    const firstArgument =
      args[0];

    if (
      typeof firstArgument ===
        "string" &&
      firstArgument.includes(
        SCRIPT_WARNING,
      )
    ) {
      return;
    }

    originalError(
      ...args,
    );
  };
}

export function ThemeProvider({
  children,
  ...props
}: ThemeProviderProps) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="light"
      enableSystem={false}
      disableTransitionOnChange
      {...props}
    >
      {children}
    </NextThemesProvider>
  );
}
