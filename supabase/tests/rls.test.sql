begin;

create extension if not exists pgtap with schema extensions;

select plan(1);

-- Garde-fou : aucune table du schéma public ne doit être sans RLS.
select is(
  (
    select count(*)::int
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind = 'r'
      and not c.relrowsecurity
  ),
  0,
  'Toutes les tables public ont la RLS activée'
);

select * from finish();

rollback;
