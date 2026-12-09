create table public.calendar_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  provider text not null check (provider in ('google','caldav','ics')),
  external_account text not null,
  status text not null default 'active' check (status in ('active','needs_reauth','error')),
  last_synced_at timestamptz,
  created_at timestamptz not null default now(),
  unique (id, user_id)
);

create table public.calendar_secrets (
  account_id uuid primary key references public.calendar_accounts(id) on delete cascade,
  vault_secret_id uuid not null
);

create table public.calendars (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  account_id uuid not null,
  external_id text not null,
  name text not null,
  color text,
  visible boolean not null default true,
  write_back boolean not null default false,
  foreign key (account_id, user_id) references public.calendar_accounts(id, user_id) on delete cascade,
  unique (account_id, external_id),
  unique (id, user_id)
);

create table public.calendar_sync_state (
  calendar_id uuid primary key references public.calendars(id) on delete cascade,
  sync_token text,
  channel_id text,
  channel_resource_id text,
  channel_expires_at timestamptz
);

create table public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  calendar_id uuid not null,
  external_id text not null,
  title text,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  all_day boolean not null default false,
  status text not null default 'confirmed',
  response_status text,
  html_link text,
  etag text,
  updated_at timestamptz not null default now(),
  foreign key (calendar_id, user_id) references public.calendars(id, user_id) on delete cascade,
  unique (calendar_id, external_id)
);
create index calendar_events_range on public.calendar_events(user_id, starts_at, ends_at);

create table public.task_calendar_links (
  task_id uuid primary key,
  user_id uuid not null,
  calendar_id uuid not null,
  external_event_id text not null,
  etag text,
  foreign key (task_id, user_id) references public.tasks(id, user_id) on delete cascade,
  foreign key (calendar_id, user_id) references public.calendars(id, user_id) on delete cascade
);
