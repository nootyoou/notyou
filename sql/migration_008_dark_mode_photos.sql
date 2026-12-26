-- sql/migration_008_dark_mode_photos.sql
-- Optional second photo for dark mode (Identity hero, Intellect hero, Passion hero).
-- photo_url / image_url stay as the light-mode photo. If only one of the two is set,
-- the site uses it in both modes. Safe to re-run.

alter table public.profile add column if not exists photo_url_dark text;
alter table public.page_content add column if not exists image_url_dark text;

-- Make the API see the new columns right away.
notify pgrst, 'reload schema';
