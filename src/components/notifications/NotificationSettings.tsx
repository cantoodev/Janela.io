"use client";

import {
  useEffect,
  useState,
} from "react";

import {
  Button,
} from "@/components/ui/button";

type PushStatus =
  | "checking"
  | "unsupported"
  | "denied"
  | "inactive"
  | "active"
  | "error";

type NotificationSettingsProps = {
  context?:
    | "settings"
    | "daily";
};

const VAPID_PUBLIC_KEY =
  process.env
    .NEXT_PUBLIC_VAPID_PUBLIC_KEY ??
  "";

function urlBase64ToArrayBuffer(
  value:
    string,
): ArrayBuffer {
  const padding =
    "=".repeat(
      (
        4 -
        value.length %
          4
      ) %
        4,
    );

  const base64 =
    (
      value +
      padding
    )
      .replace(
        /-/g,
        "+",
      )
      .replace(
        /_/g,
        "/",
      );

  const raw =
    window.atob(
      base64,
    );

  const buffer =
    new ArrayBuffer(
      raw.length,
    );

  const output =
    new Uint8Array(
      buffer,
    );

  for (
    let index = 0;
    index <
    raw.length;
    index +=
      1
  ) {
    output[index] =
      raw.charCodeAt(
        index,
      );
  }

  return buffer;
}

function browserSupportsPush():
  boolean {
  return (
    "serviceWorker" in
      navigator &&
    "PushManager" in
      window &&
    "Notification" in
      window
  );
}

async function saveSubscription(
  subscription:
    PushSubscription,
  dailyEnabled:
    boolean,
  announcementsEnabled:
    boolean,
): Promise<void> {
  const json =
    subscription
      .toJSON();

  const p256dh =
    json.keys?.p256dh;

  const auth =
    json.keys?.auth;

  if (
    typeof p256dh !==
      "string" ||
    typeof auth !==
      "string"
  ) {
    throw new Error(
      "Chaves da assinatura push indisponíveis.",
    );
  }

  const response =
    await fetch(
      "/api/push/subscription",
      {
        method:
          "POST",
        headers: {
          "Content-Type":
            "application/json",
        },
        credentials:
          "same-origin",
        body:
          JSON.stringify({
            endpoint:
              subscription
                .endpoint,
            keys: {
              p256dh,
              auth,
            },
            dailyEnabled,
            announcementsEnabled,
          }),
      },
    );

  if (
    !response.ok
  ) {
    throw new Error(
      "Falha ao salvar assinatura.",
    );
  }
}

export function NotificationSettings({
  context = "settings",
}: NotificationSettingsProps) {
  const [
    status,
    setStatus,
  ] =
    useState<PushStatus>(
      "checking",
    );

  const [
    dailyEnabled,
    setDailyEnabled,
  ] =
    useState(true);

  const [
    announcementsEnabled,
    setAnnouncementsEnabled,
  ] =
    useState(true);

  const [
    isSaving,
    setIsSaving,
  ] =
    useState(false);

  const [
    errorMessage,
    setErrorMessage,
  ] =
    useState<
      string | null
    >(
      null,
    );

  useEffect(
    () => {
      let cancelled =
        false;

      async function initialize():
        Promise<void> {
        await Promise.resolve();

        if (
          !browserSupportsPush()
        ) {
          if (
            !cancelled
          ) {
            setStatus(
              "unsupported",
            );
          }

          return;
        }

        if (
          Notification.permission ===
          "denied"
        ) {
          if (
            !cancelled
          ) {
            setStatus(
              "denied",
            );
          }

          return;
        }

        try {
          const registration =
            await navigator
              .serviceWorker
              .getRegistration(
                "/",
              );

          const subscription =
            registration ===
            undefined
              ? null
              : await registration
                  .pushManager
                  .getSubscription();

          if (
            subscription ===
            null
          ) {
            if (
              !cancelled
            ) {
              setStatus(
                "inactive",
              );
            }

            return;
          }

          const response =
            await fetch(
              "/api/push/subscription/status",
              {
                method:
                  "POST",
                headers: {
                  "Content-Type":
                    "application/json",
                },
                credentials:
                  "same-origin",
                cache:
                  "no-store",
                body:
                  JSON.stringify({
                    endpoint:
                      subscription
                        .endpoint,
                  }),
              },
            );

          if (
            !response.ok
          ) {
            throw new Error(
              "Falha ao carregar preferências.",
            );
          }

          const json:
            unknown =
            await response
              .json();

          if (
            typeof json !==
              "object" ||
            json ===
              null
          ) {
            throw new Error(
              "Resposta inválida.",
            );
          }

          const active =
            Reflect.get(
              json,
              "active",
            );

          const nextDaily =
            Reflect.get(
              json,
              "dailyEnabled",
            );

          const nextAnnouncements =
            Reflect.get(
              json,
              "announcementsEnabled",
            );

          if (
            !cancelled
          ) {
            if (
              typeof nextDaily ===
              "boolean"
            ) {
              setDailyEnabled(
                nextDaily,
              );
            }

            if (
              typeof nextAnnouncements ===
              "boolean"
            ) {
              setAnnouncementsEnabled(
                nextAnnouncements,
              );
            }

            setStatus(
              active ===
              false
                ? "inactive"
                : "active",
            );
          }
        } catch {
          if (
            !cancelled
          ) {
            setStatus(
              "error",
            );

            setErrorMessage(
              "Não foi possível carregar suas preferências de notificação.",
            );
          }
        }
      }

      void initialize();

      return () => {
        cancelled =
          true;
      };
    },
    [],
  );

  useEffect(
    () => {
      function refreshPermission():
        void {
        if (
          !browserSupportsPush()
        ) {
          return;
        }

        if (
          Notification.permission ===
          "denied"
        ) {
          setStatus(
            "denied",
          );

          return;
        }

        if (
          status ===
          "denied"
        ) {
          setErrorMessage(
            null,
          );

          setStatus(
            "inactive",
          );
        }
      }

      function handleVisibilityChange():
        void {
        if (
          document.visibilityState ===
          "visible"
        ) {
          refreshPermission();
        }
      }

      window.addEventListener(
        "focus",
        refreshPermission,
      );

      document.addEventListener(
        "visibilitychange",
        handleVisibilityChange,
      );

      return () => {
        window.removeEventListener(
          "focus",
          refreshPermission,
        );

        document.removeEventListener(
          "visibilitychange",
          handleVisibilityChange,
        );
      };
    },
    [
      status,
    ],
  );

  async function activate():
    Promise<void> {
    if (
      isSaving
    ) {
      return;
    }

    setIsSaving(
      true,
    );

    setErrorMessage(
      null,
    );

    try {
      if (
        !browserSupportsPush()
      ) {
        setStatus(
          "unsupported",
        );

        return;
      }

      if (
        VAPID_PUBLIC_KEY ===
        ""
      ) {
        throw new Error(
          "Chave VAPID pública não configurada.",
        );
      }

      if (
        Notification.permission ===
        "denied"
      ) {
        setStatus(
          "denied",
        );

        setErrorMessage(
          "A permissão está bloqueada pelo navegador. Clique no ícone de informações ao lado do endereço, abra as permissões do site e altere Notificações para Permitir ou Perguntar. Ao voltar, toque novamente em Ativar notificações.",
        );

        return;
      }

      const permission =
        await Notification
          .requestPermission();

      if (
        permission !==
        "granted"
      ) {
        setStatus(
          permission ===
          "denied"
            ? "denied"
            : "inactive",
        );

        return;
      }

      const registration =
        await navigator
          .serviceWorker
          .register(
            "/sw.js",
          );

      await navigator
        .serviceWorker
        .ready;

      let subscription =
        await registration
          .pushManager
          .getSubscription();

      if (
        subscription ===
        null
      ) {
        subscription =
          await registration
            .pushManager
            .subscribe({
              userVisibleOnly:
                true,
              applicationServerKey:
                urlBase64ToArrayBuffer(
                  VAPID_PUBLIC_KEY,
                ),
            });
      }

      await saveSubscription(
        subscription,
        dailyEnabled,
        announcementsEnabled,
      );

      setStatus(
        "active",
      );
    } catch {
      setStatus(
        "error",
      );

      setErrorMessage(
        "Não foi possível ativar as notificações neste navegador.",
      );
    } finally {
      setIsSaving(
        false,
      );
    }
  }

  async function updatePreferences(
    nextDaily:
      boolean,
    nextAnnouncements:
      boolean,
  ): Promise<void> {
    if (
      status !==
        "active" ||
      isSaving
    ) {
      return;
    }

    setIsSaving(
      true,
    );

    setErrorMessage(
      null,
    );

    try {
      const registration =
        await navigator
          .serviceWorker
          .getRegistration(
            "/",
          );

      const subscription =
        registration ===
        undefined
          ? null
          : await registration
              .pushManager
              .getSubscription();

      if (
        subscription ===
        null
      ) {
        setStatus(
          "inactive",
        );

        return;
      }

      await saveSubscription(
        subscription,
        nextDaily,
        nextAnnouncements,
      );

      setDailyEnabled(
        nextDaily,
      );

      setAnnouncementsEnabled(
        nextAnnouncements,
      );
    } catch {
      setErrorMessage(
        "Não foi possível atualizar suas preferências.",
      );
    } finally {
      setIsSaving(
        false,
      );
    }
  }

  async function deactivate():
    Promise<void> {
    if (
      isSaving
    ) {
      return;
    }

    setIsSaving(
      true,
    );

    setErrorMessage(
      null,
    );

    try {
      const registration =
        await navigator
          .serviceWorker
          .getRegistration(
            "/",
          );

      const subscription =
        registration ===
        undefined
          ? null
          : await registration
              .pushManager
              .getSubscription();

      if (
        subscription !==
        null
      ) {
        const response =
          await fetch(
            "/api/push/subscription",
            {
              method:
                "DELETE",
              headers: {
                "Content-Type":
                  "application/json",
              },
              credentials:
                "same-origin",
              body:
                JSON.stringify({
                  endpoint:
                    subscription
                      .endpoint,
                }),
            },
          );

        if (
          !response.ok
        ) {
          throw new Error(
            "Falha ao remover assinatura no servidor.",
          );
        }

        await subscription
          .unsubscribe();
      }

      setStatus(
        "inactive",
      );
    } catch {
      setErrorMessage(
        "Não foi possível desativar as notificações.",
      );
    } finally {
      setIsSaving(
        false,
      );
    }
  }

  if (
    status ===
    "checking"
  ) {
    return (
      <div className="rounded-2xl border bg-muted/20 p-4 text-sm text-muted-foreground">
        Verificando suporte
        a notificações…
      </div>
    );
  }

  if (
    status ===
    "unsupported"
  ) {
    return (
      <div className="rounded-2xl border bg-muted/20 p-4">
        <p className="font-semibold">
          Notificações não
          disponíveis
        </p>

        <p className="mt-1 text-sm text-muted-foreground">
          Este navegador não
          oferece suporte ao
          Web Push neste modo.
          No iPhone, adicione o
          Janela.io à Tela de
          Início e abra por lá.
        </p>
      </div>
    );
  }

  if (
    status ===
    "denied"
  ) {
    return (
      <section className="rounded-2xl border border-amber-500/20 bg-background p-4 shadow-sm sm:p-5">
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="grid size-9 shrink-0 place-items-center rounded-xl bg-amber-500/10 text-base"
          >
            🔕
          </span>

          <div className="min-w-0">
            <p className="text-sm font-bold">
              Notificações bloqueadas
            </p>

            <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">
              Este navegador já
              bloqueou a permissão.
              Libere ou redefina
              Notificações nas
              permissões deste site
              e volte aqui.
            </p>
          </div>
        </div>

        {errorMessage !==
          null && (
          <p
            role="alert"
            className="mt-3 rounded-xl bg-amber-500/10 px-3 py-2 text-xs leading-relaxed text-amber-800 dark:text-amber-300"
          >
            {
              errorMessage
            }
          </p>
        )}

        <Button
          type="button"
          disabled={
            isSaving
          }
          onClick={() => {
            void activate();
          }}
          className="mt-4 w-full"
        >
          {isSaving
            ? "Verificando..."
            : "Ativar notificações"}
        </Button>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border bg-background p-4 shadow-sm sm:p-5">
      <div>
        <p className="text-sm font-bold">
          {context ===
          "daily"
            ? "🔔 Volte amanhã!"
            : "🔔 Notificações"}
        </p>

        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          {context ===
          "daily"
            ? "Ative o lembrete do Daily e receba uma notificação quando o próximo desafio estiver disponível."
            : "Receba lembretes do Daily e novidades do Janela.io neste navegador."}
        </p>
      </div>

      {status ===
        "active" ? (
        <>
          <div className="mt-4 grid gap-2">
            <label className="flex items-start gap-3 rounded-xl border bg-muted/20 p-3">
              <input
                type="checkbox"
                checked={
                  dailyEnabled
                }
                disabled={
                  isSaving
                }
                onChange={(
                  event,
                ) => {
                  void updatePreferences(
                    event
                      .target
                      .checked,
                    announcementsEnabled,
                  );
                }}
                className="mt-0.5 size-4"
              />

              <span>
                <span className="block text-sm font-semibold">
                  Desafio diário
                </span>

                <span className="mt-0.5 block text-xs text-muted-foreground">
                  Avisar quando
                  um novo Daily
                  estiver
                  disponível.
                </span>
              </span>
            </label>

            <label className="flex items-start gap-3 rounded-xl border bg-muted/20 p-3">
              <input
                type="checkbox"
                checked={
                  announcementsEnabled
                }
                disabled={
                  isSaving
                }
                onChange={(
                  event,
                ) => {
                  void updatePreferences(
                    dailyEnabled,
                    event
                      .target
                      .checked,
                  );
                }}
                className="mt-0.5 size-4"
              />

              <span>
                <span className="block text-sm font-semibold">
                  Novidades do
                  Janela.io
                </span>

                <span className="mt-0.5 block text-xs text-muted-foreground">
                  Novos modos,
                  atualizações e
                  avisos
                  importantes.
                </span>
              </span>
            </label>
          </div>

          <Button
            type="button"
            variant="outline"
            disabled={
              isSaving
            }
            onClick={() => {
              void deactivate();
            }}
            className="mt-3 w-full"
          >
            {isSaving
              ? "Salvando..."
              : "Desativar neste navegador"}
          </Button>
        </>
      ) : (
        <Button
          type="button"
          disabled={
            isSaving
          }
          onClick={() => {
            void activate();
          }}
          className="mt-4 w-full"
        >
          {isSaving
            ? "Ativando..."
            : "🔔 Ativar notificações"}
        </Button>
      )}

      {errorMessage !==
        null && (
        <p
          role="alert"
          className="mt-3 text-xs font-medium text-red-600 dark:text-red-400"
        >
          {
            errorMessage
          }
        </p>
      )}
    </section>
  );
}
