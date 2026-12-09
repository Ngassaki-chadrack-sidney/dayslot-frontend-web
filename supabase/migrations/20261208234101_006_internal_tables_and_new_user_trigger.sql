create table public.idempotency_keys (
  key text primary key,
  user_id uuid references public.profiles(id) on delete cascade,
  response jsonb,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '24 hours')
);
create index idempotency_keys_expires on public.idempotency_keys(expires_at);

create table public.calendar_outbox (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  task_id uuid,
  operation text not null check (operation in ('upsert','delete')),
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending','processing','done','failed')),
  attempts int not null default 0,
  last_error text,
  created_at timestamptz not null default now(),
  processed_at timestamptz
);
create index calendar_outbox_pending on public.calendar_outbox(status, created_at)
  where status in ('pending','processing');

create table public.inbound_email_addresses (
  user_id uuid not null references public.profiles(id) on delete cascade,
  token text not null,
  target text not null default 'braindump' check (target in ('braindump','today')),
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  primary key (user_id, target),
  unique (token)
);

create table public.inbound_email_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  address_token text,
  from_email text,
  subject text,
  raw_storage_path text,
  task_id uuid,
  status text not null default 'received' check (status in ('received','processed','rejected','error')),
  error text,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name) values (new.id, new.raw_user_meta_data->>'full_name');
  insert into public.user_settings (user_id) values (new.id);
  insert into public.lists (user_id, name, is_brain_dump, position) values (new.id, 'Brain dump', true, 'a0');
  return new;
end $$;

create trigger on_auth_user_created
after insert on auth.users for each row execute function public.handle_new_user();
