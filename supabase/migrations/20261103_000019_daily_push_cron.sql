create extension if not exists pg_net
with
  schema extensions;

create extension if not exists pg_cron;

do $$
begin
  if not exists (
    select
      1
    from vault.decrypted_secrets
    where name =
      'janela_push_base_url'
  ) then
    raise exception
      'Vault secret janela_push_base_url is missing';
  end if;

  if not exists (
    select
      1
    from vault.decrypted_secrets
    where name =
      'janela_push_cron_secret'
  ) then
    raise exception
      'Vault secret janela_push_cron_secret is missing';
  end if;
end;
$$;

select cron.schedule(
  'janela-daily-push',
  '5 * * * *',
  $cron$
    select net.http_post(
      url :=
        rtrim(
          (
            select
              decrypted_secret
            from vault.decrypted_secrets
            where name =
              'janela_push_base_url'
            limit 1
          ),
          '/'
        )
        || '/api/push/daily',
      headers :=
        jsonb_build_object(
          'Content-Type',
          'application/json',
          'Authorization',
          'Bearer '
          || (
            select
              decrypted_secret
            from vault.decrypted_secrets
            where name =
              'janela_push_cron_secret'
            limit 1
          )
        ),
      body :=
        jsonb_build_object(
          'source',
          'supabase-cron',
          'requested_at',
          now()
        ),
      timeout_milliseconds :=
        30000
    ) as request_id;
  $cron$
);
