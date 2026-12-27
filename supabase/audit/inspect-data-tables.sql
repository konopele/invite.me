-- Read-only. Run in the Supabase SQL editor (project lqpqxlvyxlhqbtdqoqgd) and paste the single JSON
-- value it returns back to Claude Code. It changes nothing and returns no email addresses.
-- Purpose: step 10B needs the exact structure of the existing tables before writing migrations.

with t as (
  select c.oid, c.relname
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind in ('r','p','v','m')
)
select json_build_object(
  'tables', (select json_agg(json_build_object(
      'table', t.relname,
      'rls_enabled', c.relrowsecurity,
      'row_count', (xpath('/row/n/text()', query_to_xml(format('select count(*) as n from public.%I', t.relname), false, true, '')))[1]::text::bigint,
      'columns', (select json_agg(json_build_object(
          'name', a.attname,
          'type', format_type(a.atttypid, a.atttypmod),
          'not_null', a.attnotnull,
          'default', pg_get_expr(d.adbin, d.adrelid)) order by a.attnum)
        from pg_attribute a left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
        where a.attrelid = t.oid and a.attnum > 0 and not a.attisdropped),
      'constraints', (select json_agg(json_build_object('name', conname, 'def', pg_get_constraintdef(oid)))
        from pg_constraint where conrelid = t.oid),
      'indexes', (select json_agg(indexdef) from pg_indexes where schemaname = 'public' and tablename = t.relname),
      'policies', (select json_agg(json_build_object('name', policyname, 'cmd', cmd, 'roles', roles, 'using', qual, 'check', with_check))
        from pg_policies where schemaname = 'public' and tablename = t.relname),
      'grants', (select json_agg(distinct grantee || ':' || privilege_type)
        from information_schema.role_table_grants
        where table_schema = 'public' and table_name = t.relname and grantee in ('anon','authenticated')),
      'triggers', (select json_agg(tgname || ': ' || pg_get_triggerdef(oid))
        from pg_trigger where tgrelid = t.oid and not tgisinternal)
    ) order by t.relname)
    from t join pg_class c on c.oid = t.oid),
  'enums', (select json_agg(json_build_object('type', ty.typname,
      'values', (select json_agg(enumlabel order by enumsortorder) from pg_enum where enumtypid = ty.oid)))
    from pg_type ty join pg_namespace n on n.oid = ty.typnamespace
    where n.nspname = 'public' and ty.typtype = 'e'),
  'functions', (select json_agg(p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')'
      || case when p.prosecdef then ' SECURITY DEFINER' else '' end)
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public'),
  'auth_users_triggers', (select json_agg(tgname || ': ' || pg_get_triggerdef(oid))
    from pg_trigger where tgrelid = 'auth.users'::regclass and not tgisinternal),
  'auth_user_count', (select count(*) from auth.users),
  'sample_merchants', (select json_agg(m) from (select * from public.merchants limit 5) m)
) as inspection;
