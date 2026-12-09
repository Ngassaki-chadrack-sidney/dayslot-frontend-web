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

create or replace function public.start_timer(p_task_id uuid, p_kind text default 'timer', p_planned_seconds int default null)
returns public.time_entries language plpgsql security invoker set search_path = '' as $$
declare e public.time_entries;
begin
  perform public.stop_timer();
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
    where id = e.task_id and user_id = (select auth.uid());
  end if;
  return e;
end $$;

create or replace function public.instantiate_template(
  p_template_id uuid,
  p_date date default null,
  p_start timestamptz default null,
  p_position text default 'a0'
) returns public.tasks
language plpgsql security invoker set search_path = '' as $$
declare
  tpl public.task_templates;
  t public.tasks;
  elem jsonb;
  i int := 0;
begin
  select * into tpl from public.task_templates
   where id = p_template_id and deleted_at is null and user_id = (select auth.uid());
  if not found then raise exception 'template_not_found' using errcode = 'P0002'; end if;

  insert into public.tasks (user_id, list_id, label_id, title, notes, priority, estimated_minutes,
                            scheduled_date, scheduled_start, scheduled_duration_minutes, position, source)
  values ((select auth.uid()), null, tpl.label_id, tpl.title, tpl.notes, tpl.priority, tpl.estimated_minutes,
          p_date, p_start,
          case when p_start is not null then tpl.estimated_minutes else null end,
          coalesce(nullif(p_position, ''), 'a0'), 'app')
  returning * into t;

  for elem in select * from jsonb_array_elements(coalesce(tpl.subtasks, '[]'::jsonb))
  loop
    insert into public.subtasks (user_id, task_id, title, position)
    values ((select auth.uid()), t.id, elem->>'title', 'a' || lpad(i::text, 4, '0'));
    i := i + 1;
  end loop;

  return t;
end $$;

create or replace function public.update_incomplete_recurrences(p_task_id uuid) returns int
language plpgsql security invoker set search_path = '' as $$
declare t public.tasks; n int;
begin
  select * into t from public.tasks
   where id = p_task_id and deleted_at is null and user_id = (select auth.uid());
  if not found then raise exception 'task_not_found' using errcode = 'P0002'; end if;
  if t.recurrence_rule_id is null then return 0; end if;
  update public.tasks
     set title = t.title,
         notes = t.notes,
         priority = t.priority,
         estimated_minutes = t.estimated_minutes,
         label_id = t.label_id,
         scheduled_duration_minutes = t.scheduled_duration_minutes
   where recurrence_rule_id = t.recurrence_rule_id
     and user_id = (select auth.uid())
     and id <> t.id
     and completed_at is null
     and deleted_at is null;
  get diagnostics n = row_count;
  return n;
end $$;

create or replace function public.stop_recurrence(p_rule_id uuid) returns void
language plpgsql security invoker set search_path = '' as $$
declare tz text; local_today date;
begin
  select coalesce(p.timezone, 'UTC') into tz from public.profiles p where p.id = (select auth.uid());
  local_today := (now() at time zone coalesce(tz, 'UTC'))::date;
  update public.recurrence_rules set stopped_at = now()
   where id = p_rule_id and user_id = (select auth.uid());
  update public.tasks set deleted_at = now()
   where recurrence_rule_id = p_rule_id
     and user_id = (select auth.uid())
     and completed_at is null
     and deleted_at is null
     and (scheduled_date is null or scheduled_date >= local_today);
end $$;

create or replace function public.delete_recurrence(p_rule_id uuid) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  update public.recurrence_rules set stopped_at = now()
   where id = p_rule_id and user_id = (select auth.uid());
  update public.tasks set deleted_at = now()
   where recurrence_rule_id = p_rule_id
     and user_id = (select auth.uid())
     and deleted_at is null;
end $$;

create or replace function public.bulk_update_tasks(p_ids uuid[], p_patch jsonb) returns int
language plpgsql security invoker set search_path = '' as $$
declare n int; ids uuid[];
begin
  ids := p_ids[1:200];
  update public.tasks t set
    title = case when p_patch ? 'title' then p_patch->>'title' else t.title end,
    notes = case when p_patch ? 'notes' then p_patch->>'notes' else t.notes end,
    priority = case when p_patch ? 'priority' then (p_patch->>'priority')::smallint else t.priority end,
    estimated_minutes = case when p_patch ? 'estimated_minutes' then (p_patch->>'estimated_minutes')::int else t.estimated_minutes end,
    list_id = case when p_patch ? 'list_id' then (p_patch->>'list_id')::uuid else t.list_id end,
    label_id = case when p_patch ? 'label_id' then (p_patch->>'label_id')::uuid else t.label_id end,
    scheduled_date = case when p_patch ? 'scheduled_date' then (p_patch->>'scheduled_date')::date else t.scheduled_date end,
    scheduled_start = case when p_patch ? 'scheduled_start' then (p_patch->>'scheduled_start')::timestamptz else t.scheduled_start end,
    due_at = case when p_patch ? 'due_at' then (p_patch->>'due_at')::timestamptz else t.due_at end,
    completed_at = case when p_patch ? 'completed_at' then (p_patch->>'completed_at')::timestamptz else t.completed_at end,
    position = case when p_patch ? 'position' then p_patch->>'position' else t.position end
  where t.id = any(ids) and t.user_id = (select auth.uid()) and t.deleted_at is null;
  get diagnostics n = row_count;
  return n;
end $$;

create or replace function public.apply_rollover(p_user_id uuid, p_local_date date, p_moves jsonb) returns int
language plpgsql security definer set search_path = '' as $$
declare last_date date; m jsonb; n int := 0;
begin
  select last_rollover_date into last_date from public.profiles where id = p_user_id;
  if last_date is not null and last_date >= p_local_date then return 0; end if;

  for m in select * from jsonb_array_elements(coalesce(p_moves, '[]'::jsonb))
  loop
    update public.tasks
       set scheduled_date = coalesce((m->>'scheduled_date')::date, scheduled_date),
           position = coalesce(m->>'position', position)
     where id = (m->>'task_id')::uuid
       and user_id = p_user_id
       and deleted_at is null;
    n := n + 1;
  end loop;

  update public.profiles set last_rollover_date = p_local_date where id = p_user_id;
  return n;
end $$;
revoke all on function public.apply_rollover(uuid, date, jsonb) from public, anon, authenticated;
grant execute on function public.apply_rollover(uuid, date, jsonb) to service_role;

create or replace function public.users_due_for_rollover()
returns table (user_id uuid, local_date date, tz text)
language sql security definer set search_path = '' as $$
  select p.id,
         (now() at time zone coalesce(p.timezone, 'UTC'))::date as local_date,
         coalesce(p.timezone, 'UTC') as tz
  from public.profiles p
  join public.user_settings s on s.user_id = p.id
  where s.rollover_enabled
    and (
      p.last_rollover_date is null
      or (now() at time zone coalesce(p.timezone, 'UTC'))::date <> p.last_rollover_date
    );
$$;
revoke all on function public.users_due_for_rollover() from public, anon, authenticated;
grant execute on function public.users_due_for_rollover() to service_role;

create or replace function public.analytics_time_by_label(p_from timestamptz default null, p_to timestamptz default null)
returns table (label_id uuid, label_name text, color text, total_seconds bigint, task_count bigint)
language sql security invoker set search_path = '' as $$
  select t.label_id,
         l.name,
         l.color,
         coalesce(sum(t.actual_seconds), 0)::bigint,
         count(*)::bigint
  from public.tasks t
  left join public.labels l on l.id = t.label_id and l.user_id = t.user_id
  where t.user_id = (select auth.uid())
    and t.deleted_at is null
    and t.actual_seconds > 0
    and (p_from is null or coalesce(t.completed_at, t.updated_at) >= p_from)
    and (p_to is null or coalesce(t.completed_at, t.updated_at) <= p_to)
  group by t.label_id, l.name, l.color
  order by 4 desc;
$$;

create or replace function public.analytics_est_vs_actual(p_from timestamptz default null, p_to timestamptz default null)
returns table (estimated_minutes bigint, actual_seconds bigint, completed_count bigint)
language sql security invoker set search_path = '' as $$
  select coalesce(sum(t.estimated_minutes), 0)::bigint,
         coalesce(sum(t.actual_seconds), 0)::bigint,
         count(*)::bigint
  from public.tasks t
  where t.user_id = (select auth.uid())
    and t.deleted_at is null
    and t.completed_at is not null
    and (p_from is null or t.completed_at >= p_from)
    and (p_to is null or t.completed_at <= p_to);
$$;

create or replace function public.analytics_braindump_age()
returns table (avg_age_days numeric, oldest_age_days numeric, task_count bigint)
language sql security invoker set search_path = '' as $$
  select round(avg(extract(epoch from (now() - t.created_at)) / 86400.0), 1),
         round(max(extract(epoch from (now() - t.created_at)) / 86400.0), 1),
         count(*)::bigint
  from public.tasks t
  join public.lists l on l.id = t.list_id and l.user_id = t.user_id
  where t.user_id = (select auth.uid())
    and t.deleted_at is null
    and t.completed_at is null
    and l.is_brain_dump;
$$;

create or replace function public.search_tasks(p_q text)
returns setof public.tasks
language sql security invoker set search_path = '' as $$
  select t.*
  from public.tasks t
  where t.user_id = (select auth.uid())
    and t.deleted_at is null
    and (
      t.title ilike '%' || p_q || '%'
      or coalesce(t.notes, '') ilike '%' || p_q || '%'
      or exists (
        select 1 from public.subtasks st
        where st.task_id = t.id and st.user_id = t.user_id
          and st.deleted_at is null
          and st.title ilike '%' || p_q || '%'
      )
    )
  order by t.updated_at desc
  limit 100;
$$;
