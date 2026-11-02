"use client";

import {
  createBrowserClient,
} from "@supabase/ssr";

let chatClient:
  ReturnType<
    typeof createBrowserClient
  > | null =
  null;

function getSupabaseUrl():
  string {
  const value =
    process.env
      .NEXT_PUBLIC_SUPABASE_URL;

  if (
    value ===
      undefined ||
    value.trim()
      .length ===
      0
  ) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL não configurada.",
    );
  }

  return value;
}

function getSupabasePublicKey():
  string {
  const publishableKey =
    process.env
      .NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (
    publishableKey !==
      undefined &&
    publishableKey
      .trim()
      .length >
      0
  ) {
    return publishableKey;
  }

  const anonKey =
    process.env
      .NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (
    anonKey !==
      undefined &&
    anonKey
      .trim()
      .length >
      0
  ) {
    return anonKey;
  }

  throw new Error(
    "Chave pública do Supabase não configurada.",
  );
}

export function getChatBrowserClient() {
  if (
    chatClient !==
    null
  ) {
    return chatClient;
  }

  chatClient =
    createBrowserClient(
      getSupabaseUrl(),
      getSupabasePublicKey(),
    );

  return chatClient;
}
