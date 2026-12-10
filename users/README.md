# /users — per-user data (production)

Real user data NEVER lives in this public repository. In production, all data
is stored in Supabase Postgres with Row Level Security (owner_id = auth.uid())
and images in a private Supabase Storage bucket. Each user has their own UUID
and can only access their own rows.

The demo build stores data in the browser (localStorage), namespaced per user
id (`mau_data_v1_<uuid>`), so accounts are fully isolated even in demo mode.
