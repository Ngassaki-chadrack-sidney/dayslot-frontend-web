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
  rrule text not null,
  at_time time,
  duration_minutes int,
  starts_on date not null,
  ends_on date,
  template_payload jsonb not null,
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
  source text not null default 'app' check (source in ('app','email','slack','notion','todoist','api','calendar')),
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
create index tasks_title_trgm on public.tasks using gin (title extensions.gin_trgm_ops);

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

create trigger lists_touch_row before update on public.lists
for each row execute function public.touch_row();
create trigger labels_touch_row before update on public.labels
for each row execute function public.touch_row();
create trigger tasks_touch_row before update on public.tasks
for each row execute function public.touch_row();
create trigger subtasks_touch_row before update on public.subtasks
for each row execute function public.touch_row();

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
