"use client";

import Image from "next/image";

import {
  useActionState,
  useEffect,
  useState,
} from "react";

import {
  Button,
} from "@/components/ui/button";
import {
  removeAvatar,
  updateProfile,
} from "@/app/profile/actions";
import type {
  ProfileActionState,
} from "@/app/profile/actions";

export type ProfileClubOption = {
  id: string;
  name: string;
  crestPath:
    string | null;
};

type ProfileEditorProps = {
  username: string;
  displayName: string;
  email: string;
  avatarUrl: string | null;
  favoriteClubId: string | null;
  clubs: ProfileClubOption[];
};

const INITIAL_STATE:
  ProfileActionState = {
    status:
      "idle",
    message:
      null,
  };

const MAX_AVATAR_BYTES =
  2 * 1024 * 1024;

const ACCEPTED_AVATAR_TYPES =
  new Set([
    "image/jpeg",
    "image/png",
    "image/webp",
  ]);

function ClubBadge({
  clubName,
  crestPath,
}: {
  clubName:
    string | null;
  crestPath:
    string | null;
}) {
  const initial =
    clubName
      ?.trim()
      .charAt(0)
      .toUpperCase() ??
    "—";

  return (
    <span
      aria-hidden="true"
      className="relative grid size-8 place-items-center overflow-hidden rounded-lg border bg-background"
    >
      {crestPath !==
      null ? (
        <Image
          src={
            crestPath
          }
          alt=""
          width={
            24
          }
          height={
            24
          }
          className="size-6 object-contain"
        />
      ) : (
        <span className="text-[10px] font-black text-muted-foreground">
          {
            initial
          }
        </span>
      )}
    </span>
  );
}

export function ProfileEditor({
  username,
  displayName,
  email,
  avatarUrl,
  favoriteClubId,
  clubs,
}: ProfileEditorProps) {
  const [
    editing,
    setEditing,
  ] =
    useState(
      false,
    );

  const [
    avatarPreview,
    setAvatarPreview,
  ] =
    useState<
      string | null
    >(
      null,
    );

  const [
    avatarError,
    setAvatarError,
  ] =
    useState<
      string | null
    >(
      null,
    );

  const [
    state,
    formAction,
    isPending,
  ] =
    useActionState(
      updateProfile,
      INITIAL_STATE,
    );

  const selectedClub =
    clubs.find(
      (club) =>
        club.id ===
        favoriteClubId,
    ) ??
    null;

  useEffect(
    () => {
      return () => {
        if (
          avatarPreview !==
          null
        ) {
          URL.revokeObjectURL(
            avatarPreview,
          );
        }
      };
    },
    [
      avatarPreview,
    ],
  );

  function clearAvatarPreview():
    void {
    if (
      avatarPreview !==
      null
    ) {
      URL.revokeObjectURL(
        avatarPreview,
      );
    }

    setAvatarPreview(
      null,
    );
  }

  function handleAvatarChange(
    file:
      File | null,
  ): boolean {
    clearAvatarPreview();
    setAvatarError(
      null,
    );

    if (
      file ===
      null
    ) {
      return true;
    }

    if (
      file.size >
      MAX_AVATAR_BYTES
    ) {
      setAvatarError(
        "A imagem selecionada ultrapassa o limite de 2 MB. Comprima ou escolha uma imagem menor.",
      );

      return false;
    }

    if (
      !ACCEPTED_AVATAR_TYPES.has(
        file.type,
      )
    ) {
      setAvatarError(
        "Formato não aceito. Use uma imagem JPG, PNG ou WebP.",
      );

      return false;
    }

    setAvatarPreview(
      URL.createObjectURL(
        file,
      ),
    );

    return true;
  }

  const displayedAvatar =
    avatarPreview ??
    avatarUrl;

  return (
    <section className="overflow-hidden rounded-3xl border bg-background shadow-sm">
      <div className="border-b p-5 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="relative shrink-0">
            <div className="grid size-24 place-items-center overflow-hidden rounded-full border-4 border-background bg-muted text-2xl font-black shadow-lg ring-1 ring-border">
              {displayedAvatar !==
              null ? (
                <span
                  aria-label={`Foto de ${displayName}`}
                  className="size-full bg-cover bg-center bg-no-repeat"
                  style={{
                    backgroundImage:
                      `url("${displayedAvatar}")`,
                  }}
                />
              ) : (
                displayName
                  .charAt(0)
                  .toUpperCase()
              )}
            </div>

            <div className="absolute -bottom-1 -right-1 rounded-xl border bg-background p-1 shadow-md">
              <ClubBadge
                clubName={
                  selectedClub
                    ?.name ??
                  null
                }
                crestPath={
                  selectedClub
                    ?.crestPath ??
                  null
                }
              />
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-600 dark:text-emerald-400">
              Seu perfil
            </p>

            <h1 className="mt-1 truncate text-3xl font-black tracking-[-0.04em]">
              {
                displayName
              }
            </h1>

            <p className="mt-1 text-sm text-muted-foreground">
              @
              {
                username
              }
              {" · "}
              {
                email
              }
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border bg-muted/30 px-3 py-1.5 text-xs font-semibold">
                <ClubBadge
                  clubName={
                    selectedClub
                      ?.name ??
                    null
                  }
                  crestPath={
                    selectedClub
                      ?.crestPath ??
                    null
                  }
                />

                {selectedClub
                  ?.name ??
                  "Sem clube do coração"}
              </span>
            </div>
          </div>

          <Button
            type="button"
            variant={
              editing
                ? "outline"
                : "default"
            }
            onClick={() =>
              setEditing(
                (value) =>
                  !value,
              )
            }
          >
            {editing
              ? "Cancelar"
              : "Editar perfil"}
          </Button>
        </div>
      </div>

      {editing && (
        <form
          action={
            formAction
          }
          className="grid gap-5 p-5 sm:p-6 lg:grid-cols-2"
        >
          <div className="space-y-4">
            <div>
              <label
                htmlFor="profile-display-name"
                className="text-sm font-semibold"
              >
                Nome exibido
              </label>

              <input
                id="profile-display-name"
                name="displayName"
                type="text"
                defaultValue={
                  displayName
                }
                maxLength={
                  60
                }
                disabled={
                  isPending
                }
                className="mt-2 h-11 w-full rounded-xl border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring disabled:opacity-60"
              />
            </div>

            <div>
              <label
                htmlFor="profile-username"
                className="text-sm font-semibold"
              >
                Nome de jogador
              </label>

              <input
                id="profile-username"
                name="username"
                type="text"
                defaultValue={
                  username
                }
                minLength={
                  3
                }
                maxLength={
                  24
                }
                pattern="[a-zA-Z0-9_]+"
                required
                disabled={
                  isPending
                }
                className="mt-2 h-11 w-full rounded-xl border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring disabled:opacity-60"
              />

              <p className="mt-1.5 text-xs text-muted-foreground">
                3–24 caracteres, usando letras, números e _.
              </p>
            </div>

            <div>
              <label
                htmlFor="profile-favorite-club"
                className="text-sm font-semibold"
              >
                Clube do coração
              </label>

              <select
                id="profile-favorite-club"
                name="favoriteClubId"
                defaultValue={
                  favoriteClubId ??
                  ""
                }
                disabled={
                  isPending
                }
                className="mt-2 h-11 w-full rounded-xl border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring disabled:opacity-60"
              >
                <option value="">
                  Nenhum
                </option>

                {clubs.map(
                  (club) => (
                    <option
                      key={
                        club.id
                      }
                      value={
                        club.id
                      }
                    >
                      {
                        club.name
                      }
                    </option>
                  ),
                )}
              </select>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="profile-avatar"
                className="text-sm font-semibold"
              >
                Foto de perfil
              </label>

              <input
                id="profile-avatar"
                name="avatar"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={
                  isPending
                }
                onChange={
                  (event) => {
                    const input =
                      event.currentTarget;

                    const file =
                      input.files?.[0] ??
                      null;

                    const accepted =
                      handleAvatarChange(
                        file,
                      );

                    if (
                      !accepted
                    ) {
                      input.value =
                        "";
                    }
                  }
                }
                className="mt-2 block w-full rounded-xl border bg-background p-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-muted file:px-3 file:py-2 file:text-xs file:font-semibold disabled:opacity-60"
              />

              <p className="mt-1.5 text-xs text-muted-foreground">
                JPG, PNG ou WebP. Máximo de 2 MB.
              </p>

              {avatarError !==
                null && (
                <div
                  role="alert"
                  className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm font-medium text-amber-700 dark:text-amber-300"
                >
                  {
                    avatarError
                  }
                </div>
              )}
            </div>

            <div className="rounded-2xl border bg-muted/20 p-4">
              <p className="text-sm font-semibold">
                E-mail da conta
              </p>

              <p className="mt-1 break-all text-sm text-muted-foreground">
                {
                  email
                }
              </p>

              <p className="mt-2 text-xs text-muted-foreground">
                A alteração de e-mail ficará em uma etapa separada para preservar o fluxo de confirmação do Supabase Auth.
              </p>
            </div>

            {avatarUrl !==
              null && (
              <button
                type="button"
                onClick={() => {
                  void removeAvatar();
                }}
                className="text-sm font-semibold text-destructive underline underline-offset-4"
              >
                Remover foto atual
              </button>
            )}
          </div>

          {state.message !==
            null && (
            <div
              role={
                state.status ===
                "error"
                  ? "alert"
                  : "status"
              }
              className={
                state.status ===
                "error"
                  ? "rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive lg:col-span-2"
                  : "rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-400 lg:col-span-2"
              }
            >
              {
                state.message
              }
            </div>
          )}

          <div className="flex justify-end lg:col-span-2">
            <Button
              type="submit"
              disabled={
                isPending
              }
            >
              {isPending
                ? "Salvando..."
                : "Salvar alterações"}
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
