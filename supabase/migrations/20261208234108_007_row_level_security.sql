alter table public.profiles enable row level security;
alter table public.user_settings enable row level security;
alter table public.lists enable row level security;
alter table public.labels enable row level security;
alter table public.recurrence_rules enable row level security;
alter table public.tasks enable row level security;
alter table public.subtasks enable row level security;
alter table public.task_templates enable row level security;
alter table public.time_entries enable row level security;
alter table public.attachments enable row level security;
alter table public.calendar_accounts enable row level security;
alter table public.calendar_secrets enable row level security;
alter table public.calendars enable row level security;
alter table public.calendar_sync_state enable row level security;
alter table public.calendar_events enable row level security;
alter table public.task_calendar_links enable row level security;
alter table public.idempotency_keys enable row level security;
alter table public.calendar_outbox enable row level security;
alter table public.inbound_email_addresses enable row level security;
alter table public.inbound_email_messages enable row level security;

create policy "profiles: owner" on public.profiles for all to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "settings: owner" on public.user_settings for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "lists: owner" on public.lists for select to authenticated
  using (user_id = (select auth.uid()));
create policy "lists: insert" on public.lists for insert to authenticated
  with check (user_id = (select auth.uid()) and not is_brain_dump);
create policy "lists: update" on public.lists for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "lists: delete" on public.lists for delete to authenticated
  using (user_id = (select auth.uid()) and not is_brain_dump);

create policy "labels: owner" on public.labels for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "recurrence_rules: owner" on public.recurrence_rules for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "tasks: owner" on public.tasks for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "subtasks: owner" on public.subtasks for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "task_templates: owner" on public.task_templates for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "time_entries: owner" on public.time_entries for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "attachments: owner" on public.attachments for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "calendar_accounts: owner" on public.calendar_accounts for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "calendars: owner" on public.calendars for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "calendar_events: owner read" on public.calendar_events for select to authenticated
  using (user_id = (select auth.uid()));

create policy "task_calendar_links: owner" on public.task_calendar_links for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
