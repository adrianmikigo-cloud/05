/* ==========================================================================
   STORY STUDIO — data layer
   Local-first persistence on top of localStorage:
     ss:index        → lightweight project index + active project id
     ss:p:<id>       → full project document (versioned schema)
     ss:file:<id>    → uploaded media blobs (data URLs, per project)
     ss:prefs:v1     → UI preferences (theme, layout, language, motion)
   A small event bus keeps every open module in sync. Nothing is ever
   presented as a server save — callers get the real storage backend.
   ========================================================================== */
import { uid, safeJSON, clamp } from './utils.js';

export const SCHEMA_VERSION = 1;
export const STORAGE_BACKEND = 'localStorage';

const K = {
  index: 'ss:index',
  project: (id) => `ss:p:${id}`,
  file: (id) => `ss:file:${id}`,
  prefs: 'ss:prefs:v1',
  legacyMirror: 'ss:autosave-mirror',
};

/* --- backend detection ---------------------------------------------------
   localStorage can be missing (file:// with some browsers, privacy modes).
   Fall back to an honest in-memory backend and say so in the UI. */
const storageHealth = (() => {
  try {
    const probe = '__ss_probe__';
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    return { backend: 'localStorage', persistent: true };
  } catch (e) {
    return { backend: 'memory', persistent: false };
  }
})();

const memory = new Map();
const backend = {
  get(key) {
    if (storageHealth.backend === 'localStorage') {
      try {
        return window.localStorage.getItem(key);
      } catch (e) {
        return null;
      }
    }
    return memory.has(key) ? memory.get(key) : null;
  },
  set(key, value) {
    if (storageHealth.backend === 'localStorage') {
      window.localStorage.setItem(key, value);
      return value.length;
    }
    memory.set(key, value);
    return value.length;
  },
  remove(key) {
    if (storageHealth.backend === 'localStorage') window.localStorage.removeItem(key);
    else memory.delete(key);
  },
  keys() {
    if (storageHealth.backend === 'localStorage') {
      const out = [];
      for (let i = 0; i < window.localStorage.length; i++) out.push(window.localStorage.key(i));
      return out;
    }
    return Array.from(memory.keys());
  },
};

export const backendInfo = () => ({
  backend: storageHealth.backend,
  persistent: storageHealth.persistent,
  quotaBytes: estimateQuota(),
});

export function estimateQuota() {
  // Chrome exposes navigator.storage.estimate(); sizes are approximate.
  if (navigator.storage && navigator.storage.estimate) {
    navigator.storage.estimate().then((e) => {
      bus.emit('storage:estimate', { usage: e.usage, quota: e.quota });
    });
  }
  return null;
}

export function usageBytes() {
  let total = 0;
  for (const key of backend.keys()) {
    if (!key || !key.startsWith('ss:')) continue;
    const v = backend.get(key) || '';
    total += key.length + v.length;
  }
  return total * 2; // UTF-16 code units → bytes (approximate)
}

/* --- event bus ------------------------------------------------------------ */
export function createBus() {
  const map = new Map();
  return {
    on(evt, fn) {
      if (!map.has(evt)) map.set(evt, new Set());
      map.get(evt).add(fn);
      return () => map.get(evt)?.delete(fn);
    },
    off(evt, fn) {
      map.get(evt)?.delete(fn);
    },
    emit(evt, payload) {
      map.get(evt)?.forEach((fn) => {
        try {
          fn(payload);
        } catch (err) {
          console.error(`[events] ${evt}`, err);
        }
      });
    },
  };
}
export const bus = createBus();

/* --- ids ------------------------------------------------------------------ */
export const newId = (prefix) => uid(prefix);
export const shortCode = () =>
  Math.random().toString(36).slice(2, 6).toUpperCase() + Math.random().toString(36).slice(2, 4).toUpperCase();

/* --- index ---------------------------------------------------------------- */
const emptyIndex = () => ({ version: SCHEMA_VERSION, activeProjectId: null, projects: [] });

export function readIndex() {
  const raw = safeJSON(backend.get(K.index), null);
  if (!raw || !Array.isArray(raw.projects)) return emptyIndex();
  return { ...emptyIndex(), ...raw };
}

function writeIndex(idx) {
  backend.set(K.index, JSON.stringify(idx));
  bus.emit('index:changed', idx);
}

export function listProjects() {
  return readIndex().projects;
}

export function getActiveProjectId() {
  return readIndex().activeProjectId;
}

export function setActiveProjectId(id) {
  const idx = readIndex();
  idx.activeProjectId = id;
  writeIndex(idx);
  bus.emit('project:activated', id);
}

function upsertIndexEntry(doc) {
  const idx = readIndex();
  const entry = {
    id: doc.id,
    title: doc.title,
    subtitle: doc.subtitle || '',
    kind: doc.kind,
    status: doc.status,
    format: doc.format || '',
    cover: doc.cover || null,
    color: doc.color || null,
    demo: !!doc.demo,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
    stats: projectStats(doc),
  };
  const i = idx.projects.findIndex((p) => p.id === doc.id);
  if (i >= 0) idx.projects[i] = entry;
  else idx.projects.unshift(entry);
  idx.projects.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  if (!idx.activeProjectId) idx.activeProjectId = doc.id;
  writeIndex(idx);
  return entry;
}

export function projectStats(doc) {
  const scenes = doc.scenes?.length || 0;
  const characters = doc.characters?.length || 0;
  const assets = doc.assets?.length || 0;
  const scriptWords = (doc.script?.blocks || []).reduce((n, b) => n + String(b.text || '').trim().split(/\s+/).filter(Boolean).length, 0);
  const runtime = (doc.scenes || []).reduce((n, s) => n + (Number(s.duration) || 0), 0);
  const done = (doc.scenes || []).filter((s) => s.status === 'done').length;
  return { scenes, characters, assets, scriptWords, runtime, done };
}

/* --- raw document storage ------------------------------------------------- */
export function readProjectRaw(id) {
  return safeJSON(backend.get(K.project(id)), null);
}

export function writeProjectRaw(doc, { touch = true } = {}) {
  if (touch) doc.updatedAt = new Date().toISOString();
  doc.version = SCHEMA_VERSION;
  const size = backend.set(K.project(doc.id), JSON.stringify(doc));
  upsertIndexEntry(doc);
  bus.emit('project:written', { id: doc.id, doc, size });
  return doc;
}

export function deleteProjectRaw(id) {
  backend.remove(K.project(id));
  // drop attached files
  for (const key of backend.keys()) {
    if (key && key.startsWith(`ss:file:${id}:`)) backend.remove(key);
  }
  const idx = readIndex();
  idx.projects = idx.projects.filter((p) => p.id !== id);
  if (idx.activeProjectId === id) idx.activeProjectId = idx.projects[0]?.id || null;
  writeIndex(idx);
  bus.emit('project:deleted', id);
}

/* --- file blobs (uploads live beside the project, keyed by asset id) ----- */
export function writeFile(projectId, assetId, dataUrl) {
  return backend.set(K.file(`${projectId}:${assetId}`), dataUrl);
}
export function readFile(projectId, assetId) {
  return backend.get(K.file(`${projectId}:${assetId}`));
}
export function deleteFile(projectId, assetId) {
  backend.remove(K.file(`${projectId}:${assetId}`));
}

/* --- prefs ---------------------------------------------------------------- */
const defaultPrefs = {
  theme: 'midnight',
  layout: 'studio',
  lang: 'pl',
  motion: 'full',
  density: 'comfortable',
  spellcheck: false,
  autosaveMs: 700,
  scriptView: 'screenplay',
  scriptSheet: 'dark',
  defaultModule: 'dashboard',
  reduceMedia: false,
  onboarded: false,
  lastRoute: null,
};

export function readPrefs() {
  const raw = safeJSON(backend.get(K.prefs), null);
  const prefs = { ...defaultPrefs, ...(raw || {}) };
  if (typeof window !== 'undefined') {
    // legacy keys written by the bootstrap script win when prefs are empty
    try {
      if (!raw) {
        prefs.theme = localStorage.getItem('ss-theme') || prefs.theme;
        prefs.layout = localStorage.getItem('ss-layout') || prefs.layout;
        prefs.lang = localStorage.getItem('ss-lang') || prefs.lang;
      }
    } catch (e) { /* ignore */ }
  }
  return prefs;
}

export function writePrefs(patch) {
  const prefs = { ...readPrefs(), ...patch };
  backend.set(K.prefs, JSON.stringify(prefs));
  try {
    localStorage.setItem('ss-theme', prefs.theme);
    localStorage.setItem('ss-layout', prefs.layout);
    localStorage.setItem('ss-lang', prefs.lang);
    if (prefs.motion === 'reduce') localStorage.setItem('ss-motion', 'reduce');
    else localStorage.removeItem('ss-motion');
  } catch (e) { /* private mode */ }
  bus.emit('prefs:changed', prefs);
  return prefs;
}

/* --- project factory ------------------------------------------------------ */
export function blankProject(overrides = {}) {
  const now = new Date().toISOString();
  return {
    version: SCHEMA_VERSION,
    id: newId('proj'),
    code: shortCode(),
    demo: false,
    createdAt: now,
    updatedAt: now,
    title: 'Nowy projekt',
    subtitle: '',
    logline: '',
    kind: 'film',
    format: '16:9 · 24 fps',
    genre: '',
    audience: '',
    language: 'pl',
    status: 'development',
    cover: null,
    color: '#f0b35a',
    style: '',
    durationTarget: 0,
    delivery: { resolution: '1920×1080', fps: 24, aspect: '16:9', audio: '48 kHz / 24-bit' },
    crew: [],
    acts: [
      { id: newId('act'), title: 'Akt I', description: '', color: null },
      { id: newId('act'), title: 'Akt II', description: '', color: null },
      { id: newId('act'), title: 'Akt III', description: '', color: null },
    ],
    chapters: [],
    script: {
      blocks: [],
      versions: [],
      notes: [],
      updatedAt: now,
      cursor: null,
      settings: { view: 'screenplay', font: 'courier', spellcheck: false, zoom: 100 },
    },
    scenes: [],
    characters: [],
    assets: [],
    locations: [],
    shots: [],
    audio: { tracks: [], voices: [], ambient: [], timeline: { lanes: [] } },
    prompts: [],
    notes: [],
    timeline: { zoom: 1, order: [], subtitles: [], transitions: {}, effects: {}, tracks: { video: [], audio: [] }, captions: [] },
    activity: [],
    settings: {
      autoNumberScenes: true,
      defaultDuration: 30,
      defaultStatus: 'idea',
      showNotes: true,
    },
    ...overrides,
  };
}

/* --- in-memory project state (the single source of truth for the UI) ----- */
let currentDoc = null;
let saveTimer = null;
let pendingReason = '';

export function setSaveStatus(state, detail = '') {
  bus.emit('save:status', { state, detail, at: new Date().toISOString() });
}

export function current() {
  return currentDoc;
}

export function openProject(id) {
  flushSave();
  const doc = readProjectRaw(id);
  if (!doc) return null;
  currentDoc = normalizeDoc(doc);
  setActiveProjectId(id);
  bus.emit('project:opened', currentDoc);
  setSaveStatus('saved');
  return currentDoc;
}

/** Defensive upgrade so older exports / partial docs never crash a view. */
export function normalizeDoc(doc) {
  const base = blankProject();
  const out = {
    ...base,
    ...doc,
    script: { ...base.script, ...(doc.script || {}) },
    audio: { tracks: [], voices: [], ambient: [], timeline: { lanes: [] }, ...(doc.audio || {}) },
    timeline: { zoom: 1, order: [], subtitles: [], transitions: {}, effects: {}, tracks: { video: [], audio: [] }, captions: [], ...(doc.timeline || {}) },
    settings: { ...base.settings, ...(doc.settings || {}) },
    delivery: { ...base.delivery, ...(doc.delivery || {}) },
  };
  out.script.blocks = out.script.blocks || [];
  out.script.versions = out.script.versions || [];
  out.script.notes = out.script.notes || [];
  for (const key of ['acts', 'chapters', 'scenes', 'characters', 'assets', 'locations', 'shots', 'prompts', 'notes', 'activity', 'crew']) {
    if (!Array.isArray(out[key])) out[key] = base[key] || [];
  }
  out.audio.tracks = out.audio.tracks || [];
  out.audio.voices = out.audio.voices || [];
  out.audio.ambient = out.audio.ambient || [];
  out.timeline.subtitles = out.timeline.subtitles || [];
  out.timeline.transitions = out.timeline.transitions || {};
  out.timeline.effects = out.timeline.effects || {};
  out.prompts = (out.prompts || []).map((p) => ({ ...p, title: p.title || p.name || 'Prompt' }));
  // heal dangling references (assets/scenes deleted outside their modules)
  const assetIds = new Set(out.assets.map((a) => a.id));
  const sceneIds = new Set(out.scenes.map((s) => s.id));
  const charIds = new Set(out.characters.map((c) => c.id));
  for (const s of out.scenes) {
    s.characterIds = (s.characterIds || []).filter((id) => charIds.has(id));
    s.assetIds = (s.assetIds || []).filter((id) => assetIds.has(id) || String(id).startsWith('file:'));
    s.shotIds = (s.shotIds || []).filter((id) => out.shots.some((sh) => sh.id === id));
  }
  for (const a of out.audio.tracks) {
    if (a.sceneId && !sceneIds.has(a.sceneId)) a.sceneId = null;
    if (a.characterId && !charIds.has(a.characterId)) a.characterId = null;
  }

  /* --- shape migration ---------------------------------------------------
     Seed data, imported files and older exports can carry slightly different
     field names. Everything is folded onto the one contract the views read:
       asset  : description→desc, cat→sub, favorite→fav, kind normalised
       track  : text→line, start→offset, dur→duration, assetId→src/peaks
       prompt : name→title, type→kind
       voice  : built from characters that declare a voice
     This keeps every module honest regardless of where the doc came from. */
  const KIND_FIX = { audio: 'audio', image: 'image', video: 'video', grafika: 'image', wideo: 'video' };
  for (const a of out.assets) {
    if (a.desc == null && a.description != null) a.desc = a.description;
    if (a.sub == null && a.cat != null) a.sub = a.cat;
    if (a.fav == null && a.favorite != null) a.fav = a.favorite;
    a.kind = KIND_FIX[a.kind] || 'image';
    if (a.kind === 'audio') {
      const s2 = String(a.sub || '').toLowerCase();
      if (['ambience', 'ambient', 'amb'].includes(s2)) a.sub = 'ambient';
      else if (['music', 'muzyka'].includes(s2)) a.sub = 'music';
      else if (['voice', 'głos', 'glos'].includes(s2)) a.sub = 'voice';
      else if (['dialogue', 'dialog'].includes(s2)) a.sub = 'dialogue';
      else if (['sfx', 'efekty'].includes(s2)) a.sub = 'sfx';
      else if (['narration', 'narracja'].includes(s2)) a.sub = 'narration';
      else a.sub = a.sub || 'sfx';
    }
    if (a.kind === 'video') a.sub = a.sub || 'wideo sceny';
    a.tags = a.tags || [];
    a.sceneIds = a.sceneIds || [];
    a.characterIds = a.characterIds || [];
  }
  const assetById = new Map(out.assets.map((a) => [a.id, a]));
  for (const t of out.audio.tracks) {
    if (t.line == null && t.text != null) t.line = t.text;
    if (t.offset == null && t.start != null) t.offset = t.start;
    if (t.duration == null && t.dur != null) t.duration = t.dur;
    t.duration = Number(t.duration) || 0;
    t.offset = Number(t.offset) || 0;
    if (!t.src && t.assetId) {
      const a = assetById.get(t.assetId);
      if (a?.src) { t.src = a.src; t.peaks = t.peaks || a.peaks; }
      if (a && !t.duration) t.duration = a.duration || 0;
    }
    if (t.status === 'final' || t.status === 'approved') t.status = 'ready';
    t.volume = t.volume == null ? 0.85 : t.volume;
  }
  for (const p of out.prompts) {
    if (p.kind == null && p.type != null) p.kind = p.type;
    if (p.text == null && p.prompt != null) p.text = p.prompt;
    p.kind = p.kind || 'image';
    p.tags = p.tags || [];
    p.updatedAt = p.updatedAt || p.createdAt || new Date().toISOString();
  }
  for (const n of out.notes) {
    if (n.text == null && n.body != null) n.text = n.body;
    n.tags = n.tags || [];
    n.checklist = n.checklist || [];
  }
  for (const c of out.characters) {
    c.refs = c.refs || [];
    c.relationships = c.relationships || [];
    c.traits = c.traits || [];
    if (c.refs.length && !c.portrait) {
      const face = c.refs.find((r) => r.kind === 'face' && r.src);
      if (face) c.portrait = face.src;
    }
  }
  // voices: keep declared ones, then derive one per speaking character
  const voiceByChar = new Set(out.audio.voices.map((v) => v.characterId).filter(Boolean));
  for (const c of out.characters) {
    if (voiceByChar.has(c.id)) continue;
    if (!c.voice && !c.speech && !c.voiceId) continue;
    const v = {
      id: c.voiceId || `voice-${c.id}`,
      name: c.voiceName || `Głos — ${c.name}`,
      tone: c.voice || '',
      lang: 'pl-PL',
      characterId: c.id,
      characterName: c.name,
      status: 'missing',
      src: null,
      peaks: null,
      notes: c.speech || '',
    };
    out.audio.voices.push(v);
    if (!c.voiceId) { c.voiceId = v.id; c.voiceName = v.name; }
  }
  // ambient: one row per location that has an ambient asset
  for (const a of out.assets) {
    if (a.kind !== 'audio' || a.sub !== 'ambient') continue;
    const scene = out.scenes.find((s2) => (a.sceneIds || []).includes(s2.id));
    const loc = out.locations.find((l) => l.id === scene?.locationId);
    const key = loc?.id || a.id;
    if (out.audio.ambient.some((x) => x.assetId === a.id)) continue;
    out.audio.ambient.push({ id: `amb-${key}-${out.audio.ambient.length}`, location: loc?.name || 'Lokacja bez nazwy', name: a.name, assetId: a.id });
  }
  out.timeline.order = (out.timeline.order || []).filter((id) => sceneIds.has(id));
  for (const id of out.scenes.map((s) => s.id)) if (!out.timeline.order.includes(id)) out.timeline.order.push(id);
  return out;
}

export function createProject(seed) {
  const doc = normalizeDoc(seed || blankProject());
  writeProjectRaw(doc, { touch: false });
  return doc;
}

/* --- mutations ------------------------------------------------------------ */
export function touch(reason = 'edit') {
  if (!currentDoc) return;
  currentDoc.updatedAt = new Date().toISOString();
  pendingReason = pendingReason || reason;
  setSaveStatus('saving');
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => flushSave(), 600);
  bus.emit('project:mutated', { doc: currentDoc, reason });
}

export function flushSave() {
  clearTimeout(saveTimer);
  saveTimer = null;
  if (!currentDoc) return false;
  try {
    writeProjectRaw(currentDoc);
    pendingReason = '';
    setSaveStatus('saved');
    return true;
  } catch (err) {
    console.error('[store] save failed', err);
    setSaveStatus('error', String(err && err.message ? err.message : err));
    return false;
  }
}

export function logActivity(entry) {
  if (!currentDoc) return;
  currentDoc.activity.unshift({
    id: newId('act'),
    at: new Date().toISOString(),
    ...entry,
  });
  currentDoc.activity = currentDoc.activity.slice(0, 200);
  touch('activity');
}

export function snapshotVersion(label) {
  if (!currentDoc) return null;
  const v = {
    id: newId('ver'),
    at: new Date().toISOString(),
    label: label || 'Wersja automatyczna',
    words: (currentDoc.script.blocks || []).reduce((n, b) => n + String(b.text || '').trim().split(/\s+/).filter(Boolean).length, 0),
    blocks: JSON.parse(JSON.stringify(currentDoc.script.blocks || [])),
  };
  currentDoc.script.versions.unshift(v);
  currentDoc.script.versions = currentDoc.script.versions.slice(0, 40);
  touch('version');
  return v;
}

export function restoreVersion(versionId) {
  if (!currentDoc) return false;
  const v = currentDoc.script.versions.find((x) => x.id === versionId);
  if (!v) return false;
  snapshotVersion('Przed przywróceniem wersji');
  currentDoc.script.blocks = JSON.parse(JSON.stringify(v.blocks));
  touch('restore');
  return true;
}

/* --- import / export ------------------------------------------------------ */
export function exportProjectJSON(id = currentDoc?.id) {
  const doc = id === currentDoc?.id ? currentDoc : readProjectRaw(id);
  if (!doc) return null;
  const files = {};
  for (const asset of doc.assets || []) {
    if (asset.fileKey) {
      const dataUrl = readFile(doc.id, asset.fileKey);
      if (dataUrl) files[asset.id] = dataUrl;
    }
  }
  return {
    format: 'story-studio-project',
    schema: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    app: 'STORY STUDIO',
    project: doc,
    files,
  };
}

export function importProjectJSON(payload, { asCopy = true } = {}) {
  if (!payload || payload.format !== 'story-studio-project' || !payload.project) {
    throw new Error('Nieprawidłowy plik projektu (brak nagłówka story-studio-project).');
  }
  const doc = normalizeDoc(payload.project);
  if (asCopy) {
    doc.id = newId('proj');
    doc.code = shortCode();
    doc.title = `${doc.title} (kopia)`;
    doc.demo = false;
    doc.createdAt = new Date().toISOString();
    // remap uploaded files to the new project id
    const fileMap = payload.files || {};
    for (const asset of doc.assets) {
      if (asset.fileKey && fileMap[asset.id]) {
        const newKey = `${asset.id}`;
        writeFile(doc.id, newKey, fileMap[asset.id]);
        asset.fileKey = newKey;
      }
    }
  } else {
    const fileMap = payload.files || {};
    for (const asset of doc.assets) {
      if (asset.fileKey && fileMap[asset.id]) writeFile(doc.id, asset.fileKey, fileMap[asset.id]);
    }
  }
  doc.updatedAt = new Date().toISOString();
  writeProjectRaw(doc, { touch: false });
  return doc;
}

/* --- backup --------------------------------------------------------------- */
export function listBackups() {
  const out = [];
  for (const key of backend.keys()) {
    if (key && key.startsWith('ss:backup:')) {
      const meta = safeJSON(backend.get(key), null);
      if (meta) out.push({ key, ...meta });
    }
  }
  return out.sort((a, b) => new Date(b.at) - new Date(a.at));
}

export function createBackup(label = 'Kopia ręczna') {
  if (!currentDoc) return null;
  const id = `backup:${Date.now()}`;
  const payload = exportProjectJSON(currentDoc.id);
  payload.backup = { id, at: new Date().toISOString(), label, projectId: currentDoc.id, title: currentDoc.title };
  try {
    backend.set(id, JSON.stringify(payload));
  } catch (err) {
    throw new Error('Brak miejsca w localStorage na kopię zapasową. Usuń starsze kopie lub pobierz plik .json.');
  }
  bus.emit('backup:created', { id, label });
  return { id, at: payload.backup.at, label };
}

export function restoreBackup(key) {
  const payload = safeJSON(backend.get(key), null);
  if (!payload) throw new Error('Kopia zapasowa nie została znaleziona.');
  const doc = importProjectJSON(payload, { asCopy: true });
  return doc;
}

export function deleteBackup(key) {
  backend.remove(key);
  bus.emit('backup:created', null);
}

/** Import a backup payload that was downloaded to disk and pasted back in. */
export function importBackupFromFile(payload) {
  if (!payload || typeof payload !== 'object') throw new Error('Nieprawidłowy plik kopii zapasowej.');
  const shaped = payload.format === 'story-studio-project' ? payload : { format: 'story-studio-project', project: payload.doc || payload.project || payload };
  const newDoc = importProjectJSON(shaped, { asCopy: true });
  bus.emit('index:changed', null);
  return newDoc;
}

/** Projects that can be restored from the newest backups. */
export function restorableProjects() {
  return listBackups().map((b) => ({ id: b.id, label: b.backup?.label || b.label || b.id, at: b.at }));
}

/** Remove every STORY STUDIO key from this browser. */
export function purgeAll() {
  for (const key of backend.keys()) {
    if (key && key.startsWith('ss:')) backend.remove(key);
  }
  currentDoc = null;
  bus.emit('index:changed', null);
  return true;
}

/* --- seeds / demo management --------------------------------------------- */
export function hasDemo() {
  return readIndex().projects.some((p) => p.demo);
}

export function seedIfEmpty(seedFactory) {
  const idx = readIndex();
  if (idx.projects.length) return false;
  const demo = seedFactory();
  writeProjectRaw(demo, { touch: false });
  setActiveProjectId(demo.id);
  return true;
}

export const storage = {
  K,
  backend,
  health: storageHealth,
  keys: () => backend.keys(),
  get: (k) => backend.get(k),
  set: (k, v) => backend.set(k, v),
  remove: (k) => backend.remove(k),
  usageBytes,
  clamp,
};
