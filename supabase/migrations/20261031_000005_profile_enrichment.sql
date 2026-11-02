alter table public.profiles
  add column if not exists avatar_path text,
  add column if not exists favorite_club_id text;

alter table public.profiles
  drop constraint if exists profiles_avatar_path_length_check;

alter table public.profiles
  add constraint profiles_avatar_path_length_check
    check (
      avatar_path is null
      or char_length(avatar_path) <= 300
    );

alter table public.profiles
  drop constraint if exists profiles_favorite_club_id_length_check;

alter table public.profiles
  add constraint profiles_favorite_club_id_length_check
    check (
      favorite_club_id is null
      or char_length(favorite_club_id) <= 160
    );

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'avatars',
  'avatars',
  true,
  2097152,
  array[
    'image/jpeg',
    'image/png',
    'image/webp'
  ]
)
on conflict (id)
do update set
  public =
    excluded.public,
  file_size_limit =
    excluded.file_size_limit,
  allowed_mime_types =
    excluded.allowed_mime_types;

drop policy if exists "avatars_public_read"
  on storage.objects;

create policy "avatars_public_read"
  on storage.objects
  for select
  using (
    bucket_id = 'avatars'
  );

drop policy if exists "avatars_insert_own"
  on storage.objects;

create policy "avatars_insert_own"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (
      storage.foldername(name)
    )[1] = auth.uid()::text
  );

drop policy if exists "avatars_update_own"
  on storage.objects;

create policy "avatars_update_own"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (
      storage.foldername(name)
    )[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'avatars'
    and (
      storage.foldername(name)
    )[1] = auth.uid()::text
  );

drop policy if exists "avatars_delete_own"
  on storage.objects;

create policy "avatars_delete_own"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (
      storage.foldername(name)
    )[1] = auth.uid()::text
  );

create or replace function public.update_my_profile(
  p_username text,
  p_display_name text,
  p_avatar_path text,
  p_favorite_club_id text
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid;
  v_username text;
  v_display_name text;
  v_avatar_path text;
  v_favorite_club_id text;
begin
  v_user_id :=
    auth.uid();

  if v_user_id is null then
    raise exception
      'authentication required';
  end if;

  v_username :=
    lower(
      btrim(
        coalesce(
          p_username,
          ''
        )
      )
    );

  v_display_name :=
    nullif(
      btrim(
        coalesce(
          p_display_name,
          ''
        )
      ),
      ''
    );

  v_avatar_path :=
    nullif(
      btrim(
        coalesce(
          p_avatar_path,
          ''
        )
      ),
      ''
    );

  v_favorite_club_id :=
    nullif(
      btrim(
        coalesce(
          p_favorite_club_id,
          ''
        )
      ),
      ''
    );

  if v_username !~
    '^[a-z0-9_]{3,24}$' then
    raise exception
      'invalid username';
  end if;

  if (
    v_display_name is not null
    and char_length(
      v_display_name
    ) > 60
  ) then
    raise exception
      'display name too long';
  end if;

  if (
    v_avatar_path is not null
    and v_avatar_path not like
      v_user_id::text || '/%'
  ) then
    raise exception
      'invalid avatar path';
  end if;

  update public.profiles
  set
    username =
      v_username,
    display_name =
      v_display_name,
    avatar_path =
      v_avatar_path,
    favorite_club_id =
      v_favorite_club_id
  where id =
    v_user_id;

  if not found then
    raise exception
      'profile not found';
  end if;
end;
$$;

revoke all
  on function public.update_my_profile(
    text,
    text,
    text,
    text
  )
  from public;

grant execute
  on function public.update_my_profile(
    text,
    text,
    text,
    text
  )
  to authenticated;
