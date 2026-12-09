# BACKEND 2/3 — Données : schéma SQL, RLS et fonctions

> Point de départ pour `supabase/migrations/`. À découper en plusieurs fichiers de migration (un par intention). Le SQL est un **squelette fiable mais à tester** : lance-le avec `supabase db reset` et les tests pgTAP (§9) avant de t'y fier.

## 1. Conventions

| Sujet             | Règle                                                                                                               |
| ----------------- | ------------------------------------------------------------------------------------------------------------------- |
| Utilisateurs      | `auth.users` (géré par Supabase). Tout est rattaché via `user_id uuid references auth.users`                        |
| Identifiants      | `uuid` (défaut `gen_random_uuid()`), **générables côté client** pour créer hors-ligne                               |
| Dates « jour »    | `date` (jour calendaire de l'utilisateur, sans fuseau)                                                              |
| Heures de timebox | `timestamptz` (UTC) + `profiles.timezone` (IANA)                                                                    |
| Ordre des cartes  | `position text` **COLLATE "C"** (indexation fractionnaire calculée **côté client** avec `fractional-indexing`)      |
| Suppression       | Soft delete (`deleted_at`) sur les tables synchronisées                                                             |
| Concurrence       | `version int` + `updated_at`, tous deux gérés par trigger                                                           |
| Intégrité         | **Clés étrangères composites `(id, user_id)`** : une tâche ne peut pas pointer vers la liste d'un autre utilisateur |
| Sécurité          | **RLS activée sur toutes les tables du schéma `public`**, policies explicites                                       |
| Perf RLS          | Écrire `(select auth.uid())` (et non `auth.uid()`) dans les policies pour que Postgres évalue une seule fois        |

## 2. Base : profils et réglages

```sql
create extension if not exists pg_trgm;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  timezone text not null default 'UTC',
  locale text not null default 'fr',
  last_rollover_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_settings (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  theme text not null default 'system' check (theme in ('system','light','dark')),
  start_page text not null default 'none' check (start_page in ('none','today','timebox','braindump')),
  week_start smallint not null default 1 check (week_start in (0,1)),
  time_format text not null default '24h' check (time_format in ('12h','24h')),
  hide_weekends boolean not null default false,
  first_visible_hour smallint not null default 6,
  snap_minutes smallint not null default 15 check (snap_minutes in (5,10,15,30,60)),
  hide_declined_events boolean not null default true,
  new_task_position text not null default 'bottom' check (new_task_position in ('top','bottom')),
  move_completed_to_bottom boolean not null default true,
  complete_parent_on_all_subtasks boolean not null default true,
  fill_actual_from_estimate boolean not null default true,
  default_estimated_minutes int,
  detect_label_in_title boolean not null default true,
  rollover_enabled boolean not null default true,
  rollover_position text not null default 'top' check (rollover_position in ('top','bottom')),
  rollover_recurring boolean not null default false,
  workday_threshold_minutes int,
  workday_excluded_label_ids uuid[] not null default '{}',
  lists_display text not null default 'single' check (lists_display in ('single','all')),
  card_density text not null default 'compact' check (card_density in ('compact','full')),
  power_features jsonb not null default '{}'::jsonb,   -- {pomodoro, templates, dueDates, priority, attachments, analytics, emailForwarding, dailyPlanning}
  pomodoro jsonb not null default '{"focusMin":25,"breakMin":5}'::jsonb,
  notifications jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
```

### Trigger commun `updated_at` + `version`

```sql
create or replace function public.touch_row() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  new.version := coalesce(old.version, 0) + 1;   -- ignoré sur les tables sans colonne version (voir variante)
  return new;
end $$;
```

> Pour les tables **sans** colonne `version` (profiles, user_settings), créer `touch_updated_at()` qui ne met à jour que `updated_at`.

### Trigger de création d'utilisateur

```sql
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
```

## 3. Listes, labels, tâches

```sql
create table public.lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  emoji text,
  is_brain_dump boolean not null default false,
  position text not null collate "C",
  deleted_at timestamptz,
  version int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);
create unique index lists_one_brain_dump on public.lists(user_id) where is_brain_dump;
create index lists_user_pos on public.lists(user_id, position) where deleted_at is null;

create table public.labels (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  color text not null default 'gray',
  deleted_at timestamptz,
  version int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);
create unique index labels_unique_name on public.labels(user_id, lower(name)) where deleted_at is null;

create table public.recurrence_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  rrule text not null,                       -- RFC 5545, ex. 'FREQ=WEEKLY;BYDAY=MO,WE'
  at_time time,                              -- "à une heure précise" => auto-timebox
  duration_minutes int,
  starts_on date not null,
  ends_on date,
  template_payload jsonb not null,           -- titre, notes, label, estimé, priorité, sous-tâches
  materialized_until date,
  stopped_at timestamptz,
  created_at timestamptz not null default now(),
  unique (id, user_id)
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  list_id uuid,
  origin_list_id uuid,
  label_id uuid,
  title text not null check (char_length(title) between 1 and 500),
  notes text check (char_length(notes) <= 100000),
  priority smallint not null default 0 check (priority between 0 and 3),
  estimated_minutes int check (estimated_minutes between 0 and 1440),
  actual_seconds int not null default 0 check (actual_seconds >= 0),
  scheduled_date date,
  scheduled_start timestamptz,
  scheduled_duration_minutes int check (scheduled_duration_minutes between 1 and 1440),
  due_at timestamptz,
  position text not null collate "C",
  completed_at timestamptz,
  recurrence_rule_id uuid,
  recurrence_instance_date date,
  source text not null default 'app' check (source in ('app','email','slack','notion','todoist','api')),
  source_ref text,
  deleted_at timestamptz,
  version int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tasks_list_fk  foreign key (list_id, user_id)  references public.lists(id, user_id) on delete set null (list_id),
  constraint tasks_label_fk foreign key (label_id, user_id) references public.labels(id, user_id) on delete set null (label_id),
  constraint tasks_rule_fk  foreign key (recurrence_rule_id, user_id) references public.recurrence_rules(id, user_id) on delete set null (recurrence_rule_id),
  constraint tasks_time_needs_day check (scheduled_start is null or scheduled_date is not null),
  unique (id, user_id)
);

create index tasks_kanban on public.tasks(user_id, scheduled_date, position) where deleted_at is null and scheduled_date is not null;
create index tasks_in_list on public.tasks(user_id, list_id, position) where deleted_at is null and scheduled_date is null;
create index tasks_due on public.tasks(user_id, due_at) where due_at is not null and completed_at is null and deleted_at is null;
create index tasks_completed on public.tasks(user_id, completed_at) where completed_at is not null;
create unique index tasks_recurrence_unique on public.tasks(recurrence_rule_id, recurrence_instance_date) where recurrence_rule_id is not null and deleted_at is null;
create index tasks_title_trgm on public.tasks using gin (title gin_trgm_ops);
```

> `on delete set null (colonne)` exige PostgreSQL 15+ (Supabase l'a). Si ta version ne l'accepte pas, retirer la liste de colonnes et gérer via trigger.

**Règle de localisation d'une tâche** (une tâche est à un seul endroit à l'écran) :

| Cas                         | `list_id`                                             | `scheduled_date` | `scheduled_start` |
| --------------------------- | ----------------------------------------------------- | ---------------- | ----------------- |
| Dans une liste / Brain dump | renseigné                                             | `null`           | `null`            |
| Sur un jour du Kanban       | `null` (liste d'origine gardée dans `origin_list_id`) | renseigné        | `null`            |
| Timeboxée                   | idem                                                  | renseigné        | renseigné         |

Timebox → Kanban : `scheduled_start := null` seulement.

```sql
create table public.subtasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  task_id uuid not null,
  title text not null check (char_length(title) between 1 and 500),
  completed_at timestamptz,
  position text not null collate "C",
  deleted_at timestamptz,
  version int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (task_id, user_id) references public.tasks(id, user_id) on delete cascade
);
create index subtasks_task on public.subtasks(task_id, position) where deleted_at is null;
```

## 4. Templates, timer, pièces jointes

```sql
create table public.task_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  title text not null,
  notes text,
  estimated_minutes int,
  priority smallint not null default 0,
  label_id uuid,
  subtasks jsonb not null default '[]'::jsonb,   -- [{title}, ...] (pas de récurrence ni de PJ dans un template)
  position text not null collate "C",
  deleted_at timestamptz,
  version int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (label_id, user_id) references public.labels(id, user_id) on delete set null (label_id)
);

create table public.time_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  task_id uuid not null,
  kind text not null check (kind in ('timer','pomodoro_focus','pomodoro_break')),
  started_at timestamptz not null default now(),   -- source de vérité du chrono
  ended_at timestamptz,
  planned_seconds int,
  foreign key (task_id, user_id) references public.tasks(id, user_id) on delete cascade
);
create unique index one_active_timer on public.time_entries(user_id) where ended_at is null;

create table public.attachments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  task_id uuid not null,
  file_name text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes <= 26214400),   -- 25 Mo
  storage_path text not null,                                   -- '<user_id>/<task_id>/<uuid>-<nom>'
  source text not null default 'upload' check (source in ('upload','email')),
  created_at timestamptz not null default now(),
  foreign key (task_id, user_id) references public.tasks(id, user_id) on delete cascade
);
```

## 5. Calendriers (détail dans `../calendar/CALENDARS.md`)

```sql
create table public.calendar_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  provider text not null check (provider in ('google','caldav','ics')),
  external_account text not null,                  -- email Google, Apple ID, URL ICS
  status text not null default 'active' check (status in ('active','needs_reauth','error')),
  last_synced_at timestamptz,
  created_at timestamptz not null default now(),
  unique (id, user_id)
);

-- SECRETS : jamais lisibles par un client. RLS activée SANS aucune policy => service_role uniquement.
create table public.calendar_secrets (
  account_id uuid primary key references public.calendar_accounts(id) on delete cascade,
  vault_secret_id uuid not null                    -- référence au secret chiffré dans Supabase Vault
);
alter table public.calendar_secrets enable row level security;

create table public.calendars (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  account_id uuid not null,
  external_id text not null,
  name text not null,
  color text,
  visible boolean not null default true,
  write_back boolean not null default false,       -- écrire les tâches timeboxées dans ce calendrier
  foreign key (account_id, user_id) references public.calendar_accounts(id, user_id) on delete cascade,
  unique (account_id, external_id),
  unique (id, user_id)
);

-- État de sync (jeton incrémental, canal de notification) : service_role uniquement
create table public.calendar_sync_state (
  calendar_id uuid primary key references public.calendars(id) on delete cascade,
  sync_token text,
  channel_id text,
  channel_resource_id text,
  channel_expires_at timestamptz
);
alter table public.calendar_sync_state enable row level security;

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
  response_status text,                            -- accepted / declined / tentative / needsAction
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
```

## 6. Row Level Security

Modèle à répéter pour **chaque** table possédée (`lists, labels, tasks, subtasks, recurrence_rules, task_templates, time_entries, attachments, calendar_accounts, calendars, calendar_events, task_calendar_links`) :

```sql
alter table public.tasks enable row level security;

create policy "tasks: owner" on public.tasks
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
```

Cas particuliers :

```sql
-- profils / réglages : la clé est id / user_id
create policy "profiles: owner" on public.profiles for all to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "settings: owner" on public.user_settings for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Brain dump : non supprimable, non renommable
create policy "lists: owner" on public.lists for select to authenticated
  using (user_id = (select auth.uid()));
create policy "lists: insert" on public.lists for insert to authenticated
  with check (user_id = (select auth.uid()) and not is_brain_dump);
create policy "lists: update" on public.lists for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "lists: delete" on public.lists for delete to authenticated
  using (user_id = (select auth.uid()) and not is_brain_dump);

create or replace function public.protect_brain_dump() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.is_brain_dump and (new.name is distinct from old.name or new.emoji is distinct from old.emoji
      or new.is_brain_dump is distinct from old.is_brain_dump or new.deleted_at is not null) then
    raise exception 'Le Brain dump ne peut pas être modifié ni supprimé';
  end if;
  return new;
end $$;
create trigger lists_protect_brain_dump before update on public.lists
for each row execute function public.protect_brain_dump();
```

Tables **sans policy pour les clients** (service_role uniquement) : `calendar_secrets`, `calendar_sync_state`, `idempotency_keys`, `inbound_email_*`.
Les clients ne doivent **jamais** pouvoir écrire `calendar_events` (cache alimenté par l'Edge Function) : donner seulement `select`.

> Règle d'or : une table `public` sans RLS est **publique via l'API**. Ajouter un test CI qui échoue si une table du schéma `public` n'a pas `relrowsecurity = true`.

## 7. Fonctions SQL (RPC)

Toutes en `security invoker` (la RLS de l'appelant s'applique) sauf mention contraire, avec `set search_path = ''`.

```sql
-- Compléter une tâche : remplit le temps réel depuis l'estimé si vide et si le réglage est actif
create or replace function public.complete_task(p_task_id uuid) returns public.tasks
language plpgsql security invoker set search_path = '' as $$
declare s public.user_settings; t public.tasks;
begin
  select * into s from public.user_settings where user_id = (select auth.uid());
  update public.tasks set
    completed_at = now(),
    actual_seconds = case when actual_seconds = 0 and coalesce(s.fill_actual_from_estimate, true)
                          and estimated_minutes is not null then estimated_minutes * 60 else actual_seconds end
  where id = p_task_id and deleted_at is null
  returning * into t;
  if not found then raise exception 'task_not_found' using errcode = 'P0002'; end if;
  return t;
end $$;

-- Timer : un seul chrono actif par utilisateur ; l'arrêt cumule dans actual_seconds
create or replace function public.start_timer(p_task_id uuid, p_kind text default 'timer', p_planned_seconds int default null)
returns public.time_entries language plpgsql security invoker set search_path = '' as $$
declare e public.time_entries;
begin
  perform public.stop_timer();   -- arrête un éventuel chrono en cours
  insert into public.time_entries(user_id, task_id, kind, planned_seconds)
  values ((select auth.uid()), p_task_id, p_kind, p_planned_seconds) returning * into e;
  return e;
end $$;

create or replace function public.stop_timer() returns public.time_entries
language plpgsql security invoker set search_path = '' as $$
declare e public.time_entries;
begin
  update public.time_entries set ended_at = now()
  where user_id = (select auth.uid()) and ended_at is null returning * into e;
  if found and e.kind in ('timer','pomodoro_focus') then
    update public.tasks set actual_seconds = actual_seconds + extract(epoch from (e.ended_at - e.started_at))::int
    where id = e.task_id;
  end if;
  return e;
end $$;
```

À écrire sur le même modèle :

| Fonction                                                                                               | Rôle                                                                                                                                                          |
| ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `instantiate_template(p_template_id, p_date, p_start, p_position)`                                     | Crée la tâche + sous-tâches depuis un template (cible d'un drop)                                                                                              |
| `update_incomplete_recurrences(p_task_id)`                                                             | « Mettre à jour toutes les incomplètes » : recopie les champs de la tâche sur les instances non terminées de la série                                         |
| `stop_recurrence(p_rule_id)` / `delete_recurrence(p_rule_id)`                                          | « Stop repeating » / « Delete all instances »                                                                                                                 |
| `bulk_update_tasks(p_ids uuid[], p_patch jsonb)`                                                       | Actions groupées (max 200)                                                                                                                                    |
| `apply_rollover(p_user_id uuid, p_local_date date, p_moves jsonb)`                                     | `security definer`, **réservée à service_role** : applique les déplacements calculés par l'Edge Function et met `last_rollover_date` — atomique et idempotent |
| `users_due_for_rollover()`                                                                             | `security definer`, service_role : utilisateurs dont `(now() at time zone timezone)::date <> last_rollover_date` et `rollover_enabled`                        |
| `analytics_time_by_label(p_from, p_to)` / `analytics_est_vs_actual(...)` / `analytics_braindump_age()` | Agrégats pour l'écran Analytics                                                                                                                               |
| `search_tasks(p_q text)`                                                                               | Recherche (titre, notes, sous-tâches) avec `pg_trgm`                                                                                                          |

**Pourquoi le rollover passe par une Edge Function** : les nouvelles positions (« en haut/en bas ») se calculent avec la lib `fractional-indexing` (TypeScript) ; les recalculer en SQL dupliquerait l'algorithme. L'Edge Function calcule, la fonction SQL applique en une transaction.

Règles du rollover (à reproduire à l'identique) : minuit **local** ; tâches planifiées, **non terminées**, **hors Brain dump**, en retard d'**au plus 14 jours** ; récurrentes seulement si `rollover_recurring` ; idempotent via `last_rollover_date`.

## 8. Storage et Realtime

```sql
-- Bucket privé, 25 Mo max par fichier
insert into storage.buckets (id, name, public, file_size_limit)
values ('attachments', 'attachments', false, 26214400)
on conflict (id) do nothing;

create policy "attachments: owner read" on storage.objects for select to authenticated
  using (bucket_id = 'attachments' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "attachments: owner write" on storage.objects for insert to authenticated
  with check (bucket_id = 'attachments' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "attachments: owner delete" on storage.objects for delete to authenticated
  using (bucket_id = 'attachments' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Realtime
alter publication supabase_realtime add table
  public.tasks, public.lists, public.labels, public.subtasks, public.time_entries, public.calendar_events;
```

Téléchargement : **URLs signées courtes** (`createSignedUrl`), jamais de bucket public.

## 9. Tests (pgTAP) — obligatoires

```sql
begin;
select plan(3);
-- Deux utilisateurs A et B créés dans le seed ; on se place en tant que A
select set_config('request.jwt.claims', '{"sub":"<uuid-A>","role":"authenticated"}', true);
set local role authenticated;

select is((select count(*)::int from public.tasks where user_id = '<uuid-B>'), 0, 'A ne voit pas les tâches de B');
select throws_ok($$ insert into public.tasks(user_id,title,position) values ('<uuid-B>','x','a0') $$, '42501', null, 'A ne peut pas écrire pour B');
select throws_ok($$ delete from public.lists where is_brain_dump $$, null, null, 'Brain dump non supprimable');
select * from finish();
rollback;
```

À couvrir aussi : FK composites (tâche → liste d'un autre user refusée), `calendar_secrets` illisible, `complete_task` sur la tâche d'un autre → erreur, un seul timer actif, `apply_rollover` refusé à `authenticated`, test « toute table `public` a la RLS ».

## 10. Types et client

```bash
supabase gen types typescript --local > packages/supabase/src/database.types.ts
```

Tout le code client utilise ces types (`createClient<Database>()`). Régénérer à chaque migration (CI : échec si le fichier n'est pas à jour).
