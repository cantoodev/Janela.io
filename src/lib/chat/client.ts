"use client";

import {
  z,
} from "zod";

import {
  getChatBrowserClient,
} from "@/lib/chat/browser-client";

const chatAccessRowSchema =
  z.object({
    can_send:
      z.boolean(),
    daily_date:
      z.string()
        .min(1),
  });

const chatAccessSchema =
  z.array(
    chatAccessRowSchema,
  );

const chatMessageRowSchema =
  z.object({
    id:
      z.union([
        z.number()
          .int()
          .nonnegative(),
        z.string()
          .min(1),
      ])
      .transform(
        (value) =>
          String(
            value,
          ),
      ),
    user_id:
      z.string()
        .uuid(),
    username:
      z.string()
        .nullable(),
    display_name:
      z.string()
        .min(1),
    avatar_path:
      z.string()
        .nullable(),
    favorite_club_id:
      z.string()
        .nullable(),
    body:
      z.string()
        .min(1)
        .max(280),
    created_at:
      z.string()
        .datetime({
          offset:
            true,
        }),
  });

const chatMessagesSchema =
  z.array(
    chatMessageRowSchema,
  );

const sendMessageSchema =
  z.union([
    z.number()
      .int()
      .nonnegative(),
    z.string()
      .min(1),
  ]);

export type ChatMessage =
  z.infer<
    typeof chatMessageRowSchema
  >;

export type ChatAccess = {
  canSend: boolean;
  dailyDate: string;
};

export async function getChatAccess():
  Promise<ChatAccess> {
  const supabase =
    getChatBrowserClient();

  const {
    data,
    error,
  } =
    await supabase.rpc(
      "get_chat_access",
    );

  if (
    error !==
    null
  ) {
    throw error;
  }

  const raw:
    unknown =
    data;

  const parsed =
    chatAccessSchema.parse(
      raw,
    );

  const row =
    parsed[0];

  if (
    row ===
    undefined
  ) {
    throw new Error(
      "Estado do chat indisponível.",
    );
  }

  return {
    canSend:
      row.can_send,
    dailyDate:
      row.daily_date,
  };
}

export async function getChatMessages():
  Promise<ChatMessage[]> {
  const supabase =
    getChatBrowserClient();

  const {
    data,
    error,
  } =
    await supabase.rpc(
      "get_chat_messages",
      {
        p_limit:
          80,
        p_before:
          null,
      },
    );

  if (
    error !==
    null
  ) {
    throw error;
  }

  const raw:
    unknown =
    data;

  return chatMessagesSchema.parse(
    raw,
  );
}

export async function sendChatMessage(
  body: string,
): Promise<string> {
  const supabase =
    getChatBrowserClient();

  const {
    data,
    error,
  } =
    await supabase.rpc(
      "send_chat_message",
      {
        p_body:
          body,
      },
    );

  if (
    error !==
    null
  ) {
    throw error;
  }

  const raw:
    unknown =
    data;

  const parsed =
    sendMessageSchema.parse(
      raw,
    );

  return String(
    parsed,
  );
}
