-- ── MY AI UNIVERSE — Supabase production schema ─────────────────────────────
-- Run in the Supabase SQL editor. Every table has owner_id → auth.users and
-- Row Level Security so users can only ever see their own rows.
-- Storage: create a PRIVATE bucket "user-media" (see README).

create extension if not exists pgcrypto;

-- profiles (1:1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  name text not null default '',
  avatar_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.characters (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null default '',
  status text not null default 'draft' check (status in ('draft','approved','locked','archived')),
  dna jsonb not null default '{}'::jsonb,
  reference_images text[] not null default '{}',
  versions jsonb not null default '[]'::jsonb,
  favorite boolean not null default false,
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.worlds (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null default '',
  category text not null default 'Real Cities',
  description text not null default '',
  key_elements text not null default '',
  images text[] not null default '{}',
  favorite boolean not null default false,
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.style_presets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete cascade, -- null = built-in library
  name text not null default '',
  prompt_suffix text not null default '',
  negative_suffix text not null default '',
  description text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.frames (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  selection jsonb not null default '{}'::jsonb,
  prompt text not null default '',
  negative_prompt text not null default '',
  frame_index int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.scene_presets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null default '',
  selection jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null default '',
  logline text not null default '',
  genre text not null default '',
  episodes jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.prompts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  provider text not null default '',
  title text not null default '',
  prompt text not null default '',
  negative_prompt text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  kind text not null default 'Generated Images',
  title text not null default '',
  image_url text,
  ref_id uuid,
  tags text[] not null default '{}',
  favorite boolean not null default false,
  archived boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null default '',
  description text not null default '',
  character_ids uuid[] not null default '{}',
  world_ids uuid[] not null default '{}',
  story_ids uuid[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.preferences (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  theme text not null default 'midnight-black',
  layout text not null default 'cinematic-dashboard',
  default_style_id text,
  default_provider text not null default 'google-flow'
);

-- ── Row Level Security: owner-only access on every table ────────────────────
alter table public.profiles enable row level security;
alter table public.characters enable row level security;
alter table public.worlds enable row level security;
alter table public.style_presets enable row level security;
alter table public.frames enable row level security;
alter table public.scene_presets enable row level security;
alter table public.stories enable row level security;
alter table public.prompts enable row level security;
alter table public.gallery_items enable row level security;
alter table public.projects enable row level security;
alter table public.preferences enable row level security;

create policy "own profile" on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);
create policy "own characters" on public.characters for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "own worlds" on public.worlds for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "own or builtin styles" on public.style_presets for select using (owner_id is null or auth.uid() = owner_id);
create policy "own styles write" on public.style_presets for insert with check (auth.uid() = owner_id);
create policy "own styles update" on public.style_presets for update using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "own styles delete" on public.style_presets for delete using (auth.uid() = owner_id);
create policy "own frames" on public.frames for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "own scene presets" on public.scene_presets for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "own stories" on public.stories for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "own prompts" on public.prompts for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "own gallery" on public.gallery_items for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "own projects" on public.projects for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "own preferences" on public.preferences for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

-- ── Private storage: users can only access their own folder ─────────────────
-- Create a PRIVATE bucket named "user-media" in the dashboard, then run:
-- create policy "own media" on storage.objects for all using (
--   bucket_id = 'user-media' and (storage.foldername(name))[1] = auth.uid()::text
-- ) with check (
--   bucket_id = 'user-media' and (storage.foldername(name))[1] = auth.uid()::text
-- );
