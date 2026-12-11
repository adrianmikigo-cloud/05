// Endings archive — what the player has seen across runs, and the graph of the
// run that is open right now. Pure functions plus one small storage pair; no DOM.

import { endingLine, finalChoiceLabel } from './credits-engine.js?v=1';
import { migrateSave } from './save-engine.js?v=2';

export const COLLECTION_KEY = 'warsaw-cinematic-endings-v1';
export const COLLECTION_LIMIT = 50;

// Flags carry internal names; the gallery speaks Polish.
export const FLAG_HINT = {
  route: 'droga',
  archive_evidence: 'dowód z archiwum',
  future_date: 'data z przyszłości',
  token_on_tracks: 'żeton na torach',
};

const VALUE_HINT = { map: 'mapa', archive: 'archiwum', depot: 'zajezdnia' };

const CHARACTER_HINT = { zosia: 'Zosia', kuba: 'Kuba', antek: 'Antek', nina: 'Nina', mila: 'Mila', halina: 'Halina' };

export function requirementText(requires = []) {
  return requires.map(requirement => {
    if (requirement.relationship) {
      const who = CHARACTER_HINT[requirement.relationship] || requirement.relationship;
      return `zaufanie ${who} ≥ ${requirement.min}`;
    }
    if (requirement.flag) {
      const flag = FLAG_HINT[requirement.flag] || requirement.flag;
      return requirement.equals !== undefined ? `${flag}: ${VALUE_HINT[requirement.equals] || requirement.equals}` : flag;
    }
    return 'warunek fabularny';
  });
}

// The catalogue is read from the finale's own choices, so a new ending added
// to `data.js` shows up here without a second list to keep in sync.
export function endingOptions(world) {
  const finale = world.missions?.dawn;
  const scene = (finale?.scenes || []).find(item => (item.choices || []).some(choice => choice.end));
  return (scene?.choices || []).filter(choice => choice.end).map(choice => {
    const key = choice.set?.final_choice || choice.id;
    return {
      key,
      id: choice.id,
      label: choice.label,
      short: finalChoiceLabel(key),
      line: endingLine(key),
      requires: choice.requires || [],
      hints: requirementText(choice.requires || []),
    };
  });
}

export function normalizeCollection(data) {
  const items = Array.isArray(data?.items) ? data.items.filter(item => item && typeof item.key === 'string') : [];
  return { version: 1, items: items.slice(-COLLECTION_LIMIT) };
}

export function readCollection(storage = safeStorage()) {
  try {
    const raw = storage?.getItem(COLLECTION_KEY);
    return normalizeCollection(raw ? JSON.parse(raw) : null);
  } catch {
    return { version: 1, items: [] };
  }
}

export function writeCollection(collection, storage = safeStorage()) {
  const clean = normalizeCollection(collection);
  try { storage?.setItem(COLLECTION_KEY, JSON.stringify(clean)); } catch { /* private mode */ }
  return clean;
}

export function recordEnding(state, at = Date.now(), storage = safeStorage()) {
  const key = state?.flags?.final_choice;
  if (!key) return readCollection(storage);
  const collection = readCollection(storage);
  // Reloading a finished save must not inflate the archive: the same ending
  // within an hour of the last one is the same visit, not a new run.
  const last = collection.items[collection.items.length - 1];
  if (last && last.key === key && Math.abs(at - last.at) < 3600000) return collection;
  collection.items.push({ key, at, route: state.flags?.route || '', cipher: state.flags?.cipher_method || '', ending: state.flags?.ending || '' });
  return writeCollection(collection, storage);
}

export function foundKeys(collection) {
  return [...new Set((collection?.items || []).map(item => item.key))];
}

export function collectionSummary(world, collection) {
  const total = endingOptions(world).length;
  const found = foundKeys(collection).length;
  return { found, total, complete: total > 0 && found >= total };
}

export function buildEndingCatalog(world, collection) {
  const found = new Set(foundKeys(collection));
  const latest = new Map();
  for (const item of collection?.items || []) if (!latest.has(item.key)) latest.set(item.key, item);
  return endingOptions(world).map(option => ({
    ...option,
    found: found.has(option.key),
    at: found.has(option.key) ? latest.get(option.key)?.at || 0 : 0,
  }));
}

// ── The run graph ─────────────────────────────────────────────────────────
const LAYOUT = {
  prologue: { x: 60, y: 120 },
  archive: { x: 175, y: 58 },
  depot: { x: 175, y: 182 },
  cipher: { x: 290, y: 120 },
  dawn: { x: 400, y: 120 },
};

const EDGES = [
  ['prologue', 'archive'],
  ['prologue', 'depot'],
  ['archive', 'cipher'],
  ['depot', 'cipher'],
  ['cipher', 'dawn'],
];

export function edgeTaken(from, to, state) {
  const route = state?.flags?.route;
  const completed = state?.completedMissions || [];
  const advanced = completed.includes('cipher') || state?.missionId === 'dawn' || state?.flags?.story_complete;
  if (from === 'prologue') return route === to;
  if (to === 'cipher') return route === from && (completed.includes(from) || state?.missionId === 'cipher' || advanced);
  if (from === 'cipher' && to === 'dawn') return Boolean(advanced);
  return false;
}

export function buildRunGraph(world, state) {
  const current = state?.missionId;
  const completed = state?.completedMissions || [];
  const unlocked = state?.unlockedMissions || [];
  const nodes = (world.missionOrder || Object.keys(world.missions)).map(id => {
    const mission = world.missions[id];
    const position = LAYOUT[id] || { x: 60, y: 120 };
    const done = completed.includes(id);
    return {
      id,
      number: mission?.number || '',
      label: mission?.chapter || mission?.title || id,
      done,
      current: id === current,
      locked: !done && !unlocked.includes(id) && id !== current,
      ...position,
    };
  });
  const edges = EDGES.map(([from, to]) => ({ from, to, taken: edgeTaken(from, to, state) }));
  return { nodes, edges };
}

// ── Save transfer ─────────────────────────────────────────────────────────
export function serializeSave(state) {
  return JSON.stringify({
    kind: 'five-voices-save',
    exportedAt: new Date().toISOString(),
    state,
  }, null, 2);
}

export function parseSave(text) {
  try {
    const data = JSON.parse(text);
    const candidate = data?.state || data;
    const state = migrateSave(candidate);
    if (!state) return null;
    // A save without a known mission is not a save.
    if (!state.missionId) return null;
    return state;
  } catch {
    return null;
  }
}

function safeStorage() {
  try { return globalThis.localStorage || null; } catch { return null; }
}
