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
  AdminPushComposer,
} from "@/components/notifications/AdminPushComposer";
import {
  createAdminClient,
} from "@/lib/supabase/admin";
import {
  createClient,
} from "@/lib/supabase/server";

export const instant =
  false;

const campaignSchema =
  z.object({
    id:
      z.coerce
        .number()
        .int()
        .positive(),
    kind:
      z.enum([
        "daily",
        "admin",
        "test",
      ]),
    audience:
      z.enum([
        "daily",
        "announcements",
        "self",
      ]),
    title:
      z.string(),
    body:
      z.string(),
    url:
      z.string(),
    status:
      z.enum([
        "sending",
        "sent",
        "failed",
      ]),
    recipient_count:
      z.number()
        .int()
        .nonnegative(),
    sent_count:
      z.number()
        .int()
        .nonnegative(),
    failed_count:
      z.number()
        .int()
        .nonnegative(),
    created_at:
      z.string(),
  });

function formatDate(
  value:
    string,
): string {
  return new Intl
    .DateTimeFormat(
      "pt-BR",
      {
        timeZone:
          "America/Sao_Paulo",
        dateStyle:
          "short",
        timeStyle:
          "short",
      },
    )
    .format(
      new Date(
        value,
      ),
    );
}

function getKindLabel(
  kind:
    z.infer<
      typeof campaignSchema
    >["kind"],
): string {
  if (
    kind ===
    "daily"
  ) {
    return "Daily";
  }

  if (
    kind ===
    "test"
  ) {
    return "Teste";
  }

  return "Admin";
}

export default async function AdminNotificationsPage() {
  await connection();

  const supabase =
    await createClient();

  const {
    data: {
      user,
    },
  } =
    await supabase
      .auth
      .getUser();

  if (
    user ===
    null
  ) {
    redirect(
      "/login",
    );
  }

  const admin =
    createAdminClient();

  const {
    data:
      roleRow,
  } =
    await admin
      .from(
        "chat_roles",
      )
      .select(
        "role",
      )
      .eq(
        "user_id",
        user.id,
      )
      .maybeSingle();

  if (
    roleRow?.role !==
    "admin"
  ) {
    redirect(
      "/",
    );
  }

  const [
    totalResult,
    dailyResult,
    announcementsResult,
    campaignsResult,
  ] =
    await Promise.all([
      admin
        .from(
          "push_subscriptions",
        )
        .select(
          "id",
          {
            count:
              "exact",
            head:
              true,
          },
        ),
      admin
        .from(
          "push_subscriptions",
        )
        .select(
          "id",
          {
            count:
              "exact",
            head:
              true,
          },
        )
        .eq(
          "daily_enabled",
          true,
        ),
      admin
        .from(
          "push_subscriptions",
        )
        .select(
          "id",
          {
            count:
              "exact",
            head:
              true,
          },
        )
        .eq(
          "announcements_enabled",
          true,
        ),
      admin
        .from(
          "push_campaigns",
        )
        .select(
          [
            "id",
            "kind",
            "audience",
            "title",
            "body",
            "url",
            "status",
            "recipient_count",
            "sent_count",
            "failed_count",
            "created_at",
          ].join(
            ",",
          ),
        )
        .order(
          "created_at",
          {
            ascending:
              false,
          },
        )
        .limit(
          30,
        ),
    ]);

  const parsedCampaigns =
    z
      .array(
        campaignSchema,
      )
      .safeParse(
        campaignsResult
          .data ??
        [],
      );

  if (
    !parsedCampaigns.success
  ) {
    throw new Error(
      "Histórico de notificações inválido.",
    );
  }

  const campaigns =
    parsedCampaigns.data;

  return (
    <main className="min-h-dvh bg-muted/20 px-4 pb-16 pt-10 text-foreground sm:px-6">
      <div className="mx-auto w-full max-w-6xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-600 dark:text-emerald-400">
              Administração
            </p>

            <h1 className="mt-1 text-3xl font-black tracking-[-0.04em]">
              Notificações
            </h1>

            <p className="mt-2 text-sm text-muted-foreground">
              Web Push do
              Janela.io.
            </p>
          </div>

          <Link
            href="/admin"
            className="rounded-xl border bg-background px-4 py-2 text-sm font-semibold shadow-sm hover:bg-muted"
          >
            Voltar ao painel
          </Link>
        </div>

        <section className="mt-6 grid gap-3 sm:grid-cols-3">
          <article className="rounded-2xl border bg-background p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Navegadores inscritos
            </p>

            <p className="mt-2 text-3xl font-black">
              {
                totalResult.count ??
                0
              }
            </p>
          </article>

          <article className="rounded-2xl border bg-background p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Lembrete Daily
            </p>

            <p className="mt-2 text-3xl font-black">
              {
                dailyResult.count ??
                0
              }
            </p>
          </article>

          <article className="rounded-2xl border bg-background p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Novidades
            </p>

            <p className="mt-2 text-3xl font-black">
              {
                announcementsResult.count ??
                0
              }
            </p>
          </article>
        </section>

        <div className="mt-6">
          <AdminPushComposer />
        </div>

        <section className="mt-6 rounded-3xl border bg-background p-5 shadow-sm sm:p-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground">
              Histórico
            </p>

            <h2 className="mt-1 text-xl font-black tracking-[-0.03em]">
              Últimos envios
            </h2>
          </div>

          {campaigns.length ===
            0 ? (
            <p className="mt-5 rounded-xl bg-muted/30 p-4 text-sm text-muted-foreground">
              Nenhuma
              notificação
              enviada ainda.
            </p>
          ) : (
            <div className="mt-5 divide-y">
              {campaigns.map(
                (
                  campaign,
                ) => (
                  <article
                    key={
                      campaign.id
                    }
                    className="py-4 first:pt-0 last:pb-0"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full border bg-muted/30 px-2.5 py-1 text-[11px] font-semibold">
                            {getKindLabel(
                              campaign.kind,
                            )}
                          </span>

                          <span className="rounded-full border bg-muted/30 px-2.5 py-1 text-[11px]">
                            {
                              campaign.status
                            }
                          </span>
                        </div>

                        <p className="mt-2 font-bold">
                          {
                            campaign.title
                          }
                        </p>

                        <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
                          {
                            campaign.body
                          }
                        </p>
                      </div>

                      <time className="text-xs text-muted-foreground">
                        {formatDate(
                          campaign.created_at,
                        )}
                      </time>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted-foreground">
                      <span>
                        {
                          campaign.sent_count
                        }{" "}
                        entregues
                      </span>

                      <span>·</span>

                      <span>
                        {
                          campaign.failed_count
                        }{" "}
                        falhas
                      </span>

                      <span>·</span>

                      <span>
                        {
                          campaign.recipient_count
                        }{" "}
                        destinos
                      </span>

                      <span>·</span>

                      <span>
                        {
                          campaign.url
                        }
                      </span>
                    </div>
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
