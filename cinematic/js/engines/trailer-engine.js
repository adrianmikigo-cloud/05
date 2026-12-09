// The trailer of your own run.
//
// There is no renderer and no video file here: the trailer is the sequence of
// scenes the player actually stood in — rebuilt from `state.history` and the
// current position — sampled down to a few beats and closed with the ending
// that really happened. Nothing is staged that the run did not contain.

import { buildCredits } from './credits-engine.js?v=1';

export const TRAILER_MAX_BEATS = 8;
export const TRAILER_BEAT_MS = 2800;

// Every saved snapshot is a position in the story, so the snapshots plus the
// current state are the road the player walked. Repeats collapse: inspecting a
// clue pushes a snapshot of the same scene and must not become a beat.
export function visitedPath(state) {
  const stops = [];
  const push = (missionId, sceneIndex) => {
    if (!missionId || typeof sceneIndex !== 'number') return;
    const last = stops[stops.length - 1];
    if (last && last.missionId === missionId && last.sceneIndex === sceneIndex) return;
    stops.push({ missionId, sceneIndex });
  };
  for (const snapshot of state?.history || []) push(snapshot?.missionId, snapshot?.sceneIndex);
  push(state?.missionId, state?.sceneIndex);
  return stops;
}

export function sampleStops(stops, max = TRAILER_MAX_BEATS) {
  if (!Array.isArray(stops) || stops.length <= max) return stops || [];
  const picked = [];
  for (let index = 0; index < max; index += 1) {
    picked.push(stops[Math.round((index * (stops.length - 1)) / (max - 1))]);
  }
  return picked.filter((stop, index) => index === 0 || stop !== picked[index - 1]);
}

export function shorten(text = '', limit = 150) {
  const clean = String(text).replace(/\s+/g, ' ').trim();
  if (clean.length <= limit) return clean;
  const cut = clean.slice(0, limit);
  // Prefer a natural break in the second half of the line over a raw cut.
  const stop = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf(' — '), cut.lastIndexOf(', '));
  const threshold = Math.floor(limit * 0.5);
  return `${(stop >= threshold ? cut.slice(0, stop) : cut).trim()}…`;
}

export function buildTrailer(world, state, options = {}) {
  const maxBeats = options.maxBeats || TRAILER_MAX_BEATS;
  const stops = sampleStops(visitedPath(state), maxBeats);
  const beats = stops.map(stop => {
    const mission = world.missions?.[stop.missionId];
    const scene = mission?.scenes?.[stop.sceneIndex];
    if (!scene) return null;
    return {
      missionId: stop.missionId,
      sceneId: scene.id,
      image: scene.image || '',
      video: scene.video || '',
      title: scene.title || '',
      kicker: scene.kicker || mission.chapter || mission.title || '',
      text: shorten(scene.text, options.textLimit || 150),
      meta: `MISJA ${mission.number || ''} · ${mission.chapter || mission.title || ''}`.trim(),
    };
  }).filter(Boolean);
  const credits = buildCredits(world, state);
  return {
    beats,
    ending: {
      label: credits.ending.label,
      line: credits.ending.line,
      stats: credits.stats,
      summary: `${credits.stats.missions} / ${credits.stats.totalMissions} misji · ${credits.stats.choices} decyzji · ${credits.stats.clues} tropów · ${credits.stats.deductions} / ${credits.stats.totalDeductions} dedukcji`,
    },
  };
}
