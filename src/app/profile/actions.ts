"use server";

import {
  revalidatePath,
} from "next/cache";
import {
  z,
} from "zod";

import playersData from "@/data/players.json";
import {
  playersSchema,
} from "@/lib/game/schema";
import {
  createClient,
} from "@/lib/supabase/server";

export type ProfileActionState = {
  status:
    | "idle"
    | "success"
    | "error";
  message:
    string | null;
};

const profileSchema =
  z.object({
    username:
      z.string()
        .trim()
        .toLowerCase()
        .regex(
          /^[a-z0-9_]{3,24}$/,
          "Use de 3 a 24 caracteres: letras, números e _.",
        ),
    displayName:
      z.string()
        .trim()
        .max(
          60,
          "O nome exibido deve ter no máximo 60 caracteres.",
        ),
    favoriteClubId:
      z.string()
        .trim()
        .max(
          160,
        ),
  });

const players =
  playersSchema.parse(
    playersData,
  );

const validClubIds =
  new Set(
    players.flatMap(
      (player) =>
        player.career.map(
          (stop) =>
            stop.clubId,
        ),
    ),
  );

const ACCEPTED_AVATAR_TYPES =
  new Set([
    "image/jpeg",
    "image/png",
    "image/webp",
  ]);

const MAX_AVATAR_BYTES =
  2 * 1024 * 1024;

function errorState(
  message: string,
): ProfileActionState {
  return {
    status:
      "error",
    message,
  };
}

function getAvatarExtension(
  contentType: string,
): string | null {
  if (
    contentType ===
    "image/jpeg"
  ) {
    return "jpg";
  }

  if (
    contentType ===
    "image/png"
  ) {
    return "png";
  }

  if (
    contentType ===
    "image/webp"
  ) {
    return "webp";
  }

  return null;
}

export async function updateProfile(
  _previousState:
    ProfileActionState,
  formData:
    FormData,
): Promise<ProfileActionState> {
  const parsed =
    profileSchema.safeParse({
      username:
        formData.get(
          "username",
        ),
      displayName:
        formData.get(
          "displayName",
        ),
      favoriteClubId:
        formData.get(
          "favoriteClubId",
        ),
    });

  if (
    !parsed.success
  ) {
    return errorState(
      parsed.error
        .issues[0]
        ?.message ??
        "Dados do perfil inválidos.",
    );
  }

  if (
    parsed.data
      .favoriteClubId !==
      "" &&
    !validClubIds.has(
      parsed.data
        .favoriteClubId,
    )
  ) {
    return errorState(
      "Clube do coração inválido.",
    );
  }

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
    return errorState(
      "Sua sessão expirou. Entre novamente.",
    );
  }

  const {
    data:
      currentProfile,
    error:
      profileError,
  } =
    await supabase
      .from(
        "profiles",
      )
      .select(
        "avatar_path",
      )
      .eq(
        "id",
        user.id,
      )
      .maybeSingle();

  if (
    profileError !==
    null
  ) {
    return errorState(
      "Não foi possível carregar o perfil atual.",
    );
  }

  let avatarPath =
    currentProfile
      ?.avatar_path ??
    null;

  const avatar =
    formData.get(
      "avatar",
    );

  if (
    avatar instanceof File &&
    avatar.size > 0
  ) {
    if (
      avatar.size >
      MAX_AVATAR_BYTES
    ) {
      return errorState(
        "A foto deve ter no máximo 2 MB.",
      );
    }

    if (
      !ACCEPTED_AVATAR_TYPES.has(
        avatar.type,
      )
    ) {
      return errorState(
        "Use uma imagem JPG, PNG ou WebP.",
      );
    }

    const extension =
      getAvatarExtension(
        avatar.type,
      );

    if (
      extension ===
      null
    ) {
      return errorState(
        "Formato de imagem inválido.",
      );
    }

    const nextAvatarPath =
      `${user.id}/avatar.${extension}`;

    let bytes:
      ArrayBuffer;

    try {
      bytes =
        await avatar
          .arrayBuffer();
    } catch {
      return errorState(
        "Não foi possível ler a imagem selecionada.",
      );
    }

    try {
      const {
        error:
          uploadError,
      } =
        await supabase
          .storage
          .from(
            "avatars",
          )
          .upload(
            nextAvatarPath,
            bytes,
            {
              contentType:
                avatar.type,
              upsert:
                true,
              cacheControl:
                "3600",
            },
          );

      if (
        uploadError !==
        null
      ) {
        return errorState(
          "Não foi possível enviar sua foto.",
        );
      }
    } catch {
      return errorState(
        "Não foi possível enviar sua foto. Verifique sua conexão e tente novamente.",
      );
    }

    if (
      avatarPath !==
        null &&
      avatarPath !==
        nextAvatarPath
    ) {
      try {
        await supabase
          .storage
          .from(
            "avatars",
          )
          .remove([
            avatarPath,
          ]);
      } catch {
        // A nova imagem já foi salva.
        // A limpeza do arquivo anterior não deve bloquear a atualização do perfil.
      }
    }

    avatarPath =
      nextAvatarPath;
  }

  const {
    error:
      updateError,
  } =
    await supabase.rpc(
      "update_my_profile",
      {
        p_username:
          parsed.data
            .username,
        p_display_name:
          parsed.data
            .displayName ===
            ""
            ? null
            : parsed.data
                .displayName,
        p_avatar_path:
          avatarPath,
        p_favorite_club_id:
          parsed.data
            .favoriteClubId ===
            ""
            ? null
            : parsed.data
                .favoriteClubId,
      },
    );

  if (
    updateError !==
    null
  ) {
    if (
      updateError.code ===
        "23505" ||
      updateError.message
        .toLowerCase()
        .includes(
          "unique",
        )
    ) {
      return errorState(
        "Esse nome de jogador já está em uso.",
      );
    }

    return errorState(
      "Não foi possível salvar as alterações.",
    );
  }

  revalidatePath(
    "/profile",
  );
  revalidatePath(
    "/play",
  );
  revalidatePath(
    "/explore",
  );
  revalidatePath(
    "/ranking",
  );

  return {
    status:
      "success",
    message:
      "Perfil atualizado com sucesso.",
  };
}

export async function removeAvatar():
  Promise<ProfileActionState> {
  const supabase =
    await createClient();

  const {
    data: {
      user,
    },
  } =
    await supabase.auth
      .getUser();

  if (
    user ===
    null
  ) {
    return errorState(
      "Sua sessão expirou. Entre novamente.",
    );
  }

  const {
    data:
      profile,
    error:
      profileError,
  } =
    await supabase
      .from(
        "profiles",
      )
      .select(
        "username, display_name, favorite_club_id, avatar_path",
      )
      .eq(
        "id",
        user.id,
      )
      .maybeSingle();

  if (
    profileError !==
      null ||
    profile ===
      null
  ) {
    return errorState(
      "Não foi possível carregar seu perfil.",
    );
  }

  if (
    profile.avatar_path !==
    null
  ) {
    try {
      const {
        error:
          removeError,
      } =
        await supabase
          .storage
          .from(
            "avatars",
          )
          .remove([
            profile.avatar_path,
          ]);

      if (
        removeError !==
        null
      ) {
        return errorState(
          "Não foi possível remover sua foto.",
        );
      }
    } catch {
      return errorState(
        "Não foi possível remover sua foto. Verifique sua conexão e tente novamente.",
      );
    }
  }

  const {
    error:
      updateError,
  } =
    await supabase.rpc(
      "update_my_profile",
      {
        p_username:
          profile.username,
        p_display_name:
          profile.display_name,
        p_avatar_path:
          null,
        p_favorite_club_id:
          profile.favorite_club_id,
      },
    );

  if (
    updateError !==
    null
  ) {
    return errorState(
      "Não foi possível remover sua foto.",
    );
  }

  revalidatePath(
    "/profile",
  );
  revalidatePath(
    "/play",
  );
  revalidatePath(
    "/explore",
  );
  revalidatePath(
    "/ranking",
  );

  return {
    status:
      "success",
    message:
      "Foto removida.",
  };
}
