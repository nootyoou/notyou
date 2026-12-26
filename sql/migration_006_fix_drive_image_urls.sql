-- sql/migration_006_fix_drive_image_urls.sql
-- Rewrites Google Drive image links saved by the admin "Paste a link" field.
--
-- The old format, https://drive.google.com/uc?export=view&id=FILE_ID, redirects to
-- drive.usercontent.google.com, which sends `Cross-Origin-Resource-Policy: same-site`.
-- Browsers block that inside an <img> on this site, so those images fell back to the
-- placeholder. The new format, https://lh3.googleusercontent.com/d/FILE_ID, loads fine.
--
-- Only image columns are touched (not live_demo_url / project_url etc.). Safe to re-run.

do $$
declare
  t record;
begin
  for t in
    select * from (values
      ('profile', 'photo_url'),
      ('education', 'image_url'),
      ('education', 'logo_url'),
      ('experience', 'image_url'),
      ('experience', 'logo_url'),
      ('page_content', 'image_url'),
      ('projects', 'image_url'),
      ('skills', 'image_url'),
      ('certifications', 'image_url'),
      ('leadership', 'image_url'),
      ('creative_works', 'image_url'),
      ('carousel_photos', 'image_url')
    ) as v(tbl, col)
  loop
    execute format(
      'update %I set %I = regexp_replace(%I,
         ''^https://drive\.google\.com/uc\?export=view&id=([A-Za-z0-9_-]+)$'',
         ''https://lh3.googleusercontent.com/d/\1'')
       where %I like ''https://drive.google.com/uc?export=view&id=%%''',
      t.tbl, t.col, t.col, t.col
    );
  end loop;
end $$;

-- jsonb columns: projects.additional_images (array of URLs) and page_content.custom_content
update projects
set additional_images = regexp_replace(
  additional_images::text,
  'https://drive\.google\.com/uc\?export=view&id=([A-Za-z0-9_-]+)',
  'https://lh3.googleusercontent.com/d/\1', 'g')::jsonb
where additional_images::text like '%drive.google.com/uc?export=view&id=%';

update page_content
set custom_content = regexp_replace(
  custom_content::text,
  'https://drive\.google\.com/uc\?export=view&id=([A-Za-z0-9_-]+)',
  'https://lh3.googleusercontent.com/d/\1', 'g')::jsonb
where custom_content::text like '%drive.google.com/uc?export=view&id=%';
