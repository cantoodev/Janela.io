"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  NotificationSettings,
} from "@/components/notifications/NotificationSettings";

type NotificationBellProps = {
  compact?: boolean;
};

type IconProps = {
  className?: string;
};

function BellIcon({
  className,
}: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={
        className
      }
    >
      <path
        d="M6.8 10.2a5.2 5.2 0 0 1 10.4 0v2.2c0 1.5.5 3 1.5 4.2l.5.6H4.8l.5-.6a6.6 6.6 0 0 0 1.5-4.2v-2.2Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      <path
        d="M9.8 19.2a2.4 2.4 0 0 0 4.4 0"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function NotificationBell({
  compact = false,
}: NotificationBellProps) {
  const [
    open,
    setOpen,
  ] =
    useState(
      false,
    );

  const containerRef =
    useRef<HTMLDivElement | null>(
      null,
    );

  useEffect(
    () => {
      if (
        !open
      ) {
        return;
      }

      function handlePointerDown(
        event: PointerEvent,
      ): void {
        const target =
          event.target;

        if (
          !(target instanceof Node)
        ) {
          return;
        }

        if (
          containerRef.current
            ?.contains(
              target,
            )
        ) {
          return;
        }

        setOpen(
          false,
        );
      }

      function handleKeyDown(
        event: KeyboardEvent,
      ): void {
        if (
          event.key ===
          "Escape"
        ) {
          setOpen(
            false,
          );
        }
      }

      document.addEventListener(
        "pointerdown",
        handlePointerDown,
      );

      document.addEventListener(
        "keydown",
        handleKeyDown,
      );

      return () => {
        document.removeEventListener(
          "pointerdown",
          handlePointerDown,
        );

        document.removeEventListener(
          "keydown",
          handleKeyDown,
        );
      };
    },
    [
      open,
    ],
  );

  return (
    <div
      ref={
        containerRef
      }
      className="relative shrink-0"
    >
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={
          open
        }
        aria-label="Notificações"
        title="Notificações"
        onClick={() => {
          setOpen(
            (value) =>
              !value,
          );
        }}
        className={
          compact
            ? "relative grid size-8 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            : "relative grid size-9 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        }
      >
        <BellIcon className="size-4" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Configurações de notificações"
          className="fixed inset-x-3 top-[4.5rem] z-[70] max-h-[calc(100dvh-5.25rem)] overflow-y-auto rounded-2xl bg-background/98 shadow-2xl backdrop-blur-xl md:absolute md:inset-x-auto md:right-0 md:top-[calc(100%+0.6rem)] md:max-h-[calc(100dvh-6rem)] md:w-[22rem]"
        >
          <NotificationSettings />
        </div>
      )}
    </div>
  );
}
