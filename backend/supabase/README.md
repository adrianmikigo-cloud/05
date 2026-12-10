# Supabase production backend

1. Create a project at https://supabase.com
2. Run `schema.sql` in the SQL editor (tables + RLS policies).
3. Create a PRIVATE Storage bucket `user-media` and the folder policy
   commented at the bottom of `schema.sql`.
4. Add repo secrets `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
   (Settings → Secrets and variables → Actions).
5. Implement `SupabaseAdapter` in `src/services/store.ts` with
   `@supabase/supabase-js` — the adapter auto-activates when the env vars
   are present. No page code changes needed.
