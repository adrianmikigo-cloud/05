// Situation engine — the small "what is happening right now" layer.
// Everything here is derived from the story state, so the UI never invents facts.

import { getFoundEvidence } from './evidence-engine.js?v=2';
import { objectiveProgress } from './state-engine.js?v=2';
import { isMissionUnlocked } from './mission-engine.js?v=2';

export const PHASES = {
  night: { id: 'night', icon: '☾', label: 'Noc' },
  predawn: { id: 'predawn', icon: '◐', label: 'Przedświt' },
  day: { id: 'day', icon: '☀', label: 'Dzień' },
  dusk: { id: 'dusk', icon: '◑', label: 'Zmierzch' },
};

export const TENSION = {
  1: 'Spokój',
  2: 'Czujność',
  3: 'Napięcie',
  4: 'Stawka rośnie',
  5: 'Finał',
};

const STOPWORDS = new Set(['i', 'w', 'we', 'z', 'ze', 'na', 'nad', 'pod', 'po', 'do', 'od', 'ku', 'przy', 'o', 'u', 'a', 'oraz']);

// Polish place-name casing: keep prepositions lowercase ("Most nad Wisłą").
export function titleCase(text = '') {
  return String(text).toLowerCase().replace(/(^|[\s-])([a-ząćęłńóśźż])([a-ząćęłńóśźż]*)/g, (match, lead, first, rest, offset, whole) => {
    const word = first + rest;
    if (lead === ' ' && STOPWORDS.has(word) && offset > 0) return lead + word;
    return lead + first.toLocaleUpperCase('pl') + rest;
  });
}

export function parseLocation(text = '') {
  const clock = String(text).match(/(\d{1,2}):(\d{2})/);
  const time = clock ? `${clock[1].padStart(2, '0')}:${clock[2]}` : '';
  const place = String(text).split('·')[0].replace(/\s+/g, ' ').trim();
  return { place, time };
}

export function phaseFor(time = '') {
  const match = String(time).match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return PHASES.night;
  const minutes = Number(match[1]) * 60 + Number(match[2]);
  if (minutes >= 240 && minutes < 360) return PHASES.predawn; // 04:00–05:59
  if (minutes >= 360 && minutes < 1080) return PHASES.day; // 06:00–17:59
  if (minutes >= 1080 && minutes < 1320) return PHASES.dusk; // 18:00–21:59
  return PHASES.night;
}

// Tension follows the act the player is in, and rises one step on a scene that
// asks for a decision. It is deliberately coarse (1–5): the strip must never
// pretend to measure something the story does not model.
export function tensionFor(world, state, scene) {
  const act = Math.max(1, world.missionOrder.indexOf(state.missionId) + 1);
  const level = Math.min(5, act + (scene?.choices?.length ? 1 : 0));
  return { level, label: TENSION[level] };
}

export function getSituation(world, state, mission, scene) {
  if (!mission || !scene) return null;
  const location = scene.location || mission.location || '';
  const { place, time } = parseLocation(location);
  const phase = phaseFor(time);
  const objectives = objectiveProgress(mission, state);
  const done = objectives.filter(objective => objective.done).length;
  const strong = Object.entries(state.relationships || {})
    .filter(([, value]) => value >= 2)
    .map(([id]) => world.characters[id]?.name || id);
  return {
    location,
    place: place || titleCase(mission.chapter || ''),
    placeLabel: titleCase(place || mission.chapter || ''),
    time,
    phase,
    tension: tensionFor(world, state, scene),
    objectives: { done, total: objectives.length },
    evidence: { found: getFoundEvidence(world, state).length, total: world.evidence.length },
    trust: { strong, count: strong.length },
    beat: `${String(state.sceneIndex + 1).padStart(2, '0')} / ${String(mission.scenes.length).padStart(2, '0')}`,
    chapter: { number: mission.number, name: mission.chapter },
    missionTitle: mission.title,
  };
}

// The storyboard of the mission the player is in: used by the atlas menu.
export function getStoryboard(mission, state) {
  if (!mission) return [];
  return mission.scenes.map((scene, index) => ({
    id: scene.id,
    number: index + 1,
    title: scene.title,
    image: scene.image,
    text: scene.text,
    location: scene.location || mission.location,
    active: index === state.sceneIndex,
    visited: index <= state.sceneIndex,
    hasVideo: Boolean(scene.video),
  }));
}

export function getAtlasPlaces(world, state) {
  const places = world.atlas?.places || [];
  return places.map(place => {
    const mission = world.missions[place.mission];
    if (!mission) return null;
    const sceneIndex = mission.scenes.findIndex(scene => scene.id === place.scene);
    const unlocked = isMissionUnlocked(place.mission, world, state);
    const visited = state.completedMissions.includes(place.mission)
      || (place.mission === state.missionId && sceneIndex >= 0 && state.sceneIndex >= sceneIndex);
    return {
      id: place.id,
      name: place.name,
      sub: place.sub,
      note: place.note || '',
      x: place.x,
      y: place.y,
      missionId: place.mission,
      missionTitle: mission.title,
      map: place.map || null,
      districtKey: place.districtKey || '',
      sceneId: place.scene,
      image: mission.scenes[sceneIndex]?.image || '',
      locked: !unlocked && place.mission !== state.missionId,
      visited,
      active: place.mission === state.missionId && sceneIndex >= 0 && state.sceneIndex >= sceneIndex,
    };
  }).filter(Boolean);
}
