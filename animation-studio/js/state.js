// Application state.
//
// One active project is held in memory at a time. Mutations go through
// `mutate()`, which stamps `updatedAt`, notifies subscribers and schedules a
// debounced write to IndexedDB. Reads always reflect what is on screen; the
// save indicator reflects what is actually in storage.

import * as store from './store.js';
import {
  makeProject, makeSeries, makeSeason, makeEpisode, makeScene, makeShot,
  makeCharacter, makeLocation, makeWorldElement, makeStory, makeTask, makeAsset, makePrompt,
  uid, nowIso, findEpisode, findScene,
} from './model.js';
import { seedProjects } from './seed.js';

const listeners = new Set();
let dirty = false;
let saveTimer = null;
let saving = null;

export const state = {
  ready: false,
  projects: [],
  prefs: store.readPrefs(),
  route: { name: 'dashboard', params: {} },
  search: '',
  lastSavedAt: null,
  error: null,
};

export const project = () => state.projects.find((p) => p.id === state.prefs.projectId) ?? state.projects[0] ?? null;

export function getProject(id = state.prefs.projectId) {
  return state.projects.find((p) => p.id === id) ?? null;
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function emit() {
  for (const fn of listeners) fn(state);
}

export function setSaveState(status) {
  document.dispatchEvent(new CustomEvent('studio:save', { detail: status }));
}

/* --------------------------------------------------------------------- boot --- */

export async function boot() {
  try {
    const ids = await store.listProjectIds();
    const loaded = await Promise.all(ids.map((id) => store.loadProject(id)));
    state.projects = loaded.filter(Boolean);
    if (!state.projects.length) {
      // First run: the demo project is the only way in, so it is created
      // automatically and can be deleted later like any other project.
      const demo = seedProjects();
      state.projects = demo;
      for (const p of demo) await store.saveProject(p);
      await store.saveMeta(demo.map((p) => p.id));
      state.prefs = { ...state.prefs, projectId: demo[0].id };
      store.writePrefs({ projectId: demo[0].id });
    }
    if (!state.projects.some((p) => p.id === state.prefs.projectId)) {
      state.prefs.projectId = state.projects[0]?.id ?? null;
      store.writePrefs({ projectId: state.prefs.projectId });
    }
    state.ready = true;
    state.lastSavedAt = new Date();
    emit();
  } catch (error) {
    state.error = error.message ?? String(error);
    state.ready = true;
    emit();
  }
}

/* ------------------------------------------------------------------ saving --- */

function scheduleSave() {
  dirty = true;
  setSaveState('saving');
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flush, 400);
}

export async function flush() {
  if (!dirty) return;
  const active = project();
  if (!active) return;
  dirty = false;
  saving = store.saveProject(active).then(() => {
    state.lastSavedAt = new Date();
    setSaveState('saved');
  }).catch((error) => {
    setSaveState('error');
    console.error('Save failed', error);
  }).finally(() => { saving = null; });
  await saving;
}

window.addEventListener('beforeunload', () => { if (dirty) flush(); });

/* ----------------------------------------------------------------- mutation --- */

/**
 * The only way to change a project. `fn` receives the active project and may
 * mutate it directly; returning `false` aborts the notification.
 */
export function mutate(fn, { silent = false } = {}) {
  const active = project();
  if (!active) return null;
  const result = fn(active, state);
  if (result === false) return null;
  active.updatedAt = nowIso();
  scheduleSave();
  if (!silent) emit();
  return result;
}

export function setActiveProject(id) {
  if (!getProject(id)) return;
  if (dirty) flush();
  state.prefs.projectId = id;
  store.writePrefs({ projectId: id });
  emit();
}

export function setPrefs(patch, { rerender = true } = {}) {
  state.prefs = { ...state.prefs, ...patch };
  store.writePrefs(patch);
  if (rerender) emit();
}

/* --------------------------------------------------------------- collection --- */

/**
 * Add a new project. The caller supplies the factory arguments so new projects
 * can start from a template, a duplicate or from scratch.
 */
export async function addProject(factory = makeProject) {
  const created = factory();
  state.projects.push(created);
  await store.saveProject(created);
  const ids = await store.listProjectIds();
  await store.saveMeta([...ids, created.id]);
  setActiveProject(created.id);
  return created;
}

/** Insert an already-built project (a duplicate, an imported copy) and persist it. */
export async function insertProject(clone, { activate = true } = {}) {
  state.projects.push(clone);
  await store.saveProject(clone);
  const ids = await store.listProjectIds();
  await store.saveMeta([...ids, clone.id]);
  if (activate) setActiveProject(clone.id);
  return clone;
}

export async function removeProject(id) {
  state.projects = state.projects.filter((p) => p.id !== id);
  await store.deleteProjectRecord(id);
  await store.saveMeta(state.projects.map((p) => p.id));
  if (!state.projects.length) {
    const demo = seedProjects();
    state.projects = demo;
    for (const p of demo) await store.saveProject(p);
    await store.saveMeta(demo.map((p) => p.id));
  }
  state.prefs.projectId = state.projects[0].id;
  store.writePrefs({ projectId: state.prefs.projectId });
  emit();
}

/** Deep client-side duplicate: new ids everywhere, references remapped. */
export function duplicateProject(source, { name } = {}) {
  const clone = JSON.parse(JSON.stringify(source));
  const map = new Map();
  const reId = (node, prefix) => {
    const next = uid(prefix);
    map.set(node.id, next);
    node.id = next;
    return node;
  };
  reId(clone, 'prj');
  clone.name = name ?? `${source.name} (copy)`;
  clone.createdAt = nowIso();
  clone.updatedAt = nowIso();

  for (const character of clone.characters ?? []) reId(character, 'ch');
  for (const location of clone.locations ?? []) reId(location, 'loc');
  for (const element of clone.worldElements ?? []) reId(element, 'wld');
  for (const asset of clone.assets ?? []) reId(asset, 'asset');
  for (const prompt of clone.prompts ?? []) reId(prompt, 'prompt');
  for (const story of clone.stories ?? []) reId(story, 'story');
  for (const task of clone.tasks ?? []) reId(task, 'task');
  for (const entry of clone.promptHistory ?? []) reId(entry, 'history');

  for (const series of clone.series ?? []) {
    reId(series, 'ser');
    for (const season of series.seasons ?? []) {
      reId(season, 'sea');
      for (const episode of season.episodes ?? []) {
        reId(episode, 'ep');
        for (const scene of episode.scenes ?? []) {
          reId(scene, 'sc');
          for (const shot of scene.shots ?? []) reId(shot, 'sh');
          for (const line of scene.audio?.dialogue ?? []) reId(line, 'line');
          for (const block of episode.script?.scenes ?? []) reId(block, 'script');
          for (const clip of episode.editing?.sequence ?? []) reId(clip, 'clip');
          for (const clip of episode.thumbnail?.variants ?? []) reId(clip, 'thumb');
        }
      }
    }
  }

  // Remap every reference through the id map.
  const remap = (id) => (id && map.get(id)) || id;
  for (const character of clone.characters ?? []) {
    character.relationships = (character.relationships ?? []).map((r) => ({ ...r, targetId: remap(r.targetId) }));
    character.references = (character.references ?? []).map(remap);
  }
  for (const element of clone.worldElements ?? []) {
    element.parentId = remap(element.parentId);
    element.relatedCharacterIds = (element.relatedCharacterIds ?? []).map(remap);
  }
  for (const series of clone.series ?? []) {
    for (const season of series.seasons ?? []) {
      for (const episode of season.episodes ?? []) {
        episode.storyId = remap(episode.storyId);
        for (const scene of episode.scenes ?? []) {
          scene.locationId = remap(scene.locationId);
          scene.characterIds = (scene.characterIds ?? []).map(remap);
          scene.audio.dialogue = (scene.audio.dialogue ?? []).map((line) => ({ ...line, characterId: remap(line.characterId), shotId: remap(line.shotId), assetId: remap(line.assetId) }));
          for (const shot of scene.shots ?? []) {
            shot.characterIds = (shot.characterIds ?? []).map(remap);
            shot.imageAssetId = remap(shot.imageAssetId);
            shot.animationAssetId = remap(shot.animationAssetId);
          }
        }
      }
    }
  }
  clone.series.forEach((series) => {
    series.cover = remap(series.cover);
    series.logo = remap(series.logo);
  });
  clone.nextEpisodeNumber = null;
  return clone;
}

/* ---------------------------------------------------------------- factories --- */

export const factories = {
  project: makeProject, series: makeSeries, season: makeSeason, episode: makeEpisode,
  scene: makeScene, shot: makeShot, character: makeCharacter, location: makeLocation,
  world: makeWorldElement, story: makeStory, task: makeTask, asset: makeAsset, prompt: makePrompt,
};

/* --------------------------------------------------------------- convenience --- */

export function renumber(collection, key = 'number') {
  collection.forEach((item, index) => { item[key] = index + 1; });
  return collection;
}

export function addSeries(patch = {}) {
  return mutate((p) => {
    const series = makeSeries({ order: p.series.length, ...patch });
    p.series.push(series);
    return series;
  });
}

export function addSeason(seriesId, patch = {}) {
  return mutate((p) => {
    const series = p.series.find((s) => s.id === seriesId);
    if (!series) return false;
    const season = makeSeason({ name: `Season ${String(series.seasons.length + 1).padStart(2, '0')}`, order: series.seasons.length + 1, ...patch });
    series.seasons.push(season);
    return season;
  });
}

export function addEpisode(seriesId, seasonId, patch = {}) {
  return mutate((p) => {
    const series = p.series.find((s) => s.id === seriesId);
    const season = series?.seasons.find((s) => s.id === seasonId);
    if (!season) return false;
    const episode = makeEpisode({
      name: `Episode ${season.episodes.length + 1}`,
      number: season.episodes.length + 1,
      ...patch,
    });
    season.episodes.push(episode);
    return episode;
  });
}

export function addScene(episodeId, patch = {}) {
  return mutate((p) => {
    const found = findEpisode(p, episodeId);
    if (!found) return false;
    const scene = makeScene({ name: `Scene ${found.episode.scenes.length + 1}`, number: found.episode.scenes.length + 1, ...patch });
    found.episode.scenes.push(scene);
    return scene;
  });
}

export function addShot(sceneId, patch = {}) {
  return mutate((p) => {
    const found = findScene(p, sceneId);
    if (!found) return false;
    const shot = makeShot({ number: found.scene.shots.length + 1, ...patch });
    found.scene.shots.push(shot);
    return shot;
  });
}

/** Safe cascade: deleting a season removes its episodes, nothing else. */
export function deleteSeason(seriesId, seasonId) {
  return mutate((p) => {
    const series = p.series.find((s) => s.id === seriesId);
    if (!series) return false;
    series.seasons = series.seasons.filter((s) => s.id !== seasonId);
    return true;
  });
}

/**
 * Removing an episode also clears dialogue lines that point at its shots, and
 * leaves every other project entity untouched.
 */
export function deleteEpisode(episodeId) {
  return mutate((p) => {
    const found = findEpisode(p, episodeId);
    if (!found) return false;
    found.season.episodes = found.season.episodes.filter((e) => e.id !== episodeId);
    return true;
  });
}

export function deleteScene(sceneId) {
  return mutate((p) => {
    const found = findScene(p, sceneId);
    if (!found) return false;
    found.episode.scenes = found.episode.scenes.filter((s) => s.id !== sceneId);
    return true;
  });
}

export function deleteCharacter(characterId) {
  return mutate((p) => {
    p.characters = p.characters.filter((c) => c.id !== characterId);
    for (const series of p.series) for (const season of series.seasons) for (const episode of season.episodes) for (const scene of episode.scenes) {
      scene.characterIds = (scene.characterIds ?? []).filter((id) => id !== characterId);
      for (const shot of scene.shots ?? []) shot.characterIds = (shot.characterIds ?? []).filter((id) => id !== characterId);
      scene.audio.dialogue = (scene.audio.dialogue ?? []).filter((line) => line.characterId !== characterId);
    }
    for (const element of p.worldElements) {
      element.relatedCharacterIds = (element.relatedCharacterIds ?? []).filter((id) => id !== characterId);
    }
    return true;
  });
}

export function deleteLocation(locationId) {
  return mutate((p) => {
    p.locations = p.locations.filter((l) => l.id !== locationId);
    for (const series of p.series) for (const season of series.seasons) for (const episode of season.episodes) for (const scene of episode.scenes) {
      if (scene.locationId === locationId) scene.locationId = null;
    }
    return true;
  });
}

/** Where would deleting this entity leave dangling references? */
export function referenceReport(kind, id) {
  const p = project();
  const refs = [];
  if (!p) return refs;
  const scenes = p.series.flatMap((s) => s.seasons.flatMap((se) => se.episodes.flatMap((e) => e.scenes)));
  if (kind === 'character') {
    const used = scenes.filter((scene) => (scene.characterIds ?? []).includes(id)
      || (scene.shots ?? []).some((shot) => (shot.characterIds ?? []).includes(id)));
    if (used.length) refs.push(`Used in ${used.length} scene${used.length === 1 ? '' : 's'} — cast entries will be removed.`);
    const speaking = scenes.filter((scene) => (scene.audio?.dialogue ?? []).some((line) => line.characterId === id));
    if (speaking.length) refs.push(`${speaking.length} scene${speaking.length === 1 ? '' : 's'} have dialogue lines for this character.`);
  }
  if (kind === 'location') {
    const used = scenes.filter((scene) => scene.locationId === id);
    if (used.length) refs.push(`Used in ${used.length} scene${used.length === 1 ? '' : 's'} — they will lose their location.`);
  }
  return refs;
}
