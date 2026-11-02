"use client";

import { useTheme } from "next-themes";

import { Button } from "@/components/ui/button";

export function ThemeToggle() {
  const {
    resolvedTheme,
    setTheme,
  } = useTheme();

  function toggleTheme(): void {
    setTheme(
      resolvedTheme === "dark"
        ? "light"
        : "dark",
    );
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label="Alternar tema"
      title="Alternar tema"
      onClick={toggleTheme}
    >
      <span
        aria-hidden="true"
        className="dark:hidden"
      >
        ☾
      </span>

      <span
        aria-hidden="true"
        className="hidden dark:inline"
      >
        ☀
      </span>
    </Button>
  );
}