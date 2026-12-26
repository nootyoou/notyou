-- ============================================================================
-- Migration 007 — let the API roles reach the tables.
--
-- Newer Supabase projects no longer grant table access to anon/authenticated
-- automatically, so every request fails with "permission denied for table"
-- before RLS is even checked. Run after schema.sql, 003 and 005.
--
-- RLS still decides which rows: visitors read visible rows only, and writes
-- need public.is_admin() (migration 005). Safe to re-run.
-- ============================================================================

grant usage on schema public to anon, authenticated;

do $$
declare
  t text;
begin
  foreach t in array array[
    'profile','socials','education','experience','languages','page_content',
    'projects','project_technologies','skills','certifications',
    'academic_projects','leadership','creative_works','carousel_photos'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('grant select on public.%I to anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

-- Read-only: each admin sees only its own row (policy from migration 005).
alter table public.admin_users enable row level security;
grant select on public.admin_users to authenticated;

-- Check 1: must list your admin email with is_active = true.
-- Check 2 (admin_write_policies) must be 14.
select u.email, a.is_active,
  (select count(*) from pg_policies
   where schemaname = 'public' and policyname like 'Admin write %'
     and qual like '%is_admin()%') as admin_write_policies
from admin_users a join auth.users u on u.id = a.auth_user_id;
