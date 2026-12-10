# /storage — media storage (production)

Demo mode: uploaded images are stored as data URLs in the browser.
Production: create a PRIVATE Supabase Storage bucket `user-media` and the
folder policy from backend/supabase/schema.sql. Paths are namespaced by user
UUID: `<user-uuid>/<file>`. Never make user media public.
