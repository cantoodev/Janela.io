import {
  NextResponse,
} from "next/server";
import {
  z,
} from "zod";

import {
  createClient,
} from "@/lib/supabase/server";

const requestSchema =
  z.object({
    runId:
      z.string()
        .uuid(),
  });

const publishedRowSchema =
  z.object({
    score:
      z.number()
        .int()
        .min(0)
        .max(2250),
    won:
      z.boolean(),
    attempts_used:
      z.number()
        .int()
        .min(1)
        .max(6),
    streak:
      z.number()
        .int()
        .min(0),
  });

export async function POST(
  request: Request,
) {
  const supabase =
    await createClient();

  const {
    data: {
      user,
    },
    error:
      userError,
  } =
    await supabase.auth
      .getUser();

  if (
    userError !==
      null ||
    user ===
      null
  ) {
    return NextResponse.json(
      {
        error:
          "Sessão inválida.",
      },
      {
        status:
          401,
      },
    );
  }

  const body:
    unknown =
    await request
      .json()
      .catch(
        () =>
          null,
      );

  const parsedBody =
    requestSchema.safeParse(
      body,
    );

  if (
    !parsedBody.success
  ) {
    return NextResponse.json(
      {
        error:
          "Identificador da partida inválido.",
      },
      {
        status:
          400,
      },
    );
  }

  const {
    data,
    error,
  } =
    await supabase.rpc(
      "publish_daily_rank_score",
      {
        p_run_id:
          parsedBody.data
            .runId,
      },
    );

  if (
    error !==
    null
  ) {
    return NextResponse.json(
      {
        error:
          error.message,
      },
      {
        status:
          422,
      },
    );
  }

  const firstRow =
    Array.isArray(
      data,
    )
      ? data[0]
      : null;

  const parsedRow =
    publishedRowSchema.safeParse(
      firstRow,
    );

  if (
    !parsedRow.success
  ) {
    return NextResponse.json(
      {
        error:
          "O servidor não retornou um resultado de ranking válido.",
      },
      {
        status:
          500,
      },
    );
  }

  return NextResponse.json(
    {
      score:
        parsedRow.data
          .score,
      won:
        parsedRow.data
          .won,
      attemptsUsed:
        parsedRow.data
          .attempts_used,
      streak:
        parsedRow.data
          .streak,
    },
  );
}
