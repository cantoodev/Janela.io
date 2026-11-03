import Link from "next/link";
import {
  redirect,
} from "next/navigation";
import {
  connection,
} from "next/server";

import {
  createAdminClient,
} from "@/lib/supabase/admin";
import {
  createClient,
} from "@/lib/supabase/server";

export const instant =
  false;

const ADMIN_AREAS = [
  {
    title:
      "Feedback",
    description:
      "Veja avaliações das partidas, problemas reportados e comentários dos jogadores.",
    href:
      "/admin/feedback",
    eyebrow:
      "Qualidade",
    icon:
      "💬",
  },
  {
    title:
      "Notificações",
    description:
      "Envie Web Push, faça testes e acompanhe o histórico de campanhas do Janela.io.",
    href:
      "/admin/notifications",
    eyebrow:
      "Engajamento",
    icon:
      "🔔",
  },
] as const;

export default async function AdminPage() {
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
      "/login?next=/admin",
    );
  }

  const admin =
    createAdminClient();

  const {
    data:
      roleRow,
    error:
      roleError,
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
    roleError !==
      null ||
    roleRow?.role !==
      "admin"
  ) {
    redirect(
      "/",
    );
  }

  return (
    <main
      id="main-content"
      className="min-h-dvh bg-muted/20 px-4 pb-16 pt-10 text-foreground sm:px-6"
    >
      <div className="mx-auto w-full max-w-6xl">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-600 dark:text-emerald-400">
              Janela.io
            </p>

            <h1 className="mt-1 text-3xl font-black tracking-[-0.04em] sm:text-4xl">
              Painel administrativo
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              Central provisória
              para as ferramentas
              internas. Vamos
              evoluir esta tela
              conforme novos
              módulos administrativos
              forem entrando.
            </p>
          </div>

          <Link
            href="/"
            className="rounded-xl border bg-background px-4 py-2 text-sm font-semibold shadow-sm transition-colors hover:bg-muted"
          >
            Voltar ao jogo
          </Link>
        </header>

        <section className="mt-8 grid gap-4 md:grid-cols-2">
          {ADMIN_AREAS.map(
            (
              area,
            ) => (
              <Link
                key={
                  area.href
                }
                href={
                  area.href
                }
                className="group rounded-3xl border bg-background p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md sm:p-6"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground">
                      {
                        area.eyebrow
                      }
                    </p>

                    <h2 className="mt-1 text-xl font-black tracking-[-0.03em]">
                      {
                        area.title
                      }
                    </h2>
                  </div>

                  <span
                    aria-hidden="true"
                    className="grid size-11 shrink-0 place-items-center rounded-2xl border bg-muted/30 text-xl"
                  >
                    {
                      area.icon
                    }
                  </span>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                  {
                    area.description
                  }
                </p>

                <div className="mt-5 flex items-center gap-2 text-sm font-bold">
                  Abrir módulo

                  <span
                    aria-hidden="true"
                    className="transition-transform group-hover:translate-x-1"
                  >
                    →
                  </span>
                </div>
              </Link>
            ),
          )}
        </section>

        <section className="mt-6 rounded-3xl border border-dashed bg-background/60 p-5 sm:p-6">
          <p className="text-sm font-bold">
            Painel em evolução
          </p>

          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            Próximos módulos
            poderão incluir
            jogadores/dataset,
            usuários, ranking,
            analytics,
            moderação e
            configurações do
            jogo.
          </p>
        </section>
      </div>
    </main>
  );
}
