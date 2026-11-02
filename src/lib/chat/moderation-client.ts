"use client";

import {
  z,
} from "zod";

import {
  getChatBrowserClient,
} from "@/lib/chat/browser-client";

const chatRoleSchema =
  z.enum([
    "member",
    "moderator",
    "admin",
  ]);

const moderationStateRowSchema =
  z.object({
    role:
      chatRoleSchema,
    suspended:
      z.boolean(),
    sanction_id:
      z.union([
        z.number()
          .int()
          .nonnegative(),
        z.string()
          .min(1),
      ])
      .nullable()
      .transform(
        (value) =>
          value ===
          null
            ? null
            : String(
                value,
              ),
      ),
    sanction_kind:
      z.enum([
        "kick",
        "ban",
      ])
      .nullable(),
    sanction_reason:
      z.string()
        .nullable(),
    sanction_expires_at:
      z.string()
        .datetime({
          offset:
            true,
        })
        .nullable(),
  });

const moderationStateSchema =
  z.array(
    moderationStateRowSchema,
  );

const chatPinRowSchema =
  z.object({
    message_id:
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
    pinned_at:
      z.string()
        .datetime({
          offset:
            true,
        }),
  });

const chatPinsSchema =
  z.array(
    chatPinRowSchema,
  );

const announcementSchema =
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
    title:
      z.string()
        .min(1)
        .max(80),
    body:
      z.string()
        .min(1)
        .max(500),
    level:
      z.enum([
        "info",
        "warning",
        "urgent",
      ]),
    created_at:
      z.string()
        .datetime({
          offset:
            true,
        }),
    expires_at:
      z.string()
        .datetime({
          offset:
            true,
        })
        .nullable(),
  });

const announcementsSchema =
  z.array(
    announcementSchema,
  );

const sanctionSummarySchema =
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
    userId:
      z.string()
        .uuid(),
    username:
      z.string()
        .nullable(),
    displayName:
      z.string()
        .min(1),
    kind:
      z.enum([
        "kick",
        "ban",
      ]),
    reason:
      z.string()
        .min(1),
    createdAt:
      z.string()
        .datetime({
          offset:
            true,
        }),
    expiresAt:
      z.string()
        .datetime({
          offset:
            true,
        })
        .nullable(),
  });

const blockedWordSchema =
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
    term:
      z.string()
        .min(1),
    enabled:
      z.boolean(),
    createdAt:
      z.string()
        .datetime({
          offset:
            true,
        }),
  });

const moderationLogSchema =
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
    action:
      z.string()
        .min(1),
    target_user_id:
      z.string()
        .uuid()
        .nullable(),
    message_id:
      z.union([
        z.number()
          .int()
          .nonnegative(),
        z.string()
          .min(1),
      ])
      .nullable()
      .transform(
        (value) =>
          value ===
          null
            ? null
            : String(
                value,
              ),
      ),
    details:
      z.record(
        z.string(),
        z.unknown(),
      ),
    created_at:
      z.string()
        .datetime({
          offset:
            true,
        }),
  });

const moderationSnapshotSchema =
  z.object({
    role:
      chatRoleSchema,
    activeSanctions:
      z.array(
        sanctionSummarySchema,
      ),
    blockedWords:
      z.array(
        blockedWordSchema,
      ),
    recentLog:
      z.array(
        moderationLogSchema,
      ),
  });

const idResultSchema =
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
  );

export type ChatRole =
  z.infer<
    typeof chatRoleSchema
  >;

export type ChatModerationState = {
  role: ChatRole;
  suspended: boolean;
  sanctionId:
    string | null;
  sanctionKind:
    "kick" | "ban" | null;
  sanctionReason:
    string | null;
  sanctionExpiresAt:
    string | null;
};

export type ChatPin =
  z.infer<
    typeof chatPinRowSchema
  >;

export type ChatAnnouncement =
  z.infer<
    typeof announcementSchema
  >;

export type ChatSanctionSummary =
  z.infer<
    typeof sanctionSummarySchema
  >;

export type ChatBlockedWord =
  z.infer<
    typeof blockedWordSchema
  >;

export type ChatModerationLogEntry =
  z.infer<
    typeof moderationLogSchema
  >;

export type ChatModerationSnapshot =
  z.infer<
    typeof moderationSnapshotSchema
  >;

export async function getMyChatModerationState():
  Promise<ChatModerationState> {
  const supabase =
    getChatBrowserClient();

  const {
    data,
    error,
  } =
    await supabase.rpc(
      "get_my_chat_moderation_state",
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
    moderationStateSchema.parse(
      raw,
    );

  const row =
    parsed[0];

  if (
    row ===
    undefined
  ) {
    throw new Error(
      "Estado de moderação indisponível.",
    );
  }

  return {
    role:
      row.role,
    suspended:
      row.suspended,
    sanctionId:
      row.sanction_id,
    sanctionKind:
      row.sanction_kind,
    sanctionReason:
      row.sanction_reason,
    sanctionExpiresAt:
      row.sanction_expires_at,
  };
}

export async function getChatPins():
  Promise<ChatPin[]> {
  const supabase =
    getChatBrowserClient();

  const {
    data,
    error,
  } =
    await supabase.rpc(
      "get_chat_pins",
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

  return chatPinsSchema.parse(
    raw,
  );
}

export async function getChatAnnouncements():
  Promise<ChatAnnouncement[]> {
  const supabase =
    getChatBrowserClient();

  const {
    data,
    error,
  } =
    await supabase.rpc(
      "get_chat_announcements",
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

  return announcementsSchema.parse(
    raw,
  );
}

export async function getChatModerationSnapshot():
  Promise<ChatModerationSnapshot> {
  const supabase =
    getChatBrowserClient();

  const {
    data,
    error,
  } =
    await supabase.rpc(
      "get_chat_moderation_snapshot",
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

  return moderationSnapshotSchema.parse(
    raw,
  );
}

export async function pinChatMessage(
  messageId: string,
): Promise<void> {
  const supabase =
    getChatBrowserClient();

  const {
    error,
  } =
    await supabase.rpc(
      "pin_chat_message",
      {
        p_message_id:
          messageId,
      },
    );

  if (
    error !==
    null
  ) {
    throw error;
  }
}

export async function unpinChatMessage(
  messageId: string,
): Promise<void> {
  const supabase =
    getChatBrowserClient();

  const {
    error,
  } =
    await supabase.rpc(
      "unpin_chat_message",
      {
        p_message_id:
          messageId,
      },
    );

  if (
    error !==
    null
  ) {
    throw error;
  }
}

export async function removeChatMessage({
  messageId,
  reason,
}: {
  messageId: string;
  reason: string;
}): Promise<void> {
  const supabase =
    getChatBrowserClient();

  const {
    error,
  } =
    await supabase.rpc(
      "remove_chat_message",
      {
        p_message_id:
          messageId,
        p_reason:
          reason,
      },
    );

  if (
    error !==
    null
  ) {
    throw error;
  }
}

export async function createChatAnnouncement({
  title,
  body,
  level,
  expiresAt,
}: {
  title: string;
  body: string;
  level:
    | "info"
    | "warning"
    | "urgent";
  expiresAt:
    string | null;
}): Promise<string> {
  const supabase =
    getChatBrowserClient();

  const {
    data,
    error,
  } =
    await supabase.rpc(
      "create_chat_announcement",
      {
        p_title:
          title,
        p_body:
          body,
        p_level:
          level,
        p_expires_at:
          expiresAt,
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

  return idResultSchema.parse(
    raw,
  );
}

export async function removeChatAnnouncement(
  announcementId: string,
): Promise<void> {
  const supabase =
    getChatBrowserClient();

  const {
    error,
  } =
    await supabase.rpc(
      "remove_chat_announcement",
      {
        p_announcement_id:
          announcementId,
      },
    );

  if (
    error !==
    null
  ) {
    throw error;
  }
}

export async function sanctionChatUser({
  userId,
  kind,
  reason,
  durationMinutes,
}: {
  userId: string;
  kind:
    | "kick"
    | "ban";
  reason: string;
  durationMinutes:
    number | null;
}): Promise<string> {
  const supabase =
    getChatBrowserClient();

  const {
    data,
    error,
  } =
    await supabase.rpc(
      "sanction_chat_user",
      {
        p_user_id:
          userId,
        p_kind:
          kind,
        p_reason:
          reason,
        p_duration_minutes:
          durationMinutes,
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

  return idResultSchema.parse(
    raw,
  );
}

export async function revokeChatSanction({
  sanctionId,
  reason,
}: {
  sanctionId: string;
  reason: string;
}): Promise<void> {
  const supabase =
    getChatBrowserClient();

  const {
    error,
  } =
    await supabase.rpc(
      "revoke_chat_sanction",
      {
        p_sanction_id:
          sanctionId,
        p_reason:
          reason,
      },
    );

  if (
    error !==
    null
  ) {
    throw error;
  }
}

export async function addChatBlockedWord(
  term: string,
): Promise<string> {
  const supabase =
    getChatBrowserClient();

  const {
    data,
    error,
  } =
    await supabase.rpc(
      "add_chat_blocked_word",
      {
        p_term:
          term,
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

  return idResultSchema.parse(
    raw,
  );
}

export async function removeChatBlockedWord(
  blockedWordId:
    string,
): Promise<void> {
  const supabase =
    getChatBrowserClient();

  const {
    error,
  } =
    await supabase.rpc(
      "remove_chat_blocked_word",
      {
        p_blocked_word_id:
          blockedWordId,
      },
    );

  if (
    error !==
    null
  ) {
    throw error;
  }
}
