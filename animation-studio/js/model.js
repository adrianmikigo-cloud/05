// The data model.
//
// Everything is stored per project, in one JSON document:
//
//   project { id, name, settings, series[], characters[], locations[],
//             worldElements[], assets[], prompts[], tasks[], stories[], notes[] }
//
// Ids are stable and independent from names — renaming anything never breaks a
// reference. Collections are arrays (order matters for scenes and shots) and
// are looked up through the helpers below.

import { newSeed } from './random.js';

/** Short, collision-resistant id with a readable prefix. */
export function uid(prefix = 'id') {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  const tail = Array.from(bytes, (b) => b.toString(36).padStart(2, '0')).join('').slice(0, 8);
  return `${prefix}_${Date.now().toString(36)}${tail}`;
}

export const nowIso = () => new Date().toISOString();

/* ------------------------------------------------------------------ statuses --- */

export const SCENE_STATUS = [
  'idea', 'script', 'storyboard', 'image-required', 'image-generated', 'image-approved',
  'animation-required', 'animation-generated', 'animation-approved',
  'audio-required', 'audio-approved', 'ready-for-editing', 'completed',
];

export const SCENE_STATUS_LABEL = {
  idea: 'Idea',
  script: 'Script ready',
  storyboard: 'Storyboard ready',
  'image-required': 'Image required',
  'image-generated': 'Image generated',
  'image-approved': 'Image approved',
  'animation-required': 'Animation required',
  'animation-generated': 'Animation generated',
  'animation-approved': 'Animation approved',
  'audio-required': 'Audio required',
  'audio-approved': 'Audio approved',
  'ready-for-editing': 'Ready for editing',
  completed: 'Completed',
};

export const EPISODE_STATUS = ['concept', 'story', 'script', 'storyboard', 'images', 'animation', 'audio', 'editing', 'publishing', 'done'];

export const STATUS_TONE = {
  idea: '', script: 'blue', storyboard: 'violet', completed: 'green', done: 'green',
  'image-required': 'yellow', 'animation-required': 'yellow', 'audio-required': 'yellow',
  'ready-for-editing': 'orange', publishing: 'orange',
};

/* ----------------------------------------------------------------- factories --- */

export function makeProject(overrides = {}) {
  const id = overrides.id ?? uid('prj');
  return {
    id,
    name: 'Untitled Project',
    tagline: '',
    description: '',
    genre: 'Cartoon',
    style: 'Classic 2D cartoon, thick outlines, expressive faces, vibrant flat colors, subtle cel shading',
    audience: 'General',
    language: 'English',
    format: '2D animation',
    aspect: '16:9',
    resolution: '1920x1080',
    fps: 24,
    status: 'in-production',
    statusLabel: 'In production',
    logo: null,
    cover: null,
    notes: '',
    references: [],
    createdAt: nowIso(),
    updatedAt: nowIso(),
    series: [],
    characters: [],
    locations: [],
    worldElements: [],
    assets: [],
    prompts: [],
    promptHistory: [],
    tasks: [],
    stories: [],
    production: { autoWizard: null },
    settings: { storyboardLayout: 6, autoSave: true, theme: 'dark' },
    ...overrides,
  };
}

export function makeSeries(overrides = {}) {
  return {
    id: overrides.id ?? uid('ser'),
    name: 'Untitled Series',
    description: '',
    genre: '',
    style: '',
    animationStyle: '2D frame-by-frame',
    language: 'English',
    audience: 'General',
    cover: null,
    logo: null,
    rules: '',
    promptInstructions: '',
    status: 'active',
    seasons: [],
    ...overrides,
  };
}

export function makeSeason(overrides = {}) {
  return {
    id: overrides.id ?? uid('sea'),
    name: 'Season 01',
    description: '',
    order: 1,
    episodes: [],
    ...overrides,
  };
}

export function makeEpisode(overrides = {}) {
  return {
    id: overrides.id ?? uid('ep'),
    name: 'Untitled Episode',
    number: 1,
    description: '',
    duration: 5,
    status: 'concept',
    script: { scenes: [] },
    scenes: [],
    storyId: null,
    editing: { notes: '', subtitles: '', transitions: '', sequence: [] },
    publishing: {
      title: '', description: '', tags: '', hashtags: '', playlist: '',
      scheduledFor: '', pinnedComment: '', social: '',
      checklist: { video: false, audio: false, subtitles: false, thumbnail: false, description: false, license: false, playback: false },
    },
    thumbnail: null,
    createdAt: nowIso(),
    ...overrides,
  };
}

export function makeScene(overrides = {}) {
  return {
    id: overrides.id ?? uid('sc'),
    name: 'Untitled Scene',
    number: 1,
    locationId: null,
    characterIds: [],
    summary: '',
    status: 'idea',
    duration: 30,
    continuity: '',
    notes: '',
    shots: [],
    audio: { music: '', sfx: '', dialogue: [] },
    ...overrides,
  };
}

export function makeShot(overrides = {}) {
  return {
    id: overrides.id ?? uid('sh'),
    number: 1,
    description: '',
    cameraAngle: 'Eye level',
    shotSize: 'Medium shot',
    characterIds: [],
    action: '',
    expression: '',
    dialogue: '',
    sfx: '',
    duration: 3,
    animationNotes: '',
    imagePrompt: '',
    animationPrompt: '',
    imageAssetId: null,
    animationAssetId: null,
    startFrameAssetId: null,
    endFrameAssetId: null,
    motionCategory: 'Gesture',
    animationApproved: false,
    approved: false,
    ...overrides,
  };
}

export function makeCharacter(overrides = {}) {
  return {
    id: overrides.id ?? uid('ch'),
    name: 'New Character',
    species: '',
    age: '',
    gender: '',
    role: 'Supporting',
    personality: '',
    background: '',
    storyFunction: '',
    catchphrases: '',
    relationships: [],
    voice: { name: '', pitch: 'medium', tone: '', accent: '', speed: 'normal', emotion: '', reference: '', sampleAssetId: null },
    visual: {
      head: '', eyes: '', nose: '', mouth: '', body: '', proportions: '',
      height: '', clothing: '', accessories: '', colors: '', features: '',
    },
    references: [],
    primaryReferenceId: null,
    designApproved: false,
    designLocked: false,
    consistencyMode: 'strict',
    consistencyProfile: '',
    notes: '',
    tags: [],
    ...overrides,
  };
}

export function makeLocation(overrides = {}) {
  return {
    id: overrides.id ?? uid('loc'),
    name: 'New Location',
    type: 'Exterior',
    description: '',
    interior: true,
    timeOfDay: 'day',
    lighting: '',
    colors: '',
    architecture: '',
    objects: '',
    layout: '',
    viewpoints: '',
    continuity: '',
    references: [],
    primaryReferenceId: null,
    ...overrides,
  };
}

export function makeWorldElement(overrides = {}) {
  return {
    id: overrides.id ?? uid('wld'),
    name: 'New Element',
    kind: 'Place',
    description: '',
    parentId: null,
    relatedCharacterIds: [],
    notes: '',
    references: [],
    ...overrides,
  };
}

export function makeStory(overrides = {}) {
  return {
    id: overrides.id ?? uid('story'),
    title: 'Untitled Story',
    logline: '',
    outline: {
      hook: '', situation: '', motivation: '', complication: '', escalation: '',
      twist: '', punchline: '', postCredits: '',
    },
    structure: 'unexpected-twist',
    promptUsed: '',
    createdAt: nowIso(),
    ...overrides,
  };
}

export function makeTask(overrides = {}) {
  return {
    id: overrides.id ?? uid('task'),
    title: '',
    stage: 'story',
    episodeId: null,
    due: '',
    priority: 'normal',
    done: false,
    createdAt: nowIso(),
    ...overrides,
  };
}

export function makeAsset(overrides = {}) {
  return {
    id: overrides.id ?? uid('asset'),
    name: 'Untitled asset',
    kind: 'image',
    mime: '',
    size: 0,
    storageId: null,
    dataUrl: null,
    folder: 'IMAGES',
    tags: [],
    description: '',
    favorite: false,
    links: { projectId: null, seriesId: null, episodeId: null, sceneId: null, characterId: null, locationId: null },
    createdAt: nowIso(),
    ...overrides,
  };
}

export function makePrompt(overrides = {}) {
  return {
    id: overrides.id ?? uid('prompt'),
    name: 'Untitled prompt',
    category: 'image',
    platform: 'general',
    template: '',
    variables: [],
    tags: [],
    example: '',
    createdAt: nowIso(),
    ...overrides,
  };
}

/* ------------------------------------------------------------------ lookups --- */

export const allSeasons = (project) => (project?.series ?? []).flatMap((s) => s.seasons ?? []);
export const allEpisodes = (project) => allSeasons(project).flatMap((season) => season.episodes ?? []);
export const allScenes = (project) => allEpisodes(project).flatMap((ep) => ep.scenes ?? []);
export const allShots = (project) => allScenes(project).flatMap((scene) => scene.shots ?? []);

/**
 * The episode a module should open when no explicit id is given: the one with
 * the most production work in it, so the studio never lands on a blank page.
 */
export function focusEpisode(project) {
  const episodes = allEpisodes(project);
  if (!episodes.length) return null;
  let best = episodes[0];
  let bestScore = -1;
  for (const episode of episodes) {
    const scenes = episode.scenes ?? [];
    const shots = scenes.reduce((n, scene) => n + (scene.shots ?? []).length, 0);
    const score = scenes.length * 10 + shots * 3 + (episode.description ? 4 : 0) + (episode.thumbnail ? 2 : 0);
    if (score > bestScore) { best = episode; bestScore = score; }
  }
  return best;
}

export function findSeries(project, id) {
  return (project?.series ?? []).find((s) => s.id === id) ?? null;
}

export function findSeason(project, id) {
  for (const series of project?.series ?? []) {
    for (const season of series.seasons ?? []) {
      if (season.id === id) return { series, season };
    }
  }
  return null;
}

export function findEpisode(project, id) {
  for (const series of project?.series ?? []) {
    for (const season of series.seasons ?? []) {
      const episode = (season.episodes ?? []).find((e) => e.id === id);
      if (episode) return { series, season, episode };
    }
  }
  return null;
}

export function findScene(project, id) {
  for (const series of project?.series ?? []) {
    for (const season of series.seasons ?? []) {
      for (const episode of season.episodes ?? []) {
        const scene = (episode.scenes ?? []).find((s) => s.id === id);
        if (scene) return { series, season, episode, scene };
      }
    }
  }
  return null;
}

export function findShot(project, id) {
  for (const series of project?.series ?? []) {
    for (const season of series.seasons ?? []) {
      for (const episode of season.episodes ?? []) {
        for (const scene of episode.scenes ?? []) {
          const shot = (scene.shots ?? []).find((s) => s.id === id);
          if (shot) return { series, season, episode, scene, shot };
        }
      }
    }
  }
  return null;
}

export const characterById = (project, id) => (project?.characters ?? []).find((c) => c.id === id) ?? null;
export const locationById = (project, id) => (project?.locations ?? []).find((l) => l.id === id) ?? null;
export const assetById = (project, id) => (project?.assets ?? []).find((a) => a.id === id) ?? null;

export function resolveAssetRef(project, ref) {
  if (!ref) return null;
  return (project?.assets ?? []).find((a) => a.id === ref) ?? null;
}

/** Deterministic IDs for the demo content so the sample data is stable. */
export function demoId(kind, key) {
  const clean = String(key).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  return `${kind}_demo_${clean}`;
}

export { newSeed };

/* -------------------------------------------------------------------- stats --- */

/**
 * Everything on the dashboard is computed here from the real data — there are
 * no hand-written numbers anywhere in the UI.
 */
export function productionStats(project) {
  const series = project?.series ?? [];
  const seasons = allSeasons(project);
  const episodes = allEpisodes(project);
  const scenes = allScenes(project);
  const shots = allShots(project);

  const status = (scene, list) => list.includes(scene.status);
  const missingDialogue = scenes.filter((scene) =>
    (scene.shots ?? []).some((shot) => shot.dialogue && !(scene.audio?.dialogue ?? []).some((line) => line.shotId === shot.id && line.assetId)),
  ).length;
  const missingAudio = scenes.filter((scene) => {
    const hasDialogue = (scene.audio?.dialogue ?? []).length > 0;
    const hasSfx = Boolean(scene.audio?.sfx);
    return hasDialogue && !hasSfx;
  }).length;

  const imageApproved = scenes.filter((scene) => status(scene, ['image-approved', 'animation-required', 'animation-generated', 'animation-approved', 'audio-required', 'audio-approved', 'ready-for-editing', 'completed'])).length;
  const animationApproved = scenes.filter((scene) => status(scene, ['animation-approved', 'audio-required', 'audio-approved', 'ready-for-editing', 'completed'])).length;
  const completedScenes = scenes.filter((scene) => scene.status === 'completed').length;

  const readyForEditing = episodes.filter((ep) => {
    const epScenes = ep.scenes ?? [];
    return epScenes.length > 0 && epScenes.every((scene) => status(scene, ['ready-for-editing', 'completed']));
  }).length;

  const completedEpisodes = episodes.filter((ep) => ep.status === 'done').length;

  const readiness = scenes.length === 0 ? 0 : Math.round(
    (scenes.reduce((sum, scene) => sum + sceneProgress(scene), 0) / scenes.length) * 100,
  );

  return {
    projects: 1,
    series: series.length,
    seasons: seasons.length,
    episodes: episodes.length,
    scenes: scenes.length,
    shots: shots.length,
    characters: (project?.characters ?? []).length,
    locations: (project?.locations ?? []).length,
    assets: (project?.assets ?? []).length,
    inProduction: episodes.filter((ep) => !['done'].includes(ep.status)).length,
    completedEpisodes,
    scenesWaitingImages: scenes.filter((scene) => status(scene, ['storyboard', 'image-required'])).length,
    scenesWaitingAnimation: scenes.filter((scene) => status(scene, ['image-approved', 'image-generated', 'animation-required'])).length,
    imageApproved,
    animationApproved,
    missingDialogue,
    missingAudio,
    readyForEditing,
    completedScenes,
    readiness,
  };
}

/** How far one scene has travelled through the pipeline, 0..1. */
export function sceneProgress(scene) {
  if (!scene) return 0;
  if (scene.status === 'completed') return 1;
  const index = SCENE_STATUS.indexOf(scene.status);
  return index < 0 ? 0 : index / (SCENE_STATUS.length - 1);
}

export function episodeProgress(episode) {
  const scenes = episode?.scenes ?? [];
  if (!scenes.length) return 0;
  return Math.round((scenes.reduce((sum, scene) => sum + sceneProgress(scene), 0) / scenes.length) * 100);
}

/**
 * What is actually missing from an episode — used by the episode overview and
 * the export checklist. Each entry is a real, countable requirement.
 */
export function episodeGaps(project, episode) {
  const scenes = episode?.scenes ?? [];
  const shots = scenes.flatMap((scene) => scene.shots ?? []);
  const gaps = [];
  const push = (ok, label, count) => { if (!ok) gaps.push({ label, count }); };

  push(Boolean(episode?.description), 'Episode description', 1);
  push(scenes.length > 0, 'Scenes', 0);
  push(shots.length > 0, 'Storyboard shots', 0);
  push(shots.every((shot) => shot.imagePrompt), 'Image prompts', shots.filter((shot) => !shot.imagePrompt).length);
  push(shots.every((shot) => shot.animationPrompt), 'Animation prompts', shots.filter((shot) => !shot.animationPrompt).length);
  push(shots.filter((shot) => shot.dialogue).every((shot) => (scenes.find((s) => s.shots.includes(shot))?.audio?.dialogue ?? []).some((line) => line.shotId === shot.id && line.assetId)), 'Recorded dialogue', scenes.length);
  push(Boolean(episode?.publishing?.title), 'Publishing title', 1);
  push(Boolean(episode?.thumbnail), 'Thumbnail', 1);
  const checklist = episode?.publishing?.checklist ?? {};
  push(Object.values(checklist).every(Boolean), 'Publishing checklist', Object.values(checklist).filter((v) => !v).length);
  return gaps;
}

/** Character appearances across the whole project. */
export function characterAppearances(project, characterId) {
  const out = [];
  for (const series of project?.series ?? []) {
    for (const season of series.seasons ?? []) {
      for (const episode of season.episodes ?? []) {
        for (const scene of episode.scenes ?? []) {
          const inScene = (scene.characterIds ?? []).includes(characterId);
          const shots = (scene.shots ?? []).filter((shot) => (shot.characterIds ?? []).includes(characterId));
          if (inScene || shots.length) {
            out.push({ series, season, episode, scene, shots });
          }
        }
      }
    }
  }
  return out;
}

/** Locations used where — same idea, for continuity. */
export function locationUsage(project, locationId) {
  const out = [];
  for (const series of project?.series ?? []) {
    for (const season of series.seasons ?? []) {
      for (const episode of season.episodes ?? []) {
        for (const scene of episode.scenes ?? []) {
          if (scene.locationId === locationId) out.push({ series, season, episode, scene });
        }
      }
    }
  }
  return out;
}
