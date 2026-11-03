begin;

alter table public.push_subscriptions
  drop constraint if exists push_subscriptions_endpoint_provider_check;

alter table public.push_subscriptions
  add constraint push_subscriptions_endpoint_provider_check
  check (
    lower(btrim(endpoint)) ~ '^https://fcm\.googleapis\.com(:443)?/'
    or lower(btrim(endpoint)) ~ '^https://android\.googleapis\.com(:443)?/'
    or lower(btrim(endpoint)) ~ '^https://updates\.push\.services\.mozilla\.com(:443)?/'
    or lower(btrim(endpoint)) ~ '^https://push\.services\.mozilla\.com(:443)?/'
    or lower(btrim(endpoint)) ~ '^https://([a-z0-9-]+\.)*push\.apple\.com(:443)?/'
    or lower(btrim(endpoint)) ~ '^https://([a-z0-9-]+\.)*notify\.windows\.com(:443)?/'
  ) not valid;

create or replace function public.protect_push_subscription_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE'
    and new.user_id is distinct from old.user_id
  then
    raise exception using
      errcode = '42501',
      message = 'push_subscription_owner_change_forbidden';
  end if;

  if tg_op = 'INSERT' then
    perform pg_catalog.pg_advisory_xact_lock(
      pg_catalog.hashtextextended(
        'janela:push-subscription:' || new.user_id::text,
        0
      )
    );

    if (
      select count(*)
      from public.push_subscriptions as ps
      where ps.user_id = new.user_id
    ) >= 10 then
      raise exception using
        errcode = 'P0001',
        message = 'push_subscription_limit_exceeded';
    end if;
  end if;

  return new;
end;
$$;

revoke all
  on function public.protect_push_subscription_write()
  from public, anon, authenticated;

drop trigger if exists protect_push_subscription_write
  on public.push_subscriptions;

create trigger protect_push_subscription_write
before insert or update of user_id
on public.push_subscriptions
for each row
execute function public.protect_push_subscription_write();

create or replace function public.rate_limit_push_campaign_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  rate_window interval;
begin
  if new.created_by is null then
    return new;
  end if;

  if new.kind = 'admin' then
    rate_window := interval '15 seconds';
  elsif new.kind = 'test' then
    rate_window := interval '2 seconds';
  else
    return new;
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(
      'janela:push-campaign:' || new.created_by::text || ':' || new.kind,
      0
    )
  );

  if exists (
    select 1
    from public.push_campaigns as pc
    where pc.created_by = new.created_by
      and pc.kind = new.kind
      and pc.created_at > pg_catalog.now() - rate_window
  ) then
    raise exception using
      errcode = 'P0001',
      message = 'push_campaign_rate_limit_exceeded';
  end if;

  return new;
end;
$$;

revoke all
  on function public.rate_limit_push_campaign_insert()
  from public, anon, authenticated;

drop trigger if exists rate_limit_push_campaign_insert
  on public.push_campaigns;

create trigger rate_limit_push_campaign_insert
before insert
on public.push_campaigns
for each row
execute function public.rate_limit_push_campaign_insert();

commit;
