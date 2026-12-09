create table public.task_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  title text not null,
  notes text,
  estimated_minutes int,
  priority smallint not null default 0,
  label_id uuid,
  subtasks jsonb not null default '[]'::jsonb,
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
  started_at timestamptz not null default now(),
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
  size_bytes bigint not null check (size_bytes <= 26214400),
  storage_path text not null,
  source text not null default 'upload' check (source in ('upload','email')),
  created_at timestamptz not null default now(),
  foreign key (task_id, user_id) references public.tasks(id, user_id) on delete cascade
);

create trigger task_templates_touch_row before update on public.task_templates
for each row execute function public.touch_row();
