"use client";

import Image from "next/image";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import {
  createPortal,
} from "react-dom";

import {
  ChatModerationPanel,
} from "@/components/chat/ChatModerationPanel";
import {
  getChatBrowserClient,
} from "@/lib/chat/browser-client";
import {
  getChatAccess,
  getChatMessages,
  sendChatMessage,
  type ChatAccess,
  type ChatMessage,
} from "@/lib/chat/client";
import {
  getChatClubCrestPath,
} from "@/lib/chat/club-crests";
import {
  addChatBlockedWord,
  createChatAnnouncement,
  getChatAnnouncements,
  getChatModerationSnapshot,
  getChatPins,
  getMyChatModerationState,
  pinChatMessage,
  removeChatAnnouncement,
  removeChatBlockedWord,
  removeChatMessage,
  revokeChatSanction,
  sanctionChatUser,
  unpinChatMessage,
  type ChatAnnouncement,
  type ChatModerationSnapshot,
  type ChatModerationState,
  type ChatPin,
} from "@/lib/chat/moderation-client";

type GameChatProps = {
  visible: boolean;
};

type ModerationAction =
  | "remove"
  | "kick"
  | "ban";

type ModerationTarget = {
  action:
    ModerationAction;
  message:
    ChatMessage;
};

function subscribeToBrowserState():
  () => void {
  return () =>
    undefined;
}

function getBrowserSnapshot():
  boolean {
  return true;
}

function getServerSnapshot():
  boolean {
  return false;
}

function ChatIcon({
  className,
}: {
  className?: string;
}) {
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
        d="M6.8 17.4 4 20v-5.4A8.2 8.2 0 0 1 3 10.7C3 6.5 7 3 12 3s9 3.5 9 7.7-4 7.7-9 7.7c-1.9 0-3.7-.5-5.2-1.3Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ShieldIcon({
  className,
}: {
  className?: string;
}) {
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
        d="M12 3 19 6v5.2c0 4.4-2.8 7.8-7 9.8-4.2-2-7-5.4-7-9.8V6l7-3Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />

      <path
        d="m9.3 12 1.7 1.7 3.8-4"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PinIcon({
  className,
}: {
  className?: string;
}) {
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
        d="m9 4 6 1-1 4 3 3-5 2-2 6-1-6-4-3 4-2V4Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SendIcon({
  className,
}: {
  className?: string;
}) {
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
        d="m4 4 16 8-16 8 3-8-3-8Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />

      <path
        d="M7 12h13"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

function formatMessageTime(
  value: string,
): string {
  const date =
    new Date(
      value,
    );

  if (
    Number.isNaN(
      date.getTime(),
    )
  ) {
    return "";
  }

  return new Intl.DateTimeFormat(
    "pt-BR",
    {
      hour:
        "2-digit",
      minute:
        "2-digit",
      hour12:
        false,
      timeZone:
        "America/Sao_Paulo",
    },
  ).format(
    date,
  );
}

function formatSanctionExpiry(
  value:
    string | null,
): string {
  if (
    value ===
    null
  ) {
    return "permanentemente";
  }

  const date =
    new Date(
      value,
    );

  if (
    Number.isNaN(
      date.getTime(),
    )
  ) {
    return "temporariamente";
  }

  return `até ${new Intl.DateTimeFormat(
    "pt-BR",
    {
      day:
        "2-digit",
      month:
        "2-digit",
      hour:
        "2-digit",
      minute:
        "2-digit",
      timeZone:
        "America/Sao_Paulo",
    },
  ).format(date)}`;
}

function getAvatarUrl(
  avatarPath:
    string | null,
): string | null {
  if (
    avatarPath ===
    null
  ) {
    return null;
  }

  const supabase =
    getChatBrowserClient();

  const {
    data,
  } =
    supabase.storage
      .from(
        "avatars",
      )
      .getPublicUrl(
        avatarPath,
      );

  return data.publicUrl;
}

function MessageAvatar({
  message,
}: {
  message:
    Pick<
      ChatMessage,
      | "display_name"
      | "avatar_path"
      | "favorite_club_id"
    >;
}) {
  const avatarUrl =
    getAvatarUrl(
      message.avatar_path,
    );

  const crestPath =
    getChatClubCrestPath(
      message.favorite_club_id,
    );

  const initial =
    message.display_name
      .trim()
      .charAt(0)
      .toUpperCase() ||
    "?";

  return (
    <div className="relative size-10 shrink-0">
      {avatarUrl !==
      null ? (
        <span
          role="img"
          aria-label={`Foto de ${message.display_name}`}
          className="block size-10 rounded-full border bg-muted bg-cover bg-center bg-no-repeat shadow-sm"
          style={{
            backgroundImage:
              `url("${avatarUrl}")`,
          }}
        />
      ) : (
        <span
          aria-hidden="true"
          className="grid size-10 place-items-center rounded-full border bg-foreground text-xs font-semibold text-background"
        >
          {
            initial
          }
        </span>
      )}

      {crestPath !==
        null && (
        <span className="absolute -bottom-1 -right-1 grid size-5 place-items-center rounded-full border bg-background shadow-sm">
          <Image
            src={
              crestPath
            }
            alt=""
            aria-hidden="true"
            width={
              16
            }
            height={
              16
            }
            className="max-h-4 max-w-4 object-contain"
          />
        </span>
      )}
    </div>
  );
}

function AnnouncementCard({
  announcement,
}: {
  announcement:
    ChatAnnouncement;
}) {
  const toneClass =
    announcement.level ===
    "urgent"
      ? "border-red-500/25 bg-red-500/10"
      : announcement.level ===
          "warning"
        ? "border-amber-500/25 bg-amber-500/10"
        : "border-emerald-500/20 bg-emerald-500/10";

  return (
    <article
      className={`rounded-2xl border p-3 ${toneClass}`}
    >
      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        Aviso da moderação
      </p>

      <p className="mt-1 text-xs font-bold">
        {
          announcement.title
        }
      </p>

      <p className="mt-1 text-xs leading-5 text-muted-foreground">
        {
          announcement.body
        }
      </p>
    </article>
  );
}

function PinnedMessageCard({
  pin,
}: {
  pin:
    ChatPin;
}) {
  return (
    <article className="rounded-2xl border bg-background p-3 shadow-sm">
      <div className="flex items-start gap-3">
        <MessageAvatar
          message={{
            display_name:
              pin.display_name,
            avatar_path:
              pin.avatar_path,
            favorite_club_id:
              pin.favorite_club_id,
          }}
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <PinIcon className="size-3 text-emerald-600 dark:text-emerald-400" />

            <p className="truncate text-[11px] font-bold">
              {
                pin.display_name
              }
            </p>
          </div>

          <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground">
            {
              pin.body
            }
          </p>
        </div>
      </div>
    </article>
  );
}

function MessageActions({
  message,
  pinned,
  role,
  disabled,
  onPinToggle,
  onModerate,
}: {
  message:
    ChatMessage;
  pinned: boolean;
  role:
    "moderator" | "admin";
  disabled: boolean;
  onPinToggle:
    () => Promise<void>;
  onModerate:
    (
      action:
        ModerationAction,
    ) => void;
}) {
  const [
    open,
    setOpen,
  ] =
    useState(
      false,
    );

  return (
    <div className="relative ml-auto shrink-0">
      <button
        type="button"
        aria-label={`Moderar mensagem de ${message.display_name}`}
        aria-expanded={
          open
        }
        disabled={
          disabled
        }
        onClick={() =>
          setOpen(
            (value) =>
              !value,
          )
        }
        className="grid size-7 place-items-center rounded-lg text-sm font-bold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-45"
      >
        ⋯
      </button>

      {open && (
        <div className="absolute right-0 top-8 z-20 w-44 rounded-xl border bg-background p-1.5 shadow-xl">
          <button
            type="button"
            disabled={
              disabled
            }
            onClick={() => {
              setOpen(
                false,
              );

              void onPinToggle();
            }}
            className="flex w-full rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition-colors hover:bg-muted disabled:opacity-45"
          >
            {pinned
              ? "Desafixar"
              : "Fixar mensagem"}
          </button>

          <button
            type="button"
            onClick={() => {
              setOpen(
                false,
              );
              onModerate(
                "remove",
              );
            }}
            className="flex w-full rounded-lg px-2.5 py-2 text-left text-xs font-semibold text-red-600 transition-colors hover:bg-red-500/10"
          >
            Remover mensagem
          </button>

          <button
            type="button"
            onClick={() => {
              setOpen(
                false,
              );
              onModerate(
                "kick",
              );
            }}
            className="flex w-full rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition-colors hover:bg-muted"
          >
            Kickar usuário
          </button>

          <button
            type="button"
            onClick={() => {
              setOpen(
                false,
              );
              onModerate(
                "ban",
              );
            }}
            className="flex w-full rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition-colors hover:bg-muted"
          >
            Banir usuário
            {role ===
            "admin"
              ? ""
              : "…"}
          </button>
        </div>
      )}
    </div>
  );
}

function ChatMessageItem({
  message,
  moderatorRole,
  pinned,
  moderationBusy,
  onPinToggle,
  onModerate,
}: {
  message:
    ChatMessage;
  moderatorRole:
    | "moderator"
    | "admin"
    | null;
  pinned: boolean;
  moderationBusy:
    boolean;
  onPinToggle:
    () => Promise<void>;
  onModerate:
    (
      action:
        ModerationAction,
    ) => void;
}) {
  const removed =
    message.body ===
    "Mensagem removida pela moderação.";

  return (
    <article className="flex items-start gap-3">
      <MessageAvatar
        message={
          message
        }
      />

      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-2">
          <p className="truncate text-xs font-bold text-foreground">
            {
              message.display_name
            }
          </p>

          <time
            dateTime={
              message.created_at
            }
            className="shrink-0 text-[10px] text-muted-foreground"
          >
            {
              formatMessageTime(
                message.created_at,
              )
            }
          </time>

          {pinned && (
            <PinIcon className="size-3 shrink-0 text-emerald-600 dark:text-emerald-400" />
          )}

          {moderatorRole !==
            null &&
            !removed && (
            <MessageActions
              message={
                message
              }
              pinned={
                pinned
              }
              role={
                moderatorRole
              }
              disabled={
                moderationBusy
              }
              onPinToggle={
                onPinToggle
              }
              onModerate={
                onModerate
              }
            />
          )}
        </div>

        <p
          className={`mt-1 whitespace-pre-wrap wrap-break-word rounded-2xl rounded-tl-md px-3 py-2.5 text-sm leading-5 ${
            removed
              ? "border border-dashed bg-muted/30 italic text-muted-foreground"
              : "bg-muted/70 text-foreground"
          }`}
        >
          {
            message.body
          }
        </p>
      </div>
    </article>
  );
}

function ModerationActionDialog({
  target,
  role,
  busy,
  onClose,
  onSubmit,
}: {
  target:
    ModerationTarget;
  role:
    "moderator" | "admin";
  busy: boolean;
  onClose:
    () => void;
  onSubmit:
    (
      input: {
        action:
          ModerationAction;
        message:
          ChatMessage;
        reason:
          string;
        durationMinutes:
          number | null;
      },
    ) => Promise<void>;
}) {
  const [
    reason,
    setReason,
  ] =
    useState(
      "",
    );

  const [
    duration,
    setDuration,
  ] =
    useState(
      "1440",
    );

  const title =
    target.action ===
    "remove"
      ? "Remover mensagem"
      : target.action ===
          "kick"
        ? "Kickar usuário"
        : "Banir usuário";

  async function handleSubmit(
    event:
      FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();

    const cleanReason =
      reason.trim();

    if (
      cleanReason.length <
      3
    ) {
      return;
    }

    let durationMinutes:
      number | null =
      null;

    if (
      target.action ===
      "ban"
    ) {
      if (
        duration ===
        "permanent"
      ) {
        durationMinutes =
          null;
      } else {
        const parsed =
          Number(
            duration,
          );

        if (
          !Number.isFinite(
            parsed,
          ) ||
          parsed <=
            0
        ) {
          return;
        }

        durationMinutes =
          parsed;
      }
    }

    await onSubmit({
      action:
        target.action,
      message:
        target.message,
      reason:
        cleanReason,
      durationMinutes,
    });
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={
        title
      }
      className="absolute inset-0 z-30 grid place-items-center bg-background/75 p-4 backdrop-blur-sm"
    >
      <form
        onSubmit={
          handleSubmit
        }
        className="w-full max-w-sm rounded-3xl border bg-background p-4 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold">
              {
                title
              }
            </p>

            <p className="mt-1 text-xs text-muted-foreground">
              {
                target.message
                  .display_name
              }
            </p>
          </div>

          <button
            type="button"
            disabled={
              busy
            }
            onClick={
              onClose
            }
            className="grid size-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted disabled:opacity-45"
          >
            ×
          </button>
        </div>

        {target.action ===
          "ban" && (
          <div className="mt-4">
            <label className="text-xs font-bold">
              Duração
            </label>

            <select
              value={
                duration
              }
              onChange={(
                event,
              ) =>
                setDuration(
                  event
                    .currentTarget
                    .value,
                )
              }
              className="mt-2 min-h-10 w-full rounded-xl border bg-background px-3 text-sm outline-none"
            >
              <option value="30">
                30 minutos
              </option>
              <option value="60">
                1 hora
              </option>
              <option value="1440">
                24 horas
              </option>
              <option value="10080">
                7 dias
              </option>
              <option value="43200">
                30 dias
              </option>

              {role ===
                "admin" && (
                <option value="permanent">
                  Permanente
                </option>
              )}
            </select>
          </div>
        )}

        <div className="mt-4">
          <label
            htmlFor="moderation-reason"
            className="text-xs font-bold"
          >
            Motivo
          </label>

          <textarea
            id="moderation-reason"
            value={
              reason
            }
            onChange={(
              event,
            ) =>
              setReason(
                event
                  .currentTarget
                  .value,
              )
            }
            maxLength={
              500
            }
            rows={
              3
            }
            placeholder="Explique o motivo da ação"
            className="mt-2 w-full resize-none rounded-xl border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>

        <button
          type="submit"
          disabled={
            busy ||
            reason
              .trim()
              .length <
              3
          }
          className={`mt-4 min-h-11 w-full rounded-xl text-sm font-bold text-white disabled:opacity-45 ${
            target.action ===
            "remove"
              ? "bg-red-600 hover:bg-red-700"
              : "bg-amber-600 hover:bg-amber-700"
          }`}
        >
          {busy
            ? "Aplicando…"
            : title}
        </button>
      </form>
    </div>
  );
}

export function GameChat({
  visible,
}: GameChatProps) {
  const [
    open,
    setOpen,
  ] =
    useState(
      false,
    );

  const [
    messages,
    setMessages,
  ] =
    useState<
      ChatMessage[]
    >(
      [],
    );

  const [
    access,
    setAccess,
  ] =
    useState<
      ChatAccess | null
    >(
      null,
    );

  const [
    moderationState,
    setModerationState,
  ] =
    useState<
      ChatModerationState | null
    >(
      null,
    );

  const [
    pins,
    setPins,
  ] =
    useState<
      ChatPin[]
    >(
      [],
    );

  const [
    announcements,
    setAnnouncements,
  ] =
    useState<
      ChatAnnouncement[]
    >(
      [],
    );

  const [
    moderationSnapshot,
    setModerationSnapshot,
  ] =
    useState<
      ChatModerationSnapshot | null
    >(
      null,
    );

  const [
    moderationView,
    setModerationView,
  ] =
    useState(
      false,
    );

  const [
    moderationTarget,
    setModerationTarget,
  ] =
    useState<
      ModerationTarget | null
    >(
      null,
    );

  const [
    moderationBusy,
    setModerationBusy,
  ] =
    useState(
      false,
    );

  const [
    moderationError,
    setModerationError,
  ] =
    useState<
      string | null
    >(
      null,
    );

  const [
    loading,
    setLoading,
  ] =
    useState(
      false,
    );

  const [
    sending,
    setSending,
  ] =
    useState(
      false,
    );

  const [
    input,
    setInput,
  ] =
    useState(
      "",
    );

  const [
    errorMessage,
    setErrorMessage,
  ] =
    useState<
      string | null
    >(
      null,
    );

  const [
    unreadCount,
    setUnreadCount,
  ] =
    useState(
      0,
    );

  const scrollRef =
    useRef<HTMLDivElement | null>(
      null,
    );

  const openRef =
    useRef(
      false,
    );

  const moderatorRole =
    moderationState?.role ===
      "moderator" ||
    moderationState?.role ===
      "admin"
      ? moderationState.role
      : null;

  const pinnedMessageIds =
    useMemo(
      () =>
        new Set(
          pins.map(
            (pin) =>
              pin.message_id,
          ),
        ),
      [
        pins,
      ],
    );

  const scrollToBottom =
    useCallback(
      () => {
        requestAnimationFrame(
          () => {
            const container =
              scrollRef.current;

            if (
              container ===
              null
            ) {
              return;
            }

            container.scrollTop =
              container.scrollHeight;
          },
        );
      },
      [],
    );

  const refreshSupportingData =
    useCallback(
      async (): Promise<void> => {
        const [
          nextPins,
          nextAnnouncements,
        ] =
          await Promise.all([
            getChatPins(),
            getChatAnnouncements(),
          ]);

        setPins(
          nextPins,
        );

        setAnnouncements(
          nextAnnouncements,
        );
      },
      [],
    );

  const refreshMessages =
    useCallback(
      async (
        shouldScroll:
          boolean,
      ): Promise<void> => {
        const next =
          await getChatMessages();

        setMessages(
          next,
        );

        if (
          shouldScroll
        ) {
          scrollToBottom();
        }
      },
      [
        scrollToBottom,
      ],
    );

  const refreshAccessAndModeration =
    useCallback(
      async (): Promise<ChatModerationState> => {
        const nextModerationState =
          await getMyChatModerationState();

        setModerationState(
          nextModerationState,
        );

        if (
          nextModerationState
            .suspended
        ) {
          setAccess(
            null,
          );

          return nextModerationState;
        }

        const nextAccess =
          await getChatAccess();

        setAccess(
          nextAccess,
        );

        return nextModerationState;
      },
      [],
    );

  const refreshChat =
    useCallback(
      async (
        shouldScroll:
          boolean,
      ): Promise<void> => {
        const nextModerationState =
          await refreshAccessAndModeration();

        if (
          nextModerationState
            .suspended
        ) {
          setMessages(
            [],
          );
          setPins(
            [],
          );
          setAnnouncements(
            [],
          );

          return;
        }

        await Promise.all([
          refreshMessages(
            shouldScroll,
          ),
          refreshSupportingData(),
        ]);
      },
      [
        refreshAccessAndModeration,
        refreshMessages,
        refreshSupportingData,
      ],
    );

  const refreshModerationPanel =
    useCallback(
      async (): Promise<void> => {
        setModerationError(
          null,
        );

        const [
          snapshot,
          nextAnnouncements,
        ] =
          await Promise.all([
            getChatModerationSnapshot(),
            getChatAnnouncements(),
          ]);

        setModerationSnapshot(
          snapshot,
        );

        setAnnouncements(
          nextAnnouncements,
        );
      },
      [],
    );

  const closeChat =
    useCallback(
      (): void => {
        openRef.current =
          false;

        setOpen(
          false,
        );

        setModerationView(
          false,
        );

        setModerationTarget(
          null,
        );
      },
      [],
    );

  const openChat =
    useCallback(
      async (): Promise<void> => {
        openRef.current =
          true;

        setOpen(
          true,
        );

        setUnreadCount(
          0,
        );

        setLoading(
          true,
        );

        setErrorMessage(
          null,
        );

        try {
          await refreshChat(
            true,
          );
        } catch {
          setErrorMessage(
            "Não foi possível atualizar o chat.",
          );
        } finally {
          setLoading(
            false,
          );
        }
      },
      [
        refreshChat,
      ],
    );

  useEffect(
    () => {
      if (
        !visible
      ) {
        return;
      }

      let cancelled =
        false;

      async function initialLoad():
        Promise<void> {
        try {
          const nextModerationState =
            await getMyChatModerationState();

          if (
            cancelled
          ) {
            return;
          }

          setModerationState(
            nextModerationState,
          );

          if (
            nextModerationState
              .suspended
          ) {
            return;
          }

          const [
            nextMessages,
            nextAccess,
            nextPins,
            nextAnnouncements,
          ] =
            await Promise.all([
              getChatMessages(),
              getChatAccess(),
              getChatPins(),
              getChatAnnouncements(),
            ]);

          if (
            cancelled
          ) {
            return;
          }

          setMessages(
            nextMessages,
          );
          setAccess(
            nextAccess,
          );
          setPins(
            nextPins,
          );
          setAnnouncements(
            nextAnnouncements,
          );
        } catch {
          if (
            !cancelled
          ) {
            setErrorMessage(
              "Não foi possível carregar o chat.",
            );
          }
        }
      }

      void initialLoad();

      const supabase =
        getChatBrowserClient();

      const messageChannel =
        supabase
          .channel(
            "global-chat",
          )
          .on(
            "postgres_changes",
            {
              event:
                "INSERT",
              schema:
                "public",
              table:
                "chat_messages",
            },
            () => {
              void refreshMessages(
                openRef.current,
              ).catch(
                () =>
                  undefined,
              );

              if (
                !openRef.current
              ) {
                setUnreadCount(
                  (value) =>
                    Math.min(
                      value + 1,
                      99,
                    ),
                );
              }
            },
          )
          .on(
            "postgres_changes",
            {
              event:
                "UPDATE",
              schema:
                "public",
              table:
                "chat_messages",
            },
            () => {
              void refreshMessages(
                openRef.current,
              ).catch(
                () =>
                  undefined,
              );
            },
          )
          .subscribe();

      const accessInterval =
        window.setInterval(
          () => {
            void refreshAccessAndModeration()
              .catch(
                () =>
                  undefined,
              );
          },
          30000,
        );

      return () => {
        cancelled =
          true;

        window.clearInterval(
          accessInterval,
        );

        void supabase
          .removeChannel(
            messageChannel,
          );
      };
    },
    [
      refreshAccessAndModeration,
      refreshMessages,
      visible,
    ],
  );

  const canSend =
    access?.canSend ??
    false;

  const suspended =
    moderationState
      ?.suspended ??
    false;

  const characterCount =
    input.length;

  const sendDisabled =
    sending ||
    !canSend ||
    suspended ||
    input.trim()
      .length ===
      0 ||
    characterCount >
      280;

  const unreadLabel =
    useMemo(
      () =>
        unreadCount >
        99
          ? "99+"
          : String(
              unreadCount,
            ),
      [
        unreadCount,
      ],
    );

  async function handleSubmit(
    event:
      FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();

    if (
      sendDisabled
    ) {
      return;
    }

    const body =
      input.trim();

    setSending(
      true,
    );

    setErrorMessage(
      null,
    );

    try {
      await sendChatMessage(
        body,
      );

      setInput(
        "",
      );

      await refreshMessages(
        true,
      );

      await refreshAccessAndModeration();
    } catch {
      setErrorMessage(
        "Não foi possível enviar. A mensagem pode conter conteúdo bloqueado ou você precisa aguardar alguns segundos.",
      );
    } finally {
      setSending(
        false,
      );
    }
  }

  async function handlePinToggle(
    messageId: string,
  ): Promise<void> {
    if (
      moderatorRole ===
      null
    ) {
      return;
    }

    setModerationBusy(
      true,
    );

    setModerationError(
      null,
    );

    try {
      if (
        pinnedMessageIds.has(
          messageId,
        )
      ) {
        await unpinChatMessage(
          messageId,
        );
      } else {
        await pinChatMessage(
          messageId,
        );
      }

      await refreshSupportingData();

      if (
        moderationView
      ) {
        await refreshModerationPanel();
      }
    } catch {
      setModerationError(
        "Não foi possível alterar a mensagem fixada.",
      );
    } finally {
      setModerationBusy(
        false,
      );
    }
  }

  async function handleModerationSubmit({
    action,
    message,
    reason,
    durationMinutes,
  }: {
    action:
      ModerationAction;
    message:
      ChatMessage;
    reason:
      string;
    durationMinutes:
      number | null;
  }): Promise<void> {
    if (
      moderatorRole ===
      null
    ) {
      return;
    }

    setModerationBusy(
      true,
    );

    setModerationError(
      null,
    );

    try {
      if (
        action ===
        "remove"
      ) {
        await removeChatMessage({
          messageId:
            message.id,
          reason,
        });
      } else if (
        action ===
        "kick"
      ) {
        await sanctionChatUser({
          userId:
            message.user_id,
          kind:
            "kick",
          reason,
          durationMinutes:
            null,
        });
      } else {
        await sanctionChatUser({
          userId:
            message.user_id,
          kind:
            "ban",
          reason,
          durationMinutes,
        });
      }

      setModerationTarget(
        null,
      );

      await Promise.all([
        refreshMessages(
          false,
        ),
        refreshSupportingData(),
      ]);

      if (
        moderationView
      ) {
        await refreshModerationPanel();
      }
    } catch {
      setModerationError(
        "A ação de moderação não pôde ser aplicada.",
      );
    } finally {
      setModerationBusy(
        false,
      );
    }
  }

  async function handleOpenModeration():
    Promise<void> {
    if (
      moderatorRole ===
      null
    ) {
      return;
    }

    setModerationView(
      true,
    );

    setModerationBusy(
      true,
    );

    setModerationError(
      null,
    );

    try {
      await refreshModerationPanel();
    } catch {
      setModerationError(
        "Não foi possível carregar o painel de moderação.",
      );
    } finally {
      setModerationBusy(
        false,
      );
    }
  }

  async function handleCreateAnnouncement(
    input: {
      title: string;
      body: string;
      level:
        | "info"
        | "warning"
        | "urgent";
      expiresAt:
        string | null;
    },
  ): Promise<void> {
    setModerationBusy(
      true,
    );

    setModerationError(
      null,
    );

    try {
      await createChatAnnouncement(
        input,
      );

      await Promise.all([
        refreshSupportingData(),
        refreshModerationPanel(),
      ]);
    } catch {
      setModerationError(
        "Não foi possível publicar o alerta.",
      );
    } finally {
      setModerationBusy(
        false,
      );
    }
  }

  async function handleRemoveAnnouncement(
    announcementId:
      string,
  ): Promise<void> {
    setModerationBusy(
      true,
    );

    setModerationError(
      null,
    );

    try {
      await removeChatAnnouncement(
        announcementId,
      );

      await Promise.all([
        refreshSupportingData(),
        refreshModerationPanel(),
      ]);
    } catch {
      setModerationError(
        "Não foi possível remover o alerta.",
      );
    } finally {
      setModerationBusy(
        false,
      );
    }
  }

  async function handleRevokeSanction(
    sanctionId:
      string,
    reason:
      string,
  ): Promise<void> {
    setModerationBusy(
      true,
    );

    setModerationError(
      null,
    );

    try {
      await revokeChatSanction({
        sanctionId,
        reason,
      });

      await refreshModerationPanel();
    } catch {
      setModerationError(
        "Não foi possível revogar a punição.",
      );
    } finally {
      setModerationBusy(
        false,
      );
    }
  }

  async function handleAddBlockedWord(
    term: string,
  ): Promise<void> {
    setModerationBusy(
      true,
    );

    setModerationError(
      null,
    );

    try {
      await addChatBlockedWord(
        term,
      );

      await refreshModerationPanel();
    } catch {
      setModerationError(
        "Não foi possível adicionar a palavra proibida.",
      );
    } finally {
      setModerationBusy(
        false,
      );
    }
  }

  async function handleRemoveBlockedWord(
    blockedWordId:
      string,
  ): Promise<void> {
    setModerationBusy(
      true,
    );

    setModerationError(
      null,
    );

    try {
      await removeChatBlockedWord(
        blockedWordId,
      );

      await refreshModerationPanel();
    } catch {
      setModerationError(
        "Não foi possível remover a palavra proibida.",
      );
    } finally {
      setModerationBusy(
        false,
      );
    }
  }

  function handleToggleChat():
    void {
    if (
      openRef.current
    ) {
      closeChat();

      return;
    }

    void openChat();
  }

  const canUsePortal =
    useSyncExternalStore(
      subscribeToBrowserState,
      getBrowserSnapshot,
      getServerSnapshot,
    );

  if (
    !visible ||
    !canUsePortal
  ) {
    return null;
  }

  return createPortal(
    <>
      <button
        type="button"
        aria-label={
          open
            ? "Fechar chat geral"
            : "Abrir chat geral"
        }
        title="Chat geral"
        onClick={
          handleToggleChat
        }
        style={{
          zIndex:
            10000,
        }}
        className="pointer-events-auto fixed bottom-5 right-4 grid size-14 place-items-center rounded-full border border-emerald-400/30 bg-emerald-500 text-white shadow-[0_16px_45px_-12px_rgba(16,185,129,0.8)] transition-all hover:-translate-y-0.5 hover:bg-emerald-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 sm:bottom-6 sm:right-6"
      >
        {open ? (
          <span className="text-xl font-light">
            ×
          </span>
        ) : (
          <ChatIcon className="size-6" />
        )}

        {!open &&
          unreadCount >
            0 && (
          <span className="absolute -right-1 -top-1 grid min-h-5 min-w-5 place-items-center rounded-full border-2 border-background bg-red-500 px-1 text-[10px] font-semibold leading-none text-white">
            {
              unreadLabel
            }
          </span>
        )}
      </button>

      {open && (
        <aside
          aria-label="Chat geral"
          style={{
            zIndex:
              9999,
          }}
          className="pointer-events-auto fixed inset-x-3 bottom-20 flex h-[min(78dvh,680px)] flex-col overflow-hidden rounded-3xl border bg-background/98 shadow-2xl backdrop-blur-xl sm:inset-x-auto sm:bottom-24 sm:right-6 sm:w-105"
        >
          {moderationView &&
          moderatorRole !==
            null ? (
            <ChatModerationPanel
              role={
                moderatorRole
              }
              announcements={
                announcements
              }
              snapshot={
                moderationSnapshot
              }
              loading={
                moderationBusy &&
                moderationSnapshot ===
                  null
              }
              busy={
                moderationBusy
              }
              errorMessage={
                moderationError
              }
              onBack={() =>
                setModerationView(
                  false,
                )
              }
              onRefresh={
                refreshModerationPanel
              }
              onCreateAnnouncement={
                handleCreateAnnouncement
              }
              onRemoveAnnouncement={
                handleRemoveAnnouncement
              }
              onRevokeSanction={
                handleRevokeSanction
              }
              onAddBlockedWord={
                handleAddBlockedWord
              }
              onRemoveBlockedWord={
                handleRemoveBlockedWord
              }
            />
          ) : (
            <>
              <header className="flex h-16 shrink-0 items-center justify-between border-b px-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-semibold tracking-[-0.03em]">
                      Chat geral
                    </h2>

                    <span
                      aria-hidden="true"
                      className="size-2 rounded-full bg-emerald-500"
                    />
                  </div>

                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Comunidade Janela.io
                  </p>
                </div>

                <div className="flex items-center gap-1">
                  {moderatorRole !==
                    null && (
                    <button
                      type="button"
                      aria-label="Abrir moderação"
                      title="Moderação"
                      onClick={() => {
                        void handleOpenModeration();
                      }}
                      className="grid size-9 place-items-center rounded-xl text-emerald-600 transition-colors hover:bg-emerald-500/10 dark:text-emerald-400"
                    >
                      <ShieldIcon className="size-4" />
                    </button>
                  )}

                  <button
                    type="button"
                    aria-label="Fechar chat"
                    onClick={
                      closeChat
                    }
                    className="grid size-9 place-items-center rounded-xl text-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    ×
                  </button>
                </div>
              </header>

              {suspended ? (
                <div className="flex min-h-0 flex-1 items-center justify-center p-5">
                  <div className="w-full rounded-3xl border border-red-500/20 bg-red-500/10 p-5 text-center">
                    <p className="text-sm font-semibold text-red-700 dark:text-red-400">
                      Acesso ao chat suspenso
                    </p>

                    <p className="mt-2 text-xs leading-5 text-muted-foreground">
                      {moderationState
                        ?.sanctionReason ??
                        "Sua conta possui uma punição ativa no Chat Geral."}
                    </p>

                    <p className="mt-3 text-[11px] font-semibold text-muted-foreground">
                      {formatSanctionExpiry(
                        moderationState
                          ?.sanctionExpiresAt ??
                          null,
                      )}
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  {(announcements.length >
                    0 ||
                    pins.length >
                      0) && (
                    <div className="shrink-0 border-b bg-muted/15 px-4 py-3">
                      {announcements.length >
                        0 && (
                        <div className="flex flex-col gap-2">
                          {announcements
                            .slice(
                              0,
                              2,
                            )
                            .map(
                              (
                                announcement,
                              ) => (
                              <AnnouncementCard
                                key={
                                  announcement.id
                                }
                                announcement={
                                  announcement
                                }
                              />
                            ),
                            )}
                        </div>
                      )}

                      {pins.length >
                        0 && (
                        <div className={`${announcements.length > 0 ? "mt-3" : ""} grid gap-2`}>
                          {pins.map(
                            (
                              pin,
                            ) => (
                            <PinnedMessageCard
                              key={
                                pin.message_id
                              }
                              pin={
                                pin
                              }
                            />
                          ),
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  <div
                    ref={
                      scrollRef
                    }
                    className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4"
                  >
                    {loading &&
                      messages.length ===
                        0 && (
                      <p className="py-10 text-center text-sm text-muted-foreground">
                        Carregando mensagens…
                      </p>
                    )}

                    {!loading &&
                      messages.length ===
                        0 && (
                      <div className="py-12 text-center">
                        <div className="mx-auto grid size-11 place-items-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                          <ChatIcon className="size-5" />
                        </div>

                        <p className="mt-3 text-sm font-bold">
                          O chat está quieto.
                        </p>

                        <p className="mx-auto mt-1 max-w-56 text-xs leading-5 text-muted-foreground">
                          Seja o primeiro a conversar sobre o desafio de hoje.
                        </p>
                      </div>
                    )}

                    {moderationError !==
                      null && (
                      <p className="mb-3 rounded-xl border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-400">
                        {
                          moderationError
                        }
                      </p>
                    )}

                    {messages.length >
                      0 && (
                      <div className="flex flex-col gap-4">
                        {messages.map(
                          (
                            message,
                          ) => (
                          <ChatMessageItem
                            key={
                              message.id
                            }
                            message={
                              message
                            }
                            moderatorRole={
                              moderatorRole
                            }
                            pinned={
                              pinnedMessageIds.has(
                                message.id,
                              )
                            }
                            moderationBusy={
                              moderationBusy
                            }
                            onPinToggle={() =>
                              handlePinToggle(
                                message.id,
                              )
                            }
                            onModerate={(
                              action,
                            ) =>
                              setModerationTarget({
                                action,
                                message,
                              })
                            }
                          />
                        ),
                        )}
                      </div>
                    )}
                  </div>

                  <footer className="shrink-0 border-t bg-background p-3">
                    {errorMessage !==
                      null && (
                      <p
                        role="alert"
                        className="mb-2 rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-400"
                      >
                        {
                          errorMessage
                        }
                      </p>
                    )}

                    {canSend ? (
                      <form
                        onSubmit={
                          handleSubmit
                        }
                      >
                        <div className="flex items-end gap-2">
                          <div className="min-w-0 flex-1 rounded-2xl border bg-muted/25 px-3 py-2 focus-within:ring-2 focus-within:ring-ring">
                            <textarea
                              value={
                                input
                              }
                              maxLength={
                                281
                              }
                              rows={
                                1
                              }
                              placeholder="Escreva uma mensagem…"
                              aria-label="Mensagem do chat"
                              onChange={(
                                event,
                              ) =>
                                setInput(
                                  event
                                    .currentTarget
                                    .value,
                                )
                              }
                              onKeyDown={(
                                event,
                              ) => {
                                if (
                                  event.key !==
                                    "Enter" ||
                                  event.shiftKey
                                ) {
                                  return;
                                }

                                event.preventDefault();

                                event.currentTarget
                                  .form
                                  ?.requestSubmit();
                              }}
                              className="max-h-24 min-h-6 w-full resize-none bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                            />

                            <div className="mt-1 flex justify-end">
                              <span
                                className={`text-[10px] ${
                                  characterCount >
                                  280
                                    ? "font-bold text-red-500"
                                    : "text-muted-foreground"
                                }`}
                              >
                                {
                                  characterCount
                                }
                                /280
                              </span>
                            </div>
                          </div>

                          <button
                            type="submit"
                            disabled={
                              sendDisabled
                            }
                            aria-label="Enviar mensagem"
                            className="grid size-11 shrink-0 place-items-center rounded-2xl bg-emerald-500 text-white transition-colors hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
                          >
                            <SendIcon className="size-5" />
                          </button>
                        </div>

                        <p className="mt-2 px-1 text-[10px] text-muted-foreground">
                          Enter envia · Shift + Enter quebra a linha
                        </p>
                      </form>
                    ) : (
                      <div className="flex items-center justify-between gap-3 rounded-2xl bg-muted/45 px-3 py-3">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold">
                            Jogue o desafio do dia para liberar o chat.
                          </p>

                          <p className="mt-0.5 text-[10px] text-muted-foreground">
                            Você pode ler as mensagens enquanto isso.
                          </p>
                        </div>

                        <Link
                          href="/play"
                          onClick={
                            closeChat
                          }
                          className="shrink-0 rounded-xl bg-foreground px-3 py-2 text-xs font-bold text-background transition-opacity hover:opacity-85"
                        >
                          Jogar agora
                        </Link>
                      </div>
                    )}
                  </footer>
                </>
              )}
            </>
          )}

          {moderationTarget !==
            null &&
            moderatorRole !==
              null && (
            <ModerationActionDialog
              target={
                moderationTarget
              }
              role={
                moderatorRole
              }
              busy={
                moderationBusy
              }
              onClose={() =>
                setModerationTarget(
                  null,
                )
              }
              onSubmit={
                handleModerationSubmit
              }
            />
          )}
        </aside>
      )}
    </>,
    document.body,
  );
}
