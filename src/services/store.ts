// ── MY AI UNIVERSE — data layer ──────────────────────────────────────────────
// UserDataManager + swappable DataAdapter.
//
// DEMO mode: data lives in the browser (localStorage), namespaced per user id
// so accounts are fully isolated. This is a working demo, NOT production auth.
//
// PRODUCTION: implement SupabaseAdapter against backend/supabase/schema.sql
// (Auth + Postgres + Storage with Row Level Security) and swap it in below.
// No page/component code needs to change — everything goes through this file.

import type { User, UserData, Character, World, StylePreset, GeneratedFrame, ScenePreset, Story, PromptRecord, GalleryItem, Project, Preferences } from '../types';
import { BUILTIN_STYLES } from '../data/libraries';

export const uid = () =>
  (crypto as any).randomUUID
    ? crypto.randomUUID()
    : 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);

// Simple demo hash (NOT secure — production uses Supabase Auth / bcrypt server-side).
export function hashPassword(pw: string): string {
  let h = 5381;
  for (let i = 0; i < pw.length; i++) h = ((h << 5) + h + pw.charCodeAt(i)) >>> 0;
  return 'demo$' + h.toString(36);
}

export interface DataAdapter {
  name: string;
  productionReady: boolean;
  loadUsers(): User[];
  saveUsers(u: User[]): void;
  loadData(userId: string): UserData | null;
  saveData(userId: string, d: UserData): void;
  getSession(): string | null;
  setSession(userId: string | null): void;
}

const USERS_KEY = 'mau_users_v1';
const SESSION_KEY = 'mau_session_v1';
const dataKey = (id: string) => `mau_data_v1_${id}`;

export class LocalAdapter implements DataAdapter {
  name = 'Local (demo)';
  productionReady = false;
  loadUsers() { try { return JSON.parse(localStorage.getItem(USERS_KEY) || '[]'); } catch { return []; } }
  saveUsers(u: User[]) { localStorage.setItem(USERS_KEY, JSON.stringify(u)); }
  loadData(id: string) { try { const r = localStorage.getItem(dataKey(id)); return r ? JSON.parse(r) : null; } catch { return null; } }
  saveData(id: string, d: UserData) {
    try {
      localStorage.setItem(dataKey(id), JSON.stringify(d));
    } catch (e) {
      const error = e as { name?: string };
      if (error?.name === 'QuotaExceededError' || error?.name === 'NS_ERROR_DOM_QUOTA_REACHED') {
        throw new Error('Browser storage is full. Remove some reference images, then save again.');
      }
      throw e;
    }
  }
  getSession() { return localStorage.getItem(SESSION_KEY); }
  setSession(id: string | null) { id ? localStorage.setItem(SESSION_KEY, id) : localStorage.removeItem(SESSION_KEY); }
}

// ── Supabase adapter (production) ────────────────────────────────────────────
// Fill in SUPABASE_URL / SUPABASE_ANON_KEY in config/app.config (env vars) and
// implement the methods with @supabase/supabase-js. The SQL in
// backend/supabase/schema.sql already defines tables + RLS policies so each
// user can only read/write their own rows (owner_id = auth.uid()).
export class SupabaseAdapter implements DataAdapter {
  name = 'Supabase (production)';
  productionReady = false; // flips to true once credentials + client are wired
  constructor(private url: string, private anonKey: string) {}
  private notReady(): never { throw new Error('SupabaseAdapter: configure SUPABASE_URL and SUPABASE_ANON_KEY (see backend/supabase/README). Demo adapter is active.'); }
  loadUsers(): User[] { this.notReady(); }
  saveUsers(): void { this.notReady(); }
  loadData(): UserData | null { this.notReady(); }
  saveData(): void { this.notReady(); }
  getSession(): string | null { this.notReady(); }
  setSession(): void { this.notReady(); }
}

export function createAdapter(): DataAdapter {
  // Production switch — set VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY to go live.
  const url = (import.meta as any).env?.VITE_SUPABASE_URL;
  const key = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY;
  if (url && key) return new SupabaseAdapter(url, key);
  return new LocalAdapter();
}

export const defaultPreferences = (): Preferences => ({
  theme: 'midnight-black',
  layout: 'cinematic-dashboard',
  defaultProvider: 'google-flow',
});

export const emptyData = (): UserData => ({
  characters: [], worlds: [], styles: [], frames: [], scenePresets: [],
  stories: [], prompts: [], gallery: [], projects: [],
  preferences: defaultPreferences(),
});

export function seedDemoData(userId: string): UserData {
  const now = new Date().toISOString();
  const d = emptyData();
  d.characters = [{
    id: uid(), ownerId: userId, name: 'Demo Hero — Kael', status: 'approved', favorite: true,
    tags: ['hero', 'demo'], referenceImages: [], versions: [],
    dna: {
      faceIdentity: 'Sharp jawline, strong cheekbones, confident expression',
      facialFeatures: 'Straight nose, defined brows, light stubble',
      hair: 'Dark wavy medium-length hair', eyes: 'Hazel eyes',
      bodyType: 'Athletic', heightProportions: '185cm, balanced 7.5 heads',
      skinAppearance: 'Light olive skin, natural texture', tattoos: 'Small geometric tattoo on left forearm',
      scars: 'Thin scar above right eyebrow', clothing: 'Black coat, dark shirt, leather boots',
      visualStyle: 'Cinematic realistic', colorPalette: 'Black, charcoal, amber accents',
      negativePrompts: 'deformed face, extra fingers, blurry', description: 'Main protagonist of the demo universe.',
    },
    createdAt: now, updatedAt: now,
  }];
  d.worlds = [{
    id: uid(), ownerId: userId, name: 'Warsaw — Neon District', category: 'Cyberpunk Cities',
    description: 'Rainy night streets, neon signs, historic facades mixed with holograms.',
    keyElements: 'Old Town facades, Vistula river, Palace of Culture silhouette',
    images: [], favorite: true, tags: ['demo'], createdAt: now, updatedAt: now,
  }];
  d.stories = [{
    id: uid(), ownerId: userId, title: 'The Neon District', logline: 'A courier discovers a signal that can rewrite memories.',
    genre: 'Sci-Fi Thriller', createdAt: now, updatedAt: now,
    episodes: [{ id: uid(), title: 'Episode 1 — Signal', scenes: [
      { id: uid(), title: 'Rainy Alley', description: 'Kael walks through the neon district in the rain.', dialogue: 'Kael: "The city never sleeps. Neither do I."' },
      { id: uid(), title: 'The Signal', description: 'A hidden device pulses with light.', dialogue: 'Unknown voice: "You were not supposed to find this."' },
    ]}],
  }];
  d.projects = [{ id: uid(), ownerId: userId, name: 'Demo Project — Neon District', description: 'First cinematic project.', characterIds: d.characters.map(c => c.id), worldIds: d.worlds.map(w => w.id), storyIds: d.stories.map(s => s.id), createdAt: now, updatedAt: now }];
  return d;
}

// ── UserDataManager ──────────────────────────────────────────────────────────
export class UserDataManager {
  adapter: DataAdapter;
  user: User | null = null;
  data: UserData = emptyData();
  listeners = new Set<() => void>();

  constructor() { this.adapter = createAdapter(); }

  subscribe(fn: () => void) { this.listeners.add(fn); return () => { this.listeners.delete(fn); }; }
  private emit() { this.listeners.forEach(f => f()); }
  private persist() { if (this.user) this.adapter.saveData(this.user.id, this.data); }

  // ── Auth ──
  currentUser(): User | null {
    const sid = this.adapter.getSession();
    if (!sid) return null;
    return this.adapter.loadUsers().find(u => u.id === sid) || null;
  }
  register(email: string, name: string, password: string): User {
    const users = this.adapter.loadUsers();
    if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) throw new Error('An account with this email already exists.');
    const user: User = { id: uid(), email, name, passwordHash: hashPassword(password), createdAt: new Date().toISOString(), role: 'user' };
    users.push(user); this.adapter.saveUsers(users);
    this.data = seedDemoData(user.id);
    this.adapter.saveData(user.id, this.data);
    this.login(email, password);
    return user;
  }
  login(email: string, password: string): User {
    const user = this.adapter.loadUsers().find(u => u.email.toLowerCase() === email.toLowerCase() && u.passwordHash === hashPassword(password));
    if (!user) throw new Error('Invalid email or password.');
    this.user = user;
    this.data = this.adapter.loadData(user.id) || emptyData();
    this.adapter.setSession(user.id);
    this.emit();
    return user;
  }
  logout() { this.user = null; this.data = emptyData(); this.adapter.setSession(null); this.emit(); }
  restore() { const u = this.currentUser(); if (u) { this.user = u; this.data = this.adapter.loadData(u.id) || emptyData(); } }
  updateProfile(patch: Partial<User>) {
    if (!this.user) return;
    const users = this.adapter.loadUsers();
    const i = users.findIndex(u => u.id === this.user!.id);
    if (i >= 0) { users[i] = { ...users[i], ...patch }; this.adapter.saveUsers(users); this.user = users[i]; this.emit(); }
  }
  changePassword(oldPw: string, newPw: string) {
    if (!this.user || this.user.passwordHash !== hashPassword(oldPw)) throw new Error('Current password is incorrect.');
    this.updateProfile({ passwordHash: hashPassword(newPw) });
  }

  // ── Generic collection helpers ──
  private upsert<T extends { id: string }>(list: T[], item: T): T[] {
    const i = list.findIndex(x => x.id === item.id);
    if (i >= 0) list[i] = item; else list.push(item);
    this.persist(); this.emit();
    return list;
  }
  private remove<T extends { id: string }>(list: T[], id: string): T[] {
    this.persist(); this.emit();
    return list.filter(x => x.id !== id);
  }

  // ── Characters ──
  saveCharacter(c: Character) { c.updatedAt = new Date().toISOString(); this.data.characters = this.upsert(this.data.characters, c); }
  deleteCharacter(id: string) { this.data.characters = this.remove(this.data.characters, id); }
  duplicateCharacter(id: string) {
    const src = this.data.characters.find(c => c.id === id); if (!src) return;
    const copy: Character = { ...src, id: uid(), name: src.name + ' (copy)', status: 'draft', versions: [...src.versions], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
    this.saveCharacter(copy);
  }
  snapshotVersion(id: string, label: string) {
    const c = this.data.characters.find(x => x.id === id); if (!c) return;
    c.versions.push({ id: uid(), label, dna: { ...c.dna }, createdAt: new Date().toISOString() });
    this.saveCharacter(c);
  }
  restoreVersion(id: string, versionId: string) {
    const c = this.data.characters.find(x => x.id === id); if (!c) return;
    const v = c.versions.find(x => x.id === versionId); if (!v) return;
    c.dna = { ...v.dna }; this.saveCharacter(c);
  }

  // ── Worlds ──
  saveWorld(w: World) { w.updatedAt = new Date().toISOString(); this.data.worlds = this.upsert(this.data.worlds, w); }
  deleteWorld(id: string) { this.data.worlds = this.remove(this.data.worlds, id); }

  // ── Styles ──
  saveStyle(s: StylePreset) { this.data.styles = this.upsert(this.data.styles, s); }
  deleteStyle(id: string) { this.data.styles = this.remove(this.data.styles, id); }
  allStyles(): StylePreset[] { return [...BUILTIN_STYLES, ...this.data.styles]; }

  // ── Frames / Scenes / Stories / Prompts / Gallery / Projects ──
  saveFrame(f: GeneratedFrame) { this.data.frames = this.upsert(this.data.frames, f); }
  deleteFrame(id: string) { this.data.frames = this.remove(this.data.frames, id); }
  saveScenePreset(s: ScenePreset) { this.data.scenePresets = this.upsert(this.data.scenePresets, s); }
  deleteScenePreset(id: string) { this.data.scenePresets = this.remove(this.data.scenePresets, id); }
  saveStory(s: Story) { s.updatedAt = new Date().toISOString(); this.data.stories = this.upsert(this.data.stories, s); }
  deleteStory(id: string) { this.data.stories = this.remove(this.data.stories, id); }
  savePrompt(p: PromptRecord) { this.data.prompts = this.upsert(this.data.prompts, p); }
  deletePrompt(id: string) { this.data.prompts = this.remove(this.data.prompts, id); }
  saveGalleryItem(g: GalleryItem) { this.data.gallery = this.upsert(this.data.gallery, g); }
  deleteGalleryItem(id: string) { this.data.gallery = this.remove(this.data.gallery, id); }
  saveProject(p: Project) { p.updatedAt = new Date().toISOString(); this.data.projects = this.upsert(this.data.projects, p); }
  deleteProject(id: string) { this.data.projects = this.remove(this.data.projects, id); }

  // ── Preferences ──
  setPreferences(p: Partial<Preferences>) { this.data.preferences = { ...this.data.preferences, ...p }; this.persist(); this.emit(); }

  // ── Export / Import (per-user JSON, never shared) ──
  exportJSON(): string { return JSON.stringify({ exportedAt: new Date().toISOString(), owner: this.user?.email, data: this.data }, null, 2); }
  importJSON(text: string) {
    const parsed = JSON.parse(text);
    const incoming: UserData = parsed.data || parsed;
    // Re-own everything to the current user for safety.
    const oid = this.user!.id;
    const reown = <T extends { ownerId: string }>(arr: T[] = []) => arr.map(x => ({ ...x, ownerId: oid }));
    this.data = {
      ...emptyData(), ...incoming,
      characters: reown(incoming.characters), worlds: reown(incoming.worlds),
      frames: reown(incoming.frames), scenePresets: reown(incoming.scenePresets),
      stories: reown(incoming.stories), prompts: reown(incoming.prompts),
      gallery: reown(incoming.gallery), projects: reown(incoming.projects),
    };
    this.persist(); this.emit();
  }
}

export const manager = new UserDataManager();
