// MY AI UNIVERSE — app configuration (non-secret values only).
// Secrets (Supabase keys) come from environment variables, never from git.
export const appConfig = {
  name: 'MY AI UNIVERSE',
  tagline: 'ONE CHARACTER — MULTIPLE WORLDS — UNLIMITED STORIES',
  dataAdapter: 'local', // 'local' (demo) | 'supabase' (production)
  supabaseUrl: import.meta.env?.VITE_SUPABASE_URL || '',
  supabaseAnonKey: import.meta.env?.VITE_SUPABASE_ANON_KEY || '',
};
