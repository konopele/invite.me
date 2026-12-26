-- Enable Row Level Security on every table in the public schema that doesn't have it yet.
--
-- Why: tables in public are reachable through the REST API with the public (anon) key. Without RLS,
-- anyone can read and write them. With RLS on and no policy, the browser roles (anon, authenticated)
-- get no access, while the service role (Edge Functions, dashboard) is unaffected.
--
-- Safe for both sites as of 26 Dec 2026: neither the EU nor the RU front end queries any table;
-- they only use Supabase Auth and Edge Functions. If a page later reads or writes a table, add an
-- explicit policy for it, for example:
--   create policy "own profile" on public.profiles
--     for all to authenticated using (id = auth.uid()) with check (id = auth.uid());
-- Never expose email addresses through a public table or view.
--
-- Run the read-only audit (supabase/audit/eu-privacy-audit.sql, queries 9.1-9.6) before and after.

do $$
declare
  t record;
begin
  for t in
    select c.relname
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r', 'p') and not c.relrowsecurity
  loop
    execute format('alter table public.%I enable row level security', t.relname);
    raise notice 'RLS enabled on public.%', t.relname;
  end loop;
end
$$;
