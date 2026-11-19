-- ============================================================================
-- Migration 005 — restore real database-level security.
--
-- Migration 004 set every "Admin write" policy to `using (true)`, so anyone
-- holding the public anon key (i.e. every visitor) could insert/update/delete
-- all content. This migration:
--   1. Adds is_admin(): true only for a signed-in Supabase Auth user that is
--      linked to an active row in admin_users.
--   2. Re-points every write policy to is_admin().
--   3. Locks admin_users so users cannot promote themselves.
--   4. Drops the self-managed login (admin_credentials + verify_admin_login).
--
-- BEFORE running: create the admin user in Supabase Dashboard →
-- Authentication → Users → "Add user" (use a strong password, tick
-- "Auto Confirm"). Then run this file, and finally step 5 at the bottom.
-- Also disable public sign-ups: Authentication → Sign In / Providers →
-- turn off "Allow new users to sign up".
-- ============================================================================

-- 1. Admin check ------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from admin_users
    where auth_user_id = auth.uid() and is_active = true
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- 2. Write policies -----------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'profile','socials','education','experience','languages','page_content',
    'projects','project_technologies','skills','certifications',
    'academic_projects','leadership','creative_works','carousel_photos'
  ] loop
    execute format('drop policy if exists %I on %I', 'Admin write ' || t, t);
    execute format(
      'create policy %I on %I for all to authenticated using (public.is_admin()) with check (public.is_admin())',
      'Admin write ' || t, t
    );
  end loop;
end $$;

-- 3. admin_users: an admin may read its own row; nobody writes via the API ----
drop policy if exists "Authenticated read admin_users" on admin_users;
drop policy if exists "Authenticated write admin_users" on admin_users;
create policy "Read own admin row" on admin_users
  for select to authenticated using (auth_user_id = auth.uid());

-- 4. Remove the insecure self-managed login -----------------------------------
drop function if exists verify_admin_login(text, text);
drop table if exists admin_credentials;

-- 5. Link your Auth user as admin (edit the email, then run) -----------------
-- insert into admin_users (auth_user_id, email)
-- select id, email from auth.users where email = 'mfaiq.9c@gmail.com'
-- on conflict (email) do update set auth_user_id = excluded.auth_user_id, is_active = true;
