-- InviteBro EU: read-only privacy audit for Supabase project lqpqxlvyxlhqbtdqoqgd.
-- Run each query in the Supabase SQL editor (Dashboard > SQL Editor). Nothing here changes data.
-- Covers instructions step 2 (separation from RU) and step 9 (RLS audit).

-- ── Step 2: users and where they came from ─────────────────────────────────

-- 2.1 Total users.
select count(*) as total_users from auth.users;

-- 2.2 Users by the site they signed up on. Email signups store the hostname in user_metadata.source;
--     'invitebro.ru' (or empty, for older/OAuth signups) points at the RU site.
select coalesce(raw_user_meta_data->>'source', '(none)') as signup_source, count(*)
from auth.users group by 1 order by 2 desc;

-- 2.3 Users by sign-in provider (email, google, phone, ...).
select coalesce(raw_app_meta_data->>'provider', '(none)') as provider, count(*)
from auth.users group by 1 order by 2 desc;

-- 2.4 Users that look like they came from the RU site: .ru/.by/.kz email domains, Cyrillic names,
--     phone sign-ups, VK/Telegram synthetic emails, or an RU source. Review before deleting anything.
select id, email, phone, created_at,
       raw_user_meta_data->>'full_name' as full_name,
       raw_user_meta_data->>'source'    as source,
       raw_app_meta_data->>'provider'   as provider
from auth.users
where email ~* '\.(ru|by|kz|su)$'
   or email like '%@vk.invitebro.internal'
   or email like '%telegram%'
   or coalesce(raw_user_meta_data->>'full_name', '') ~ '[А-Яа-яЁё]'
   or coalesce(raw_user_meta_data->>'source', '') ilike '%invitebro.ru%'
   or phone is not null
order by created_at;

-- 2.5 New sign-ups in the last 7 days by source: re-run after the RU site moves to its own project
--     to confirm no RU sign-ups still arrive here.
select date_trunc('day', created_at) as day, coalesce(raw_user_meta_data->>'source', '(none)') as source, count(*)
from auth.users where created_at > now() - interval '7 days' group by 1, 2 order by 1, 2;

-- ── Step 9: tables, RLS and exposure ───────────────────────────────────────

-- 9.1 Every table in public with its RLS status and approximate row count.
select c.relname as table_name, c.relrowsecurity as rls_enabled, c.relforcerowsecurity as rls_forced,
       c.reltuples::bigint as approx_rows
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind in ('r', 'p')
order by 1;

-- 9.2 All RLS policies in public.
select tablename, policyname, cmd, roles, qual as using_expr, with_check
from pg_policies where schemaname = 'public' order by tablename, policyname;

-- 9.3 Table privileges granted to the browser roles (anon = logged out, authenticated = logged in).
select table_schema, table_name, grantee, string_agg(privilege_type, ', ' order by privilege_type) as privileges
from information_schema.role_table_grants
where grantee in ('anon', 'authenticated') and table_schema not in ('pg_catalog', 'information_schema')
  and table_schema in ('public', 'auth', 'storage')
group by 1, 2, 3 order by 1, 2, 3;

-- 9.4 Views in exposed schemas that read from auth.users (these could leak emails to anon).
select v.table_schema, v.table_name
from information_schema.views v
where v.table_schema in ('public', 'graphql_public')
  and v.view_definition ilike '%auth.users%';

-- 9.5 SECURITY DEFINER functions in public that the browser roles can execute (they bypass RLS).
select p.proname as function_name, pg_get_function_identity_arguments(p.oid) as args
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.prosecdef
  and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute'));

-- 9.6 Storage buckets and whether they are public.
select id, name, public from storage.buckets order by 1;
