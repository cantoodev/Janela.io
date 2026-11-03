"use client";

import {
  useState,
} from "react";
import {
  useRouter,
} from "next/navigation";

import {
  Button,
} from "@/components/ui/button";

type SendResult = {
  recipients:
    number;
  sent:
    number;
  failed:
    number;
};

function readSendResult(
  value:
    unknown,
): SendResult | null {
  if (
    typeof value !==
      "object" ||
    value ===
      null
  ) {
    return null;
  }

  const recipients =
    Reflect.get(
      value,
      "recipients",
    );

  const sent =
    Reflect.get(
      value,
      "sent",
    );

  const failed =
    Reflect.get(
      value,
      "failed",
    );

  if (
    typeof recipients !==
      "number" ||
    typeof sent !==
      "number" ||
    typeof failed !==
      "number"
  ) {
    return null;
  }

  return {
    recipients,
    sent,
    failed,
  };
}

function readErrorMessage(
  value:
    unknown,
): string | null {
  if (
    typeof value !==
      "object" ||
    value ===
      null
  ) {
    return null;
  }

  const message =
    Reflect.get(
      value,
      "error",
    );

  return typeof message ===
    "string"
    ? message
    : null;
}

export function AdminPushComposer() {
  const router =
    useRouter();

  const [
    title,
    setTitle,
  ] =
    useState(
      "Novidade no Janela.io!",
    );

  const [
    body,
    setBody,
  ] =
    useState("");

  const [
    url,
    setUrl,
  ] =
    useState(
      "/play",
    );

  const [
    isSending,
    setIsSending,
  ] =
    useState(false);

  const [
    result,
    setResult,
  ] =
    useState<
      SendResult | null
    >(
      null,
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

  async function send(
    scope:
      | "self"
      | "announcements",
  ): Promise<void> {
    if (
      isSending
    ) {
      return;
    }

    if (
      title.trim() ===
        "" ||
      body.trim() ===
        "" ||
      !url.startsWith(
        "/",
      ) ||
      url.startsWith(
        "//",
      )
    ) {
      setErrorMessage(
        "Preencha título, mensagem e um link interno válido.",
      );

      return;
    }

    if (
      scope ===
        "announcements" &&
      !window.confirm(
        "Enviar esta notificação para todos os jogadores inscritos em novidades?",
      )
    ) {
      return;
    }

    setIsSending(
      true,
    );

    setResult(
      null,
    );

    setErrorMessage(
      null,
    );

    try {
      const response =
        await fetch(
          "/api/push/admin/send",
          {
            method:
              "POST",
            headers: {
              "Content-Type":
                "application/json",
            },
            body:
              JSON.stringify({
                title,
                body,
                url,
                scope,
              }),
          },
        );

      const json:
        unknown =
        await response
          .json();

      if (
        !response.ok
      ) {
        setErrorMessage(
          readErrorMessage(
            json,
          ) ??
          "Não foi possível enviar a notificação.",
        );

        return;
      }

      const parsed =
        readSendResult(
          json,
        );

      if (
        parsed ===
        null
      ) {
        throw new Error(
          "Resposta inválida.",
        );
      }

      setResult(
        parsed,
      );

      router.refresh();
    } catch {
      setErrorMessage(
        "Não foi possível concluir o envio.",
      );
    } finally {
      setIsSending(
        false,
      );
    }
  }

  return (
    <section className="rounded-3xl border bg-background p-5 shadow-sm sm:p-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-600 dark:text-emerald-400">
          Nova notificação
        </p>

        <h2 className="mt-1 text-xl font-black tracking-[-0.03em]">
          Enviar para os
          jogadores
        </h2>

        <p className="mt-2 text-sm text-muted-foreground">
          Teste primeiro em
          seu navegador antes
          de disparar para a
          base.
        </p>
      </div>

      <div className="mt-5 grid gap-4">
        <label className="grid gap-1.5">
          <span className="text-sm font-semibold">
            Título
          </span>

          <input
            value={
              title
            }
            maxLength={
              80
            }
            onChange={(
              event,
            ) => {
              setTitle(
                event.target
                  .value,
              );
            }}
            className="min-h-11 rounded-xl border bg-background px-3 text-sm outline-none focus:border-emerald-500/40 focus:ring-2 focus:ring-emerald-500/10"
          />
        </label>

        <label className="grid gap-1.5">
          <span className="text-sm font-semibold">
            Mensagem
          </span>

          <textarea
            value={
              body
            }
            maxLength={
              240
            }
            rows={
              4
            }
            onChange={(
              event,
            ) => {
              setBody(
                event.target
                  .value,
              );
            }}
            placeholder="Ex.: novo modo disponível no Janela.io."
            className="min-h-28 resize-y rounded-xl border bg-background px-3 py-2 text-sm outline-none focus:border-emerald-500/40 focus:ring-2 focus:ring-emerald-500/10"
          />

          <span className="text-right text-[11px] text-muted-foreground">
            {
              body.length
            }
            /240
          </span>
        </label>

        <label className="grid gap-1.5">
          <span className="text-sm font-semibold">
            Link ao clicar
          </span>

          <input
            value={
              url
            }
            maxLength={
              300
            }
            onChange={(
              event,
            ) => {
              setUrl(
                event.target
                  .value,
              );
            }}
            placeholder="/play"
            className="min-h-11 rounded-xl border bg-background px-3 text-sm outline-none focus:border-emerald-500/40 focus:ring-2 focus:ring-emerald-500/10"
          />
        </label>
      </div>

      <div className="mt-5 grid gap-2 sm:grid-cols-2">
        <Button
          type="button"
          variant="outline"
          disabled={
            isSending
          }
          onClick={() => {
            void send(
              "self",
            );
          }}
        >
          Enviar teste para mim
        </Button>

        <Button
          type="button"
          disabled={
            isSending
          }
          onClick={() => {
            void send(
              "announcements",
            );
          }}
        >
          {isSending
            ? "Enviando..."
            : "Enviar para inscritos"}
        </Button>
      </div>

      {result !==
        null && (
        <div
          role="status"
          className="mt-4 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm"
        >
          <strong>
            Envio concluído.
          </strong>{" "}
          {
            result.sent
          }{" "}
          entregues ·{" "}
          {
            result.failed
          }{" "}
          falharam ·{" "}
          {
            result.recipients
          }{" "}
          inscritos.
        </div>
      )}

      {errorMessage !==
        null && (
        <p
          role="alert"
          className="mt-4 text-sm font-medium text-red-600 dark:text-red-400"
        >
          {
            errorMessage
          }
        </p>
      )}
    </section>
  );
}
