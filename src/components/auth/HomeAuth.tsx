"use client";

import type {
  FormEvent,
  ReactNode,
} from "react";
import {
  createContext,
  useContext,
  useMemo,
  useState,
} from "react";
import {
  useRouter,
} from "next/navigation";

import {
  Button,
} from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  loginFromHome,
  registerFromHome,
} from "@/lib/auth/home-actions";

type AuthMode =
  | "login"
  | "register";

type HomeAuthContextValue = {
  openAuth:
    (
      mode: AuthMode,
      nextPath?: string,
    ) => void;
};

const HomeAuthContext =
  createContext<
    HomeAuthContextValue | null
  >(
    null,
  );

function normalizeNextPath(
  value:
    string | null | undefined,
): string | null {
  if (
    value === undefined ||
    value === null ||
    !value.startsWith("/") ||
    value.startsWith("//")
  ) {
    return null;
  }

  return value;
}

type HomeAuthProviderProps = {
  initialMode:
    AuthMode | null;
  initialNextPath:
    string | null;
  children:
    ReactNode;
};

export function HomeAuthProvider({
  initialMode,
  initialNextPath,
  children,
}: HomeAuthProviderProps) {
  const router =
    useRouter();

  const [
    mode,
    setMode,
  ] =
    useState<AuthMode>(
      initialMode ??
        "login",
    );

  const [
    open,
    setOpen,
  ] =
    useState(
      initialMode !==
        null,
    );

  const [
    nextPath,
    setNextPath,
  ] =
    useState<
      string | null
    >(
      normalizeNextPath(
        initialNextPath,
      ),
    );

  const [
    formKey,
    setFormKey,
  ] =
    useState(
      0,
    );

  function openAuth(
    nextMode:
      AuthMode,
    next:
      string | undefined =
        undefined,
  ): void {
    setMode(
      nextMode,
    );
    setNextPath(
      normalizeNextPath(
        next,
      ),
    );
    setFormKey(
      (value) =>
        value + 1,
    );
    setOpen(
      true,
    );
  }

  function closeAuth():
    void {
    setOpen(
      false,
    );
    setNextPath(
      null,
    );

    if (
      initialMode !==
      null
    ) {
      router.replace(
        "/",
      );
    }
  }

  function switchMode(
    nextMode:
      AuthMode,
  ): void {
    setMode(
      nextMode,
    );
    setFormKey(
      (value) =>
        value + 1,
    );
  }

  const contextValue =
    useMemo<
      HomeAuthContextValue
    >(
      () => ({
        openAuth,
      }),
      [],
    );

  return (
    <HomeAuthContext.Provider
      value={
        contextValue
      }
    >
      {children}

      <Dialog
        open={
          open
        }
        onOpenChange={
          (nextOpen) => {
            if (
              nextOpen
            ) {
              setOpen(
                true,
              );

              return;
            }

            closeAuth();
          }
        }
      >
        <DialogContent className="dark max-h-[calc(100dvh-2rem)] overflow-y-auto border-border bg-background text-foreground shadow-2xl sm:max-w-md">
          {mode ===
            "login" ? (
            <LoginForm
              key={`login-${formKey}`}
              nextPath={
                nextPath
              }
              onRegister={() =>
                switchMode(
                  "register",
                )
              }
            />
          ) : (
            <RegisterForm
              key={`register-${formKey}`}
              onClose={
                closeAuth
              }
              onLogin={() =>
                switchMode(
                  "login",
                )
              }
            />
          )}
        </DialogContent>
      </Dialog>
    </HomeAuthContext.Provider>
  );
}

type HomeAuthButtonProps = {
  mode:
    AuthMode;
  nextPath?:
    string;
  className?:
    string;
  children:
    ReactNode;
};

export function HomeAuthButton({
  mode,
  nextPath,
  className,
  children,
}: HomeAuthButtonProps) {
  const context =
    useContext(
      HomeAuthContext,
    );

  if (
    context ===
    null
  ) {
    throw new Error(
      "HomeAuthButton deve estar dentro de HomeAuthProvider.",
    );
  }

  return (
    <button
      type="button"
      onClick={() =>
        context.openAuth(
          mode,
          nextPath,
        )
      }
      className={
        className
      }
    >
      {children}
    </button>
  );
}

type LoginFormProps = {
  nextPath:
    string | null;
  onRegister:
    () => void;
};

function LoginForm({
  nextPath,
  onRegister,
}: LoginFormProps) {
  const router =
    useRouter();

  const [
    isSubmitting,
    setIsSubmitting,
  ] =
    useState(
      false,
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

  async function handleSubmit(
    event:
      FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();

    if (
      isSubmitting
    ) {
      return;
    }

    setIsSubmitting(
      true,
    );
    setErrorMessage(
      null,
    );

    const formData =
      new FormData(
        event.currentTarget,
      );

    try {
      const result =
        await loginFromHome(
          formData,
        );

      if (
        result.status ===
        "error"
      ) {
        setErrorMessage(
          result.message,
        );

        return;
      }

      if (
        result.next ===
        "onboarding"
      ) {
        router.push(
          "/onboarding",
        );

        return;
      }

      router.push(
        nextPath ??
          "/play",
      );
    } finally {
      setIsSubmitting(
        false,
      );
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle className="text-2xl">
          Entrar
        </DialogTitle>

        <DialogDescription>
          Entre na sua conta para continuar sua trajetória.
        </DialogDescription>
      </DialogHeader>

      {errorMessage !==
        null && (
        <div
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          {
            errorMessage
          }
        </div>
      )}

      <form
        onSubmit={
          handleSubmit
        }
        className="flex flex-col gap-4"
      >
        <div className="flex flex-col gap-2">
          <label
            htmlFor="home-login-email"
            className="text-sm font-medium"
          >
            E-mail
          </label>

          <input
            id="home-login-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            autoFocus
            disabled={
              isSubmitting
            }
            className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-60"
          />
        </div>

        <div className="flex flex-col gap-2">
          <label
            htmlFor="home-login-password"
            className="text-sm font-medium"
          >
            Senha
          </label>

          <input
            id="home-login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            disabled={
              isSubmitting
            }
            className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-60"
          />
        </div>

        <Button
          type="submit"
          disabled={
            isSubmitting
          }
          className="w-full"
        >
          {isSubmitting
            ? "Entrando..."
            : "Entrar"}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        Ainda não tem conta?{" "}
        <button
          type="button"
          onClick={
            onRegister
          }
          className="font-medium text-foreground underline underline-offset-4"
        >
          Criar conta
        </button>
      </p>
    </>
  );
}

type RegisterFormProps = {
  onClose:
    () => void;
  onLogin:
    () => void;
};

function RegisterForm({
  onClose,
  onLogin,
}: RegisterFormProps) {
  const router =
    useRouter();

  const [
    isSubmitting,
    setIsSubmitting,
  ] =
    useState(
      false,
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
    successMessage,
    setSuccessMessage,
  ] =
    useState<
      string | null
    >(
      null,
    );

  async function handleSubmit(
    event:
      FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();

    if (
      isSubmitting
    ) {
      return;
    }

    setIsSubmitting(
      true,
    );
    setErrorMessage(
      null,
    );
    setSuccessMessage(
      null,
    );

    const formData =
      new FormData(
        event.currentTarget,
      );

    try {
      const result =
        await registerFromHome(
          formData,
        );

      if (
        result.status ===
        "error"
      ) {
        setErrorMessage(
          result.message,
        );

        return;
      }

      if (
        result.next ===
        "onboarding"
      ) {
        router.push(
          "/onboarding",
        );

        return;
      }

      setSuccessMessage(
        result.message,
      );
    } finally {
      setIsSubmitting(
        false,
      );
    }
  }

  if (
    successMessage !==
    null
  ) {
    return (
      <>
        <DialogHeader>
          <DialogTitle className="text-2xl">
            Confira seu e-mail
          </DialogTitle>

          <DialogDescription>
            Sua conta foi criada. Confirme o endereço de e-mail para concluir o cadastro.
          </DialogDescription>
        </DialogHeader>

        <div
          role="status"
          className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-300"
        >
          {
            successMessage
          }
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <Button
            type="button"
            variant="outline"
            onClick={
              onClose
            }
          >
            Fechar
          </Button>

          <Button
            type="button"
            onClick={
              onLogin
            }
          >
            Já confirmei, entrar
          </Button>
        </div>
      </>
    );
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle className="text-2xl">
          Criar conta
        </DialogTitle>

        <DialogDescription>
          Crie sua conta sem sair da página inicial.
        </DialogDescription>
      </DialogHeader>

      {errorMessage !==
        null && (
        <div
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          {
            errorMessage
          }
        </div>
      )}

      <form
        onSubmit={
          handleSubmit
        }
        className="flex flex-col gap-4"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <label
              htmlFor="home-register-first-name"
              className="text-sm font-medium"
            >
              Nome
            </label>

            <input
              id="home-register-first-name"
              name="firstName"
              type="text"
              autoComplete="given-name"
              maxLength={
                50
              }
              required
              autoFocus
              disabled={
                isSubmitting
              }
              className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-60"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label
              htmlFor="home-register-last-name"
              className="text-sm font-medium"
            >
              Sobrenome
            </label>

            <input
              id="home-register-last-name"
              name="lastName"
              type="text"
              autoComplete="family-name"
              maxLength={
                80
              }
              required
              disabled={
                isSubmitting
              }
              className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-60"
            />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <label
            htmlFor="home-register-email"
            className="text-sm font-medium"
          >
            E-mail
          </label>

          <input
            id="home-register-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            disabled={
              isSubmitting
            }
            className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-60"
          />
        </div>

        <div className="flex flex-col gap-2">
          <label
            htmlFor="home-register-password"
            className="text-sm font-medium"
          >
            Senha
          </label>

          <input
            id="home-register-password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={
              8
            }
            required
            disabled={
              isSubmitting
            }
            className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-60"
          />

          <p className="text-xs text-muted-foreground">
            Use pelo menos 8 caracteres.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <label
            htmlFor="home-register-confirm-password"
            className="text-sm font-medium"
          >
            Confirmar senha
          </label>

          <input
            id="home-register-confirm-password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            minLength={
              8
            }
            required
            disabled={
              isSubmitting
            }
            className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-60"
          />
        </div>

        <Button
          type="submit"
          disabled={
            isSubmitting
          }
          className="w-full"
        >
          {isSubmitting
            ? "Criando conta..."
            : "Criar conta"}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        Já tem uma conta?{" "}
        <button
          type="button"
          onClick={
            onLogin
          }
          className="font-medium text-foreground underline underline-offset-4"
        >
          Entrar
        </button>
      </p>
    </>
  );
}
