// Storage.
//
// Two stores:
//   state  — one JSON document per project, under the key `project:<id>`,
//            plus a small `meta` document that only lists project ids.
//   blobs  — uploaded files, keyed by asset id.
//
// IndexedDB is the source of truth for everything heavy; localStorage holds
// only UI preferences (active project, open section) where the format is tiny
// and losing it is harmless.

const DB_NAME = 'animation-studio';
const DB_VERSION = 1;
const STATE = 'state';
const BLOBS = 'blobs';
const PREF_KEY = 'animation-studio:prefs';

let dbPromise = null;

function openDb() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
      reject(new Error('This browser has no IndexedDB, so projects cannot be stored locally.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STATE)) db.createObjectStore(STATE);
      if (!db.objectStoreNames.contains(BLOBS)) db.createObjectStore(BLOBS);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Could not open the local database.'));
    request.onblocked = () => reject(new Error('The database is blocked by another tab. Close other tabs and reload.'));
  });
  return dbPromise;
}

function tx(store, mode, work) {
  return openDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        const transaction = db.transaction(store, mode);
        const objectStore = transaction.objectStore(store);
        let result;
        try {
          result = work(objectStore);
        } catch (error) {
          reject(error);
          return;
        }
        transaction.oncomplete = () => resolve(result?.result ?? result);
        transaction.onerror = () => reject(transaction.error ?? new Error('Storage transaction failed.'));
        transaction.onabort = () => reject(transaction.error ?? new Error('Storage transaction aborted.'));
      }),
  );
}

const req = (request) => new Promise((resolve, reject) => {
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});

/* ------------------------------------------------------------------ projects --- */

export const projectKey = (id) => `project:${id}`;

export async function listProjectIds() {
  const ids = await tx(STATE, 'readonly', (store) => req(store.get('meta')));
  return Array.isArray(ids) ? ids : [];
}

export async function saveMeta(ids) {
  await tx(STATE, 'readwrite', (store) => store.put([...new Set(ids)], 'meta'));
}

export async function loadProject(id) {
  return tx(STATE, 'readonly', (store) => req(store.get(projectKey(id))));
}

export async function saveProject(project) {
  await tx(STATE, 'readwrite', (store) => store.put(project, projectKey(project.id)));
}

export async function deleteProjectRecord(id) {
  await tx(STATE, 'readwrite', (store) => store.delete(projectKey(id)));
}

/* --------------------------------------------------------------------- blobs --- */

export async function putBlob(id, blob) {
  await tx(BLOBS, 'readwrite', (store) => store.put(blob, id));
  return id;
}

export async function getBlob(id) {
  return tx(BLOBS, 'readonly', (store) => req(store.get(id)));
}

export async function deleteBlob(id) {
  await tx(BLOBS, 'readwrite', (store) => store.delete(id));
}

export async function countBlobs() {
  await openDb();
  return tx(BLOBS, 'readonly', (store) => req(store.count()));
}

/* -------------------------------------------------------------------- memory --- */

/** Object URLs are cached per asset id so the same file renders once. */
const urlCache = new Map();

export async function blobUrl(id) {
  if (!id) return null;
  if (urlCache.has(id)) return urlCache.get(id);
  const blob = await getBlob(id);
  if (!blob) return null;
  const url = URL.createObjectURL(blob);
  urlCache.set(id, url);
  return url;
}

export function forgetBlobUrl(id) {
  const url = urlCache.get(id);
  if (url) URL.revokeObjectURL(url);
  urlCache.delete(id);
}

export async function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error('Could not read that file.'));
    reader.readAsDataURL(file);
  });
}

/** Rough storage estimate, for the sidebar meter. */
export async function storageEstimate() {
  if (!navigator.storage?.estimate) return null;
  try {
    const { usage = 0, quota = 0 } = await navigator.storage.estimate();
    return { usage, quota };
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------- prefs --- */

export function readPrefs() {
  try {
    return JSON.parse(localStorage.getItem(PREF_KEY) ?? '{}') ?? {};
  } catch {
    return {};
  }
}

export function writePrefs(patch) {
  try {
    localStorage.setItem(PREF_KEY, JSON.stringify({ ...readPrefs(), ...patch }));
  } catch {
    /* private mode — preferences simply do not persist */
  }
}

/* ------------------------------------------------------------------ transfer --- */

/**
 * Full backup: every project plus every blob, as base64 inside one JSON file.
 * Assets written by hand as data URLs (demo content) are kept as they are.
 */
export async function exportEverything(projects) {
  const assets = {};
  for (const project of projects) {
    for (const asset of Object.values(project.assets ?? {})) {
      if (!asset.storageId || assets[asset.storageId]) continue;
      const blob = await getBlob(asset.storageId);
      if (!blob) continue;
      assets[asset.storageId] = {
        type: blob.type || 'application/octet-stream',
        data: await blobToBase64(blob),
      };
    }
  }
  return { format: 'universal-animation-studio', version: 1, exportedAt: new Date().toISOString(), projects, assets };
}

export function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
    reader.onerror = () => reject(reader.error ?? new Error('Could not encode a file.'));
    reader.readAsDataURL(blob);
  });
}

export function base64ToBlob(base64, type) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type });
}

/** Keys that are guaranteed to survive a JSON round-trip. */
export async function importBackup(payload) {
  if (payload?.format !== 'universal-animation-studio' || !Array.isArray(payload.projects)) {
    throw new Error('That file is not a Universal Animation Studio backup.');
  }
  for (const [id, asset] of Object.entries(payload.assets ?? {})) {
    if (!asset?.data) continue;
    await putBlob(id, base64ToBlob(asset.data, asset.type));
  }
  return payload.projects;
}
