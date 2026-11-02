import {
  redirect,
} from "next/navigation";

export const instant =
  false;

type LoginPageProps = {
  searchParams: Promise<{
    next?: string;
  }>;
};

function getSafeNextPath(
  value:
    string | undefined,
): string | null {
  if (
    value === undefined ||
    !value.startsWith("/") ||
    value.startsWith("//")
  ) {
    return null;
  }

  return value;
}

export default async function LoginPage({
  searchParams,
}: LoginPageProps) {
  const params =
    await searchParams;

  const nextPath =
    getSafeNextPath(
      params.next,
    );

  const query =
    new URLSearchParams({
      auth:
        "login",
    });

  if (
    nextPath !==
    null
  ) {
    query.set(
      "next",
      nextPath,
    );
  }

  redirect(
    `/?${query.toString()}`,
  );
}
