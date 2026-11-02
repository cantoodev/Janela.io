"use server";

import {
  z,
} from "zod";

import {
  APP_URL,
} from "@/config/app";
import {
  createClient,
} from "@/lib/supabase/server";

export type HomeAuthResult = {
  status:
    | "success"
    | "error";
  message:
    string;
  next:
    | "ready"
    | "onboarding"
    | "none";
};

const loginSchema =
  z.object({
    email:
      z.string()
        .trim()
        .min(1),
    password:
      z.string()
        .min(1),
  });

const registerSchema =
  z.object({
    firstName:
      z.string()
        .trim()
        .min(1)
        .max(50),
    lastName:
      z.string()
        .trim()
        .min(1)
        .max(80),
    email:
      z.string()
        .trim()
        .min(1),
    password:
      z.string()
        .min(8),
    confirmPassword:
      z.string()
        .min(8),
  });

function errorResult(
  message: string,
): HomeAuthResult {
  return {
    status:
      "error",
    message,
    next:
      "none",
  };
}

export async function loginFromHome(
  formData: FormData,
): Promise<HomeAuthResult> {
  const parsed =
    loginSchema.safeParse({
      email:
        formData.get(
          "email",
        ),
      password:
        formData.get(
          "password",
        ),
    });

  if (!parsed.success) {
    return errorResult(
      "E-mail ou senha inválidos.",
    );
  }

  const supabase =
    await createClient();

  const {
    data,
    error,
  } =
    await supabase.auth
      .signInWithPassword({
        email:
          parsed.data.email,
        password:
          parsed.data.password,
      });

  if (
    error !== null ||
    data.user === null
  ) {
    return errorResult(
      "E-mail ou senha inválidos.",
    );
  }

  const {
    data: profile,
    error:
      profileError,
  } =
    await supabase
      .from(
        "profiles",
      )
      .select(
        "username",
      )
      .eq(
        "id",
        data.user.id,
      )
      .maybeSingle();

  if (
    profileError !==
    null
  ) {
    return errorResult(
      "Não foi possível carregar seu perfil.",
    );
  }

  if (
    profile?.username ===
      null ||
    profile?.username ===
      undefined ||
    profile.username
      .trim()
      .length ===
      0
  ) {
    return {
      status:
        "success",
      message:
        "Login realizado.",
      next:
        "onboarding",
    };
  }

  return {
    status:
      "success",
    message:
      "Login realizado com sucesso.",
    next:
      "ready",
  };
}

export async function registerFromHome(
  formData: FormData,
): Promise<HomeAuthResult> {
  const parsed =
    registerSchema.safeParse({
      firstName:
        formData.get(
          "firstName",
        ),
      lastName:
        formData.get(
          "lastName",
        ),
      email:
        formData.get(
          "email",
        ),
      password:
        formData.get(
          "password",
        ),
      confirmPassword:
        formData.get(
          "confirmPassword",
        ),
    });

  if (!parsed.success) {
    return errorResult(
      "Dados de cadastro inválidos.",
    );
  }

  if (
    parsed.data.password !==
    parsed.data
      .confirmPassword
  ) {
    return errorResult(
      "As senhas não coincidem.",
    );
  }

  const supabase =
    await createClient();

  const {
    data,
    error,
  } =
    await supabase.auth
      .signUp({
        email:
          parsed.data.email
            .toLowerCase(),
        password:
          parsed.data
            .password,
        options: {
          emailRedirectTo:
            `${APP_URL}/auth/callback`,
          data: {
            first_name:
              parsed.data
                .firstName,
            last_name:
              parsed.data
                .lastName,
          },
        },
      });

  if (
    error !==
    null
  ) {
    return errorResult(
      error.message,
    );
  }

  if (
    data.session !==
    null
  ) {
    return {
      status:
        "success",
      message:
        "Conta criada com sucesso.",
      next:
        "onboarding",
    };
  }

  return {
    status:
      "success",
    message:
      "Confira seu e-mail para confirmar a conta.",
    next:
      "none",
  };
}
