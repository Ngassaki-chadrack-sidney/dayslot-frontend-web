create unique index if not exists calendar_accounts_identity_key
  on public.calendar_accounts (user_id, provider, external_account);

alter table public.task_calendar_links
  add column if not exists payload_hash text,
  add column if not exists last_synced_at timestamptz;

create or replace function public.calendar_store_secret(p_account_id uuid, p_payload jsonb)
returns void
language plpgsql
security definer
set search_path = public, vault
as $$
declare
  v_secret_id uuid;
begin
  select vault_secret_id into v_secret_id
  from public.calendar_secrets
  where account_id = p_account_id;

  if v_secret_id is null then
    v_secret_id := vault.create_secret(
      p_payload::text,
      'calendar:' || p_account_id::text,
      'Calendar OAuth tokens'
    );
    insert into public.calendar_secrets (account_id, vault_secret_id)
    values (p_account_id, v_secret_id);
  else
    perform vault.update_secret(v_secret_id, p_payload::text);
  end if;
end;
$$;

create or replace function public.calendar_read_secret(p_account_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, vault
as $$
declare
  v_payload text;
begin
  select ds.decrypted_secret
  into v_payload
  from public.calendar_secrets cs
  join vault.decrypted_secrets ds on ds.id = cs.vault_secret_id
  where cs.account_id = p_account_id;

  if v_payload is null then
    return null;
  end if;

  return v_payload::jsonb;
end;
$$;

create or replace function public.calendar_delete_secret(p_account_id uuid)
returns void
language plpgsql
security definer
set search_path = public, vault
as $$
declare
  v_secret_id uuid;
begin
  select vault_secret_id into v_secret_id
  from public.calendar_secrets
  where account_id = p_account_id;

  if v_secret_id is not null then
    delete from vault.secrets where id = v_secret_id;
  end if;

  delete from public.calendar_secrets where account_id = p_account_id;
end;
$$;

revoke all on function public.calendar_store_secret(uuid, jsonb) from public, anon, authenticated;
revoke all on function public.calendar_read_secret(uuid) from public, anon, authenticated;
revoke all on function public.calendar_delete_secret(uuid) from public, anon, authenticated;
grant execute on function public.calendar_store_secret(uuid, jsonb) to service_role;
grant execute on function public.calendar_read_secret(uuid) to service_role;
grant execute on function public.calendar_delete_secret(uuid) to service_role;
