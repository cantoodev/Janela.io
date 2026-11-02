"use client";

import {
  useSyncExternalStore,
} from "react";

import {
  createClient,
} from "@/lib/supabase/client";

const PRESENCE_CHANNEL =
  "janela-online";

const PRESENCE_TOPIC =
  `realtime:${PRESENCE_CHANNEL}`;

const CLIENT_ID_STORAGE_KEY =
  "janela-presence-client-id";

let onlineCountSnapshot:
  number | null =
  null;

let presenceInitialization:
  Promise<void> | null =
  null;

const listeners =
  new Set<
    () => void
  >();

function isRecord(
  value: unknown,
): value is Record<
  string,
  unknown
> {
  return (
    typeof value ===
      "object" &&
    value !==
      null
  );
}

function createBrowserClientId():
  string {
  const values =
    new Uint32Array(
      4,
    );

  crypto.getRandomValues(
    values,
  );

  return Array.from(
    values,
    (value) =>
      value
        .toString(16)
        .padStart(
          8,
          "0",
        ),
  ).join("-");
}

function getBrowserClientId():
  string {
  try {
    const storedId =
      window.localStorage.getItem(
        CLIENT_ID_STORAGE_KEY,
      );

    if (
      storedId !==
        null &&
      storedId.length >
        0
    ) {
      return storedId;
    }

    const nextId =
      createBrowserClientId();

    window.localStorage.setItem(
      CLIENT_ID_STORAGE_KEY,
      nextId,
    );

    return nextId;
  } catch {
    return createBrowserClientId();
  }
}

function countUniqueClients(
  state: unknown,
): number {
  if (
    !isRecord(
      state,
    )
  ) {
    return 0;
  }

  const clientIds =
    new Set<string>();

  for (
    const presences of
      Object.values(
        state,
      )
  ) {
    if (
      !Array.isArray(
        presences,
      )
    ) {
      continue;
    }

    for (
      const presence of
        presences
    ) {
      if (
        !isRecord(
          presence,
        )
      ) {
        continue;
      }

      const clientId =
        presence.clientId;

      if (
        typeof clientId ===
          "string" &&
        clientId.length >
          0
      ) {
        clientIds.add(
          clientId,
        );
      }
    }
  }

  return clientIds.size;
}

function publishOnlineCount(
  count:
    number | null,
): void {
  if (
    onlineCountSnapshot ===
    count
  ) {
    return;
  }

  onlineCountSnapshot =
    count;

  for (
    const listener of
      listeners
  ) {
    listener();
  }
}

async function startPresence():
  Promise<void> {
  const supabase =
    createClient();

  /*
   * Em desenvolvimento, o Fast Refresh pode
   * deixar um canal antigo registrado no client.
   *
   * Como o Supabase reutiliza canais com o mesmo
   * tópico, removemos explicitamente qualquer
   * versão anterior antes de registrar callbacks.
   */
  const existingChannel =
    supabase
      .getChannels()
      .find(
        (channel) =>
          channel.topic ===
          PRESENCE_TOPIC,
      );

  if (
    existingChannel !==
    undefined
  ) {
    await supabase.removeChannel(
      existingChannel,
    );
  }

  const clientId =
    getBrowserClientId();

  const channel =
    supabase.channel(
      PRESENCE_CHANNEL,
    );

  let trackingStarted =
    false;

  channel.on(
    "presence",
    {
      event:
        "sync",
    },
    () => {
      if (
        !trackingStarted
      ) {
        return;
      }

      const nextCount =
        countUniqueClients(
          channel.presenceState(),
        );

      /*
       * Enquanto este navegador estiver conectado
       * e trackeado, o total válido nunca deve ser 0.
       *
       * Isso também evita mostrar "0 online" durante
       * a pequena janela de sincronização inicial.
       */
      if (
        nextCount <
        1
      ) {
        return;
      }

      publishOnlineCount(
        nextCount,
      );
    },
  );

  channel.subscribe(
    (status) => {
      if (
        status ===
        "SUBSCRIBED"
      ) {
        trackingStarted =
          true;

        void channel
          .track({
            clientId,
            onlineAt:
              new Date()
                .toISOString(),
          })
          .then(
            (
              trackStatus,
            ) => {
              if (
                trackStatus !==
                "ok"
              ) {
                publishOnlineCount(
                  null,
                );
              }
            },
          )
          .catch(
            () => {
              publishOnlineCount(
                null,
              );
            },
          );

        return;
      }

      if (
        status ===
          "CHANNEL_ERROR" ||
        status ===
          "TIMED_OUT"
      ) {
        publishOnlineCount(
          null,
        );
      }
    },
  );
}

function ensurePresenceStarted():
  void {
  if (
    typeof window ===
      "undefined" ||
    presenceInitialization !==
      null
  ) {
    return;
  }

  presenceInitialization =
    startPresence().catch(
      () => {
        presenceInitialization =
          null;

        publishOnlineCount(
          null,
        );
      },
    );
}

function subscribeToOnlineCount(
  listener:
    () => void,
): () => void {
  listeners.add(
    listener,
  );

  ensurePresenceStarted();

  return () => {
    listeners.delete(
      listener,
    );
  };
}

function getOnlineCountSnapshot():
  number | null {
  return onlineCountSnapshot;
}

function getServerOnlineCountSnapshot():
  number | null {
  return null;
}

type OnlinePlayersCountProps = {
  className?:
    string;
};

export function OnlinePlayersCount({
  className,
}: OnlinePlayersCountProps) {
  const onlineCount =
    useSyncExternalStore(
      subscribeToOnlineCount,
      getOnlineCountSnapshot,
      getServerOnlineCountSnapshot,
    );

  if (
    onlineCount ===
    null
  ) {
    return null;
  }

  const label =
    onlineCount ===
    1
      ? "jogador online"
      : "jogadores online";

  return (
    <div
      aria-live="polite"
      title="Jogadores com o Janela.io aberto agora"
      className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-border/60 bg-background/55 px-3 py-1.5 text-xs font-medium text-muted-foreground shadow-sm backdrop-blur-md ${
        className ??
        ""
      }`}
    >
      <span className="relative flex size-2">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-40" />

        <span className="relative inline-flex size-2 rounded-full bg-emerald-400" />
      </span>

      <span>
        <strong className="font-bold text-foreground">
          {
            onlineCount
          }
        </strong>{" "}
        {
          label
        }
      </span>
    </div>
  );
}