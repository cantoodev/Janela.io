import Link from "next/link";
import {
  redirect,
} from "next/navigation";
import {
  connection,
} from "next/server";
import {
  z,
} from "zod";

import {
  createClient,
} from "@/lib/supabase/server";

export const instant =
  false;

const feedbackItemSchema =
  z.object({
    id:
      z.union([
        z
          .number()
          .int()
          .positive(),
        z
          .string()
          .regex(
            /^\d+$/,
          ),
      ]),
    user_id:
      z.string()
        .uuid(),
    username:
      z.string()
        .nullable(),
    display_name:
      z.string(),
    mode:
      z.enum([
        "daily",
        "quick",
        "survival",
      ]),
    rating:
      z.enum([
        "positive",
        "negative",
      ]),
    category:
      z.enum([
        "too_difficult",
        "incorrect_information",
        "search_problem",
        "map_problem",
        "other",
      ])
        .nullable(),
    comment:
      z.string()
        .nullable(),
    player_id:
      z.string()
        .nullable(),
    player_name:
      z.string(),
    won:
      z.boolean()
        .nullable(),
    score:
      z.number()
        .int()
        .nonnegative()
        .nullable(),
    attempts_used:
      z.number()
        .int()
        .min(1)
        .max(6)
        .nullable(),
    daily_edition:
      z.number()
        .int()
        .positive()
        .nullable(),
    round_number:
      z.number()
        .int()
        .positive()
        .nullable(),
    created_at:
      z.string(),
  });

const feedbackSnapshotSchema =
  z.object({
    total:
      z.number()
        .int()
        .nonnegative(),
    positive:
      z.number()
        .int()
        .nonnegative(),
    negative:
      z.number()
        .int()
        .nonnegative(),
    items:
      z.array(
        feedbackItemSchema,
      ),
  });

const CATEGORY_LABELS = {
  too_difficult:
    "Jogador difícil demais",
  incorrect_information:
    "Informação incorreta",
  search_problem:
    "Busca ruim",
  map_problem:
    "Problema no mapa",
  other:
    "Outro",
} as const;

const MODE_LABELS = {
  daily:
    "Daily",
  quick:
    "Rápido",
  survival:
    "Sobrevivência",
} as const;

function formatDate(
  value: string,
): string {
  const date =
    new Date(
      value,
    );

  return new Intl.DateTimeFormat(
    "pt-BR",
    {
      timeZone:
        "America/Sao_Paulo",
      dateStyle:
        "short",
      timeStyle:
        "short",
    },
  ).format(
    date,
  );
}

export default async function FeedbackAdminPage() {
  await connection();

  const supabase =
    await createClient();

  const {
    data: {
      user,
    },
  } =
    await supabase.auth
      .getUser();

  if (user === null) {
    redirect(
      "/login",
    );
  }

  const {
    data,
    error,
  } =
    await supabase.rpc(
      "get_game_feedback_admin",
      {
        p_limit:
          200,
      },
    );

  if (error !== null) {
    redirect(
      "/",
    );
  }

  const parsed =
    feedbackSnapshotSchema
      .safeParse(
        data,
      );

  if (!parsed.success) {
    throw new Error(
      "Resposta inválida ao carregar os feedbacks.",
    );
  }

  const snapshot =
    parsed.data;

  const positiveRate =
    snapshot.total > 0
      ? Math.round(
          snapshot.positive /
            snapshot.total *
            100,
        )
      : 0;

  return (
    <main className="min-h-dvh bg-muted/20 px-4 pb-16 pt-10 text-foreground sm:px-6">
      <div className="mx-auto w-full max-w-6xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-600 dark:text-emerald-400">
              Beta
            </p>

            <h1 className="mt-1 text-3xl font-black tracking-[-0.04em]">
              Feedback das
              partidas
            </h1>

            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              Últimos 200
              feedbacks enviados
              dentro do jogo.
            </p>
          </div>

          <Link
            href="/"
            className="rounded-xl border bg-background px-4 py-2 text-sm font-semibold shadow-sm transition-colors hover:bg-muted"
          >
            Voltar ao jogo
          </Link>
        </div>

        <section className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <article className="rounded-2xl border bg-background p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Total
            </p>

            <p className="mt-2 text-3xl font-black">
              {
                snapshot.total
              }
            </p>
          </article>

          <article className="rounded-2xl border bg-background p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Positivos
            </p>

            <p className="mt-2 text-3xl font-black text-emerald-600 dark:text-emerald-400">
              {
                snapshot.positive
              }
            </p>
          </article>

          <article className="rounded-2xl border bg-background p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Negativos
            </p>

            <p className="mt-2 text-3xl font-black text-red-600 dark:text-red-400">
              {
                snapshot.negative
              }
            </p>
          </article>

          <article className="rounded-2xl border bg-background p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Aprovação
            </p>

            <p className="mt-2 text-3xl font-black">
              {
                positiveRate
              }
              %
            </p>
          </article>
        </section>

        <section className="mt-6">
          <div className="mb-3 flex items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-black">
                Recebidos
              </h2>

              <p className="mt-1 text-xs text-muted-foreground">
                Mais recentes
                primeiro.
              </p>
            </div>
          </div>

          {snapshot.items
            .length ===
            0 ? (
            <div className="rounded-2xl border bg-background p-8 text-center text-sm text-muted-foreground">
              Nenhum feedback
              recebido ainda.
            </div>
          ) : (
            <div className="grid gap-3">
              {snapshot.items.map(
                (
                  item,
                ) => (
                  <article
                    key={
                      item.id
                    }
                    className="rounded-2xl border bg-background p-4 shadow-sm sm:p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <span
                          aria-hidden="true"
                          className={`grid size-10 shrink-0 place-items-center rounded-full text-lg ${
                            item.rating ===
                            "positive"
                              ? "bg-emerald-500/10"
                              : "bg-red-500/10"
                          }`}
                        >
                          {item.rating ===
                          "positive"
                            ? "👍"
                            : "👎"}
                        </span>

                        <div className="min-w-0">
                          <p className="font-bold">
                            {item.rating ===
                            "positive"
                              ? "Boa partida"
                              : item.category ===
                                  null
                                ? "Feedback negativo"
                                : CATEGORY_LABELS[
                                    item.category
                                  ]}
                          </p>

                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {
                              item.display_name
                            }
                            {item.username !==
                            null
                              ? ` · @${item.username}`
                              : ""}
                          </p>
                        </div>
                      </div>

                      <time className="text-xs text-muted-foreground">
                        {formatDate(
                          item.created_at,
                        )}
                      </time>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2 text-xs">
                      <span className="rounded-full border bg-muted/30 px-2.5 py-1 font-semibold">
                        {
                          MODE_LABELS[
                            item.mode
                          ]
                        }
                      </span>

                      <span className="rounded-full border bg-muted/30 px-2.5 py-1 font-semibold">
                        {
                          item.player_name
                        }
                      </span>

                      {item.daily_edition !==
                        null && (
                        <span className="rounded-full border bg-muted/30 px-2.5 py-1">
                          Daily #
                          {
                            item.daily_edition
                          }
                        </span>
                      )}

                      {item.round_number !==
                        null && (
                        <span className="rounded-full border bg-muted/30 px-2.5 py-1">
                          Rodada{" "}
                          {
                            item.round_number
                          }
                        </span>
                      )}

                      {item.attempts_used !==
                        null && (
                        <span className="rounded-full border bg-muted/30 px-2.5 py-1">
                          {
                            item.attempts_used
                          }
                          /6 tentativas
                        </span>
                      )}

                      {item.score !==
                        null && (
                        <span className="rounded-full border bg-muted/30 px-2.5 py-1">
                          {
                            item.score
                          }{" "}
                          pts
                        </span>
                      )}

                      {item.won !==
                        null && (
                        <span className="rounded-full border bg-muted/30 px-2.5 py-1">
                          {item.won
                            ? "Vitória"
                            : "Derrota"}
                        </span>
                      )}
                    </div>

                    {item.comment !==
                      null && (
                      <p className="mt-4 rounded-xl bg-muted/40 p-3 text-sm leading-relaxed">
                        “
                        {
                          item.comment
                        }
                        ”
                      </p>
                    )}
                  </article>
                ),
              )}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
