/**
 * WARSAW FIVE — Cinematic Media Library · data layer
 * Loads the generated central index (assets/studio/studio-index.json) and
 * exposes query helpers. No DOM rendering here — this module is the
 * "logika katalogów" kept separate from the view layer.
 */

// Keep the non-media catalogue local; the binary media remains hosted in 04.
export const INDEX_URL = 'https://adrianmikigo-cloud.github.io/04/assets/studio/studio-index.json';
const MEDIA_PREFIX = 'https://adrianmikigo-cloud.github.io/04/';
export const assetUrl = (relPath) => {
  if (!relPath) return null;
  return /^https?:\/\//i.test(relPath) ? relPath : MEDIA_PREFIX + relPath.replace(/^\/+/, '');
};

const stripDiacritics = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
const norm = (s) => stripDiacritics(String(s || '').toLowerCase()).trim();

const FAV_KEY = 'wf.studio.favs';
const RECENT_KEY = 'wf.studio.recent';
const PREF_KEYS = {
  theme: 'wf.studio.theme', layout: 'wf.studio.layout', cols: 'wf.studio.cols',
  gap: 'wf.studio.gap', thumb: 'wf.studio.thumb', density: 'wf.studio.density',
  catalog: 'wf.studio.catalog',
};

const safeRead = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch { return fallback; }
};
const safeWrite = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage full/blocked */ }
};

export const store = {
  getPref: (name, fallback = null) => safeRead(PREF_KEYS[name], fallback),
  setPref: (name, value) => safeWrite(PREF_KEYS[name], value),
  removePref: (name) => { try { localStorage.removeItem(PREF_KEYS[name]); } catch {} },
  favorites: () => new Set(safeRead(FAV_KEY, [])),
  isFavorite: (id) => store.favorites().has(id),
  toggleFavorite: (id) => {
    const favs = store.favorites();
    if (favs.has(id)) favs.delete(id); else favs.add(id);
    safeWrite(FAV_KEY, [...favs]);
    return favs.has(id);
  },
  clearFavorites: () => safeWrite(FAV_KEY, []),
  recents: () => safeRead(RECENT_KEY, []),
  pushRecent: (id) => {
    const list = safeRead(RECENT_KEY, []).filter((x) => x !== id);
    list.unshift(id);
    safeWrite(RECENT_KEY, list.slice(0, 24));
    return list;
  },
  clearRecents: () => safeWrite(RECENT_KEY, []),
  clearPrefs: () => Object.values(PREF_KEYS).forEach((k) => { try { localStorage.removeItem(k); } catch {} }),
};

export const DB = {
  items: [],
  byId: new Map(),
  catalogs: [],
  collections: [],
  collectionMap: new Map(),
  stats: null,
  generated: null,
  loaded: false,
};

export async function initLibrary() {
  const res = await fetch(INDEX_URL, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`Nie udało się wczytać indeksu zasobów (${res.status})`);
  const data = await res.json();
  DB.items = data.items || [];
  DB.byId = new Map(DB.items.map((it) => [it.id, it]));
  DB.catalogs = data.catalogs || [];
  DB.collections = data.collections || [];
  DB.collectionMap = new Map(DB.collections.map((c) => [c.id, { ...c, idSet: new Set(c.ids) }]));
  DB.stats = data.stats || null;
  DB.generated = data.generated || null;
  // curated index order is the production order (acts → scenes → keyframe numbers)
  DB.items.forEach((it, i) => { it._order = i; });
  DB.loaded = true;
  return DB;
}

export const getItem = (id) => DB.byId.get(id) || null;
export const getCollection = (id) => DB.collectionMap.get(id) || null;

export function catalogLabel(id) {
  const c = DB.catalogs.find((x) => x.id === id);
  return c ? c.label : id.toUpperCase();
}

export function subsFor(view, collectionId = null) {
  const counts = new Map();
  for (const it of filtered({ view, collectionId, kind: 'all', sub: '', search: '', sort: 'curated', favOnly: false }, true)) {
    counts.set(it.sub, (counts.get(it.sub) || 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pl'));
}

const SEARCHABLE = (it) => [
  it.name, it.title, it.titlePl, it.note, it.notePl, it.path, it.sub, it.ext,
  (it.tags || []).join(' '), catalogLabel(it.catalog),
].map(norm).join(' ');

function matchSearch(it, query) {
  const tokens = norm(query).split(/\s+/).filter(Boolean);
  if (!tokens.length) return true;
  const hay = it._hay || (it._hay = SEARCHABLE(it));
  return tokens.every((t) => hay.includes(t));
}

function baseCollection(state) {
  if (state.view === 'favorites') return DB.items.filter((i) => store.favorites().has(i.id));
  if (state.view === 'recent') {
    return store.recents().map((id) => DB.byId.get(id)).filter(Boolean);
  }
  if (state.view === 'collection') {
    const col = state.collectionId && getCollection(state.collectionId);
    return col ? DB.items.filter((i) => col.idSet.has(i.id)) : [];
  }
  if (state.view === 'all' || state.view === 'collections' || state.view === 'settings') return DB.items.slice();
  return DB.items.filter((i) => i.catalogs.includes(state.view));
}

/** The one query engine behind every view and layout. */
export function filtered(state, skipSub = false) {
  let arr = baseCollection(state);
  if (state.kind && state.kind !== 'all') arr = arr.filter((i) => i.kind === state.kind);
  if (!skipSub && state.sub) arr = arr.filter((i) => i.sub === state.sub);
  if (state.favOnly) {
    const favs = store.favorites();
    arr = arr.filter((i) => favs.has(i.id));
  }
  if (state.search) arr = arr.filter((i) => matchSearch(i, state.search));
  switch (state.sort) {
    case 'name-asc': arr = [...arr].sort((a, b) => a.name.localeCompare(b.name, 'pl')); break;
    case 'name-desc': arr = [...arr].sort((a, b) => b.name.localeCompare(a.name, 'pl')); break;
    case 'newest': arr = [...arr].sort((a, b) => String(b.mtime).localeCompare(String(a.mtime))); break;
    case 'largest': arr = [...arr].sort((a, b) => b.bytes - a.bytes); break;
    case 'resolution': arr = [...arr].sort((a, b) => ((b.w || 0) * (b.h || 0)) - ((a.w || 0) * (a.h || 0))); break;
    default: break; // curated: index order preserved
  }
  return arr;
}

/** Deterministic timeline key — acts → episodes → scenes → shots, then keyframes numerically. */
export function timelineKey(it) {
  const m = it.path.match(/a(\d{1,2})[-_]e(\d{1,2})[-_]s(\d{1,2})(?:[-_](\d{1,2}))?/i);
  if (m) return (+m[1]) * 1e6 + (+m[2]) * 1e4 + (+m[3]) * 100 + (+(m[4] || 0));
  const k = it.name.match(/keyframe[-_](\d+)/i);
  if (k) return 8e6 + (+k[1]);
  return 9e6 + (it._order || 0);
}

export function timelineGroup(it) {
  const m = it.path.match(/(ep\d{2}-sc\d{2}[^/]*)/i);
  if (m) return m[1].replace(/-/g, ' ').toUpperCase();
  const a = it.path.match(/act-(\d)/i);
  if (a) return `AKT ${a[1]}`;
  const k = it.name.match(/keyframe/i);
  if (k) return 'SERIA KLUCZOWA';
  return norm(it.sub).toUpperCase();
}

/* ── formatting helpers ─────────────────────────────────────────── */
export const fmtBytes = (n) => {
  if (n == null) return '—';
  const units = ['B', 'KB', 'MB', 'GB'];
  let v = n, i = 0;
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
  return `${v >= 100 || i === 0 ? Math.round(v) : v.toFixed(1)} ${units[i]}`;
};
export const fmtDims = (it) => (it.w && it.h) ? `${it.w} × ${it.h}` : '—';
export const fmtDuration = (sec) => {
  if (sec == null) return '—';
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
};
export const fmtDate = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? String(iso).slice(0, 10) : d.toLocaleDateString('pl-PL', { year: 'numeric', month: 'short', day: 'numeric' });
};
export const fmtCount = (n) => n === 1 ? '1 materiał' : `${n} materiałów`;
export const extLabel = (it) => it.kind === 'video' ? (it.ext || 'mp4').toUpperCase() : (it.ext || '').toUpperCase();
