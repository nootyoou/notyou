-- sql/migration_009_show_github.sql
-- The GitHub link of a project stays off the site until it is switched on in the admin
-- ("Show GitHub button"). Safe to re-run.

alter table public.projects add column if not exists show_github boolean not null default false;

-- Make the API see the new column right away.
notify pgrst, 'reload schema';
