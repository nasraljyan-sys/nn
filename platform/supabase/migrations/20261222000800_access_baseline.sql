-- Clip Mode · 0008 · Access baseline: everything closed by default.
--
-- Row Level Security is enabled on every table and end-user roles hold no privileges.
-- With RLS on and no policy, a table returns nothing to `anon` / `authenticated`.
-- Module 2 opens access role by role, with a test for each grant.
--
-- This block is repeated at the end of every later migration that creates a table or a
-- function; supabase/tests asserts that no table or function has slipped through.

do $$
declare
  r record;
begin
  for r in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', r.tablename);
  end loop;
end $$;

revoke all on all tables    in schema public   from anon, authenticated;
revoke all on all sequences in schema public   from anon, authenticated;
revoke all on all functions in schema public   from public, anon, authenticated;
revoke all on schema internal                  from public, anon, authenticated;
revoke all on all functions in schema internal from public, anon, authenticated;

-- New objects created by the migration role start closed too.
alter default privileges in schema public   revoke all on tables    from anon, authenticated;
alter default privileges in schema public   revoke all on sequences from anon, authenticated;
-- EXECUTE on new functions is granted to PUBLIC by a global default, which a per-schema
-- rule cannot take away — so this one is revoked globally for the migration role.
alter default privileges revoke execute on functions from public;
alter default privileges in schema public   revoke execute on functions from anon, authenticated;
alter default privileges in schema internal revoke execute on functions from anon, authenticated;
