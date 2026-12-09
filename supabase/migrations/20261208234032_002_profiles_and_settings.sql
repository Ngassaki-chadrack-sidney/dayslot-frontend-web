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
  power_features jsonb not null default '{}'::jsonb,
  pomodoro jsonb not null default '{"focusMin":25,"breakMin":5}'::jsonb,
  notifications jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create trigger profiles_touch_updated_at
before update on public.profiles
for each row execute function public.touch_updated_at();

create trigger user_settings_touch_updated_at
before update on public.user_settings
for each row execute function public.touch_updated_at();
