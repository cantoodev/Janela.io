import "server-only";

import {
  createClient,
  type SupabaseClient,
} from "@supabase/supabase-js";

let adminClient:
  SupabaseClient | null =
  null;

export function createAdminClient():
  SupabaseClient {
  if (
    adminClient !==
    null
  ) {
    return adminClient;
  }

  const url =
    process.env
      .NEXT_PUBLIC_SUPABASE_URL;

  const secretKey =
    process.env
      .SUPABASE_SECRET_KEY;

  if (
    url ===
      undefined ||
    url.trim() ===
      ""
  ) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL não configurada.",
    );
  }

  if (
    secretKey ===
      undefined ||
    secretKey.trim() ===
      ""
  ) {
    throw new Error(
      "SUPABASE_SECRET_KEY não configurada.",
    );
  }

  adminClient =
    createClient(
      url,
      secretKey,
      {
        auth: {
          persistSession:
            false,
          autoRefreshToken:
            false,
          detectSessionInUrl:
            false,
        },
      },
    );

  return adminClient;
}
