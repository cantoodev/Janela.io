"use client";

import {
  useState,
  type FormEvent,
} from "react";

import type {
  ChatAnnouncement,
  ChatModerationSnapshot,
  ChatRole,
} from "@/lib/chat/moderation-client";

type ChatModerationPanelProps = {
  role: Exclude<
    ChatRole,
    "member"
  >;
  announcements:
    ChatAnnouncement[];
  snapshot:
    ChatModerationSnapshot | null;
  loading: boolean;
  busy: boolean;
  errorMessage:
    string | null;
  onBack: () => void;
  onRefresh:
    () => Promise<void>;
  onCreateAnnouncement:
    (input: {
      title: string;
      body: string;
      level:
        | "info"
        | "warning"
        | "urgent";
      expiresAt:
        string | null;
    }) => Promise<void>;
  onRemoveAnnouncement:
    (
      announcementId:
        string,
    ) => Promise<void>;
  onRevokeSanction:
    (
      sanctionId:
        string,
      reason:
        string,
    ) => Promise<void>;
  onAddBlockedWord:
    (
      term:
        string,
    ) => Promise<void>;
  onRemoveBlockedWord:
    (
      blockedWordId:
        string,
    ) => Promise<void>;
};

type PanelTab =
  | "alerts"
  | "sanctions"
  | "words"
  | "history";

function formatDateTime(
  value:
    string | null,
): string {
  if (
    value ===
    null
  ) {
    return "Permanente";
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
    return "—";
  }

  return new Intl.DateTimeFormat(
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
  ).format(
    date,
  );
}

function getExpiryFromPreset(
  preset: string,
): string | null {
  if (
    preset ===
    "none"
  ) {
    return null;
  }

  const minutes =
    Number(
      preset,
    );

  if (
    !Number.isFinite(
      minutes,
    ) ||
    minutes <=
      0
  ) {
    return null;
  }

  return new Date(
    Date.now() +
      minutes *
        60_000,
  ).toISOString();
}

function tabClassName(
  active: boolean,
): string {
  if (
    active
  ) {
    return "rounded-xl bg-foreground px-3 py-2 text-xs font-bold text-background";
  }

  return "rounded-xl px-3 py-2 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground";
}

export function ChatModerationPanel({
  role,
  announcements,
  snapshot,
  loading,
  busy,
  errorMessage,
  onBack,
  onRefresh,
  onCreateAnnouncement,
  onRemoveAnnouncement,
  onRevokeSanction,
  onAddBlockedWord,
  onRemoveBlockedWord,
}: ChatModerationPanelProps) {
  const [
    tab,
    setTab,
  ] =
    useState<PanelTab>(
      "alerts",
    );

  const [
    alertTitle,
    setAlertTitle,
  ] =
    useState(
      "",
    );

  const [
    alertBody,
    setAlertBody,
  ] =
    useState(
      "",
    );

  const [
    alertLevel,
    setAlertLevel,
  ] =
    useState<
      | "info"
      | "warning"
      | "urgent"
    >(
      "info",
    );

  const [
    alertExpiry,
    setAlertExpiry,
  ] =
    useState(
      "360",
    );

  const [
    blockedTerm,
    setBlockedTerm,
  ] =
    useState(
      "",
    );

  const [
    revokeReason,
    setRevokeReason,
  ] =
    useState(
      "",
    );

  async function handleCreateAlert(
    event:
      FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();

    const title =
      alertTitle.trim();

    const body =
      alertBody.trim();

    if (
      title.length ===
        0 ||
      body.length ===
        0
    ) {
      return;
    }

    await onCreateAnnouncement({
      title,
      body,
      level:
        alertLevel,
      expiresAt:
        getExpiryFromPreset(
          alertExpiry,
        ),
    });

    setAlertTitle(
      "",
    );
    setAlertBody(
      "",
    );
  }

  async function handleAddWord(
    event:
      FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();

    const term =
      blockedTerm.trim();

    if (
      term.length ===
      0
    ) {
      return;
    }

    await onAddBlockedWord(
      term,
    );

    setBlockedTerm(
      "",
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex h-16 shrink-0 items-center justify-between border-b px-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Voltar ao chat"
            onClick={
              onBack
            }
            className="grid size-9 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            ←
          </button>

          <div>
            <p className="text-sm font-semibold">
              Moderação
            </p>

            <p className="mt-0.5 text-[10px] uppercase tracking-[0.12em] text-emerald-600 dark:text-emerald-400">
              {
                role ===
                "admin"
                  ? "Administrador"
                  : "Moderador"
              }
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={
            loading ||
            busy
          }
          onClick={() => {
            void onRefresh();
          }}
          className="rounded-xl border px-3 py-2 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
        >
          Atualizar
        </button>
      </header>

      <div className="shrink-0 overflow-x-auto border-b px-3 py-2">
        <div className="flex min-w-max gap-1">
          <button
            type="button"
            className={
              tabClassName(
                tab ===
                  "alerts",
              )
            }
            onClick={() =>
              setTab(
                "alerts",
              )
            }
          >
            Alertas
          </button>

          <button
            type="button"
            className={
              tabClassName(
                tab ===
                  "sanctions",
              )
            }
            onClick={() =>
              setTab(
                "sanctions",
              )
            }
          >
            Punições
          </button>

          <button
            type="button"
            className={
              tabClassName(
                tab ===
                  "words",
              )
            }
            onClick={() =>
              setTab(
                "words",
              )
            }
          >
            Palavras
          </button>

          <button
            type="button"
            className={
              tabClassName(
                tab ===
                  "history",
              )
            }
            onClick={() =>
              setTab(
                "history",
              )
            }
          >
            Histórico
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {errorMessage !==
          null && (
          <p className="mb-3 rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-400">
            {
              errorMessage
            }
          </p>
        )}

        {loading &&
          snapshot ===
            null && (
          <p className="py-10 text-center text-sm text-muted-foreground">
            Carregando moderação…
          </p>
        )}

        {tab ===
          "alerts" && (
          <div className="flex flex-col gap-5">
            <form
              onSubmit={
                handleCreateAlert
              }
              className="rounded-2xl border bg-muted/20 p-3"
            >
              <p className="text-xs font-bold">
                Criar alerta
              </p>

              <input
                value={
                  alertTitle
                }
                onChange={(
                  event,
                ) =>
                  setAlertTitle(
                    event
                      .currentTarget
                      .value,
                  )
                }
                maxLength={
                  80
                }
                placeholder="Título"
                className="mt-3 min-h-10 w-full rounded-xl border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />

              <textarea
                value={
                  alertBody
                }
                onChange={(
                  event,
                ) =>
                  setAlertBody(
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
                placeholder="Mensagem do alerta"
                className="mt-2 w-full resize-none rounded-xl border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />

              <div className="mt-2 grid grid-cols-2 gap-2">
                <select
                  value={
                    alertLevel
                  }
                  onChange={(
                    event,
                  ) => {
                    const value =
                      event
                        .currentTarget
                        .value;

                    if (
                      value ===
                        "info" ||
                      value ===
                        "warning" ||
                      value ===
                        "urgent"
                    ) {
                      setAlertLevel(
                        value,
                      );
                    }
                  }}
                  className="min-h-10 rounded-xl border bg-background px-2 text-xs outline-none"
                >
                  <option value="info">
                    Informação
                  </option>
                  <option value="warning">
                    Aviso
                  </option>
                  <option value="urgent">
                    Urgente
                  </option>
                </select>

                <select
                  value={
                    alertExpiry
                  }
                  onChange={(
                    event,
                  ) =>
                    setAlertExpiry(
                      event
                        .currentTarget
                        .value,
                    )
                  }
                  className="min-h-10 rounded-xl border bg-background px-2 text-xs outline-none"
                >
                  <option value="60">
                    1 hora
                  </option>
                  <option value="360">
                    6 horas
                  </option>
                  <option value="1440">
                    24 horas
                  </option>
                  <option value="10080">
                    7 dias
                  </option>
                  <option value="none">
                    Sem expiração
                  </option>
                </select>
              </div>

              <button
                type="submit"
                disabled={
                  busy ||
                  alertTitle
                    .trim()
                    .length ===
                    0 ||
                  alertBody
                    .trim()
                    .length ===
                    0
                }
                className="mt-3 min-h-10 w-full rounded-xl bg-foreground text-xs font-bold text-background disabled:opacity-45"
              >
                Publicar alerta
              </button>
            </form>

            <section>
              <p className="text-xs font-bold">
                Alertas ativos
              </p>

              {announcements.length ===
                0 ? (
                <p className="mt-2 text-xs text-muted-foreground">
                  Nenhum alerta ativo.
                </p>
              ) : (
                <div className="mt-2 flex flex-col gap-2">
                  {announcements.map(
                    (
                      alert,
                    ) => (
                    <article
                      key={
                        alert.id
                      }
                      className="rounded-2xl border p-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-bold">
                            {
                              alert.title
                            }
                          </p>

                          <p className="mt-1 text-xs leading-5 text-muted-foreground">
                            {
                              alert.body
                            }
                          </p>

                          <p className="mt-2 text-[10px] uppercase tracking-wide text-muted-foreground">
                            {alert.level}
                            {" · "}
                            {alert.expires_at ===
                            null
                              ? "sem expiração"
                              : `até ${formatDateTime(alert.expires_at)}`}
                          </p>
                        </div>

                        <button
                          type="button"
                          disabled={
                            busy
                          }
                          onClick={() => {
                            void onRemoveAnnouncement(
                              alert.id,
                            );
                          }}
                          className="shrink-0 rounded-lg px-2 py-1 text-[11px] font-semibold text-red-600 transition-colors hover:bg-red-500/10 disabled:opacity-45"
                        >
                          Remover
                        </button>
                      </div>
                    </article>
                  ),
                  )}
                </div>
              )}
            </section>
          </div>
        )}

        {tab ===
          "sanctions" && (
          <section>
            <p className="text-xs font-bold">
              Punições ativas
            </p>

            {snapshot ===
              null ||
            snapshot
              .activeSanctions
              .length ===
              0 ? (
              <p className="mt-2 text-xs text-muted-foreground">
                Nenhuma punição ativa.
              </p>
            ) : (
              <div className="mt-3 flex flex-col gap-2">
                {snapshot
                  .activeSanctions
                  .map(
                    (
                      sanction,
                    ) => (
                    <article
                      key={
                        sanction.id
                      }
                      className="rounded-2xl border p-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold">
                            {
                              sanction.displayName
                            }
                          </p>

                          <p className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-amber-600 dark:text-amber-400">
                            {sanction.kind ===
                            "kick"
                              ? "Kick"
                              : sanction.expiresAt ===
                                  null
                                ? "Ban permanente"
                                : "Ban temporário"}
                          </p>

                          <p className="mt-1 text-xs text-muted-foreground">
                            {
                              sanction.reason
                            }
                          </p>

                          <p className="mt-2 text-[10px] text-muted-foreground">
                            {formatDateTime(
                              sanction.expiresAt,
                            )}
                          </p>
                        </div>
                      </div>

                      {role ===
                        "admin" && (
                        <div className="mt-3 border-t pt-3">
                          <input
                            value={
                              revokeReason
                            }
                            onChange={(
                              event,
                            ) =>
                              setRevokeReason(
                                event
                                  .currentTarget
                                  .value,
                              )
                            }
                            placeholder="Motivo do desbanimento"
                            className="min-h-9 w-full rounded-xl border bg-background px-3 text-xs outline-none"
                          />

                          <button
                            type="button"
                            disabled={
                              busy ||
                              revokeReason
                                .trim()
                                .length <
                                3
                            }
                            onClick={() => {
                              void onRevokeSanction(
                                sanction.id,
                                revokeReason.trim(),
                              ).then(
                                () =>
                                  setRevokeReason(
                                    "",
                                  ),
                              );
                            }}
                            className="mt-2 min-h-9 w-full rounded-xl border text-xs font-bold transition-colors hover:bg-muted disabled:opacity-45"
                          >
                            Desbanir / revogar
                          </button>
                        </div>
                      )}
                    </article>
                  ),
                  )}
              </div>
            )}
          </section>
        )}

        {tab ===
          "words" && (
          <section>
            {role ===
            "admin" ? (
              <>
                <form
                  onSubmit={
                    handleAddWord
                  }
                  className="flex gap-2"
                >
                  <input
                    value={
                      blockedTerm
                    }
                    onChange={(
                      event,
                    ) =>
                      setBlockedTerm(
                        event
                          .currentTarget
                          .value,
                      )
                    }
                    maxLength={
                      80
                    }
                    placeholder="Nova palavra ou frase"
                    className="min-h-10 min-w-0 flex-1 rounded-xl border bg-background px-3 text-sm outline-none"
                  />

                  <button
                    type="submit"
                    disabled={
                      busy ||
                      blockedTerm
                        .trim()
                        .length ===
                        0
                    }
                    className="shrink-0 rounded-xl bg-foreground px-3 text-xs font-bold text-background disabled:opacity-45"
                  >
                    Adicionar
                  </button>
                </form>

                {snapshot ===
                  null ||
                snapshot
                  .blockedWords
                  .length ===
                  0 ? (
                  <p className="mt-4 text-xs text-muted-foreground">
                    Nenhuma palavra proibida.
                  </p>
                ) : (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {snapshot
                      .blockedWords
                      .map(
                        (
                          word,
                        ) => (
                        <span
                          key={
                            word.id
                          }
                          className="inline-flex items-center gap-2 rounded-full border bg-muted/40 py-1 pl-3 pr-1 text-xs"
                        >
                          {
                            word.term
                          }

                          <button
                            type="button"
                            aria-label={`Remover ${word.term}`}
                            disabled={
                              busy
                            }
                            onClick={() => {
                              void onRemoveBlockedWord(
                                word.id,
                              );
                            }}
                            className="grid size-6 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-background hover:text-red-600 disabled:opacity-45"
                          >
                            ×
                          </button>
                        </span>
                      ),
                      )}
                  </div>
                )}
              </>
            ) : (
              <div className="rounded-2xl border bg-muted/25 p-4">
                <p className="text-sm font-bold">
                  Apenas administradores
                </p>

                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  A lista de palavras proibidas é gerenciada somente por administradores.
                </p>
              </div>
            )}
          </section>
        )}

        {tab ===
          "history" && (
          <section>
            <p className="text-xs font-bold">
              Auditoria recente
            </p>

            {snapshot ===
              null ||
            snapshot
              .recentLog
              .length ===
              0 ? (
              <p className="mt-2 text-xs text-muted-foreground">
                Nenhuma ação registrada.
              </p>
            ) : (
              <div className="mt-3 flex flex-col gap-2">
                {snapshot
                  .recentLog
                  .slice(
                    0,
                    30,
                  )
                  .map(
                    (
                      entry,
                    ) => (
                    <div
                      key={
                        entry.id
                      }
                      className="rounded-xl border px-3 py-2"
                    >
                      <p className="text-[11px] font-bold">
                        {
                          entry.action
                        }
                      </p>

                      <p className="mt-1 text-[10px] text-muted-foreground">
                        {formatDateTime(
                          entry.created_at,
                        )}
                      </p>
                    </div>
                  ),
                  )}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
