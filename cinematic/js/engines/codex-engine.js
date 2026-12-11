// Kodeks — the case file of the run.
//
// People, places, clues and deductions, joined from the story data and the
// city database. Everything is either true for this save or honestly marked
// as not yet in the story; nothing is invented to fill a card.

import { getAtlasPlaces } from './situation-engine.js?v=2';

export const PRECISION_LABEL = { exact: 'dokładne', approx: 'rejon', fiction: 'fikcja' };

export function normalizeText(text = '') {
  return String(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ł/gi, 'l')
    .toLowerCase()
    .trim();
}

export function filterCodex(entries, query, fields = ['name', 'title', 'text', 'sub', 'note']) {
  const needle = normalizeText(query);
  if (!needle) return entries;
  return entries.filter(entry => fields.some(field => normalizeText(entry[field] || '').includes(needle)));
}

export function buildCodex(world, state, cityPlaces = []) {
  const missions = world.missionOrder || Object.keys(world.missions);
  const people = Object.entries(world.characters || {}).map(([id, character]) => {
    const chapters = missions.filter(missionId => (world.missions[missionId].cast || []).includes(id));
    const met = chapters.some(missionId => state.completedMissions?.includes(missionId) || missionId === state.missionId);
    return {
      id,
      name: character.name || id,
      image: character.image || '',
      trust: Number(state.relationships?.[id] || 0),
      met,
      chapters: chapters.map(missionId => world.missions[missionId].chapter || world.missions[missionId].title),
      chapterCount: chapters.length,
    };
  });

  const places = getAtlasPlaces(world, state).map(place => {
    const key = place.map?.id || '';
    const city = cityPlaces.find(entry => entry.id === key) || null;
    return {
      id: place.id,
      name: place.name,
      sub: place.sub || '',
      note: place.note || '',
      visited: Boolean(place.visited),
      locked: Boolean(place.locked),
      anchor: place.map ? { id: key, label: place.map.label, precision: place.map.precision } : null,
      district: city?.district || '',
      districtKey: place.districtKey || '',
      photo: city?.image || '',
    };
  });

  const clues = (world.evidence || []).map(item => ({
    id: item.flag,
    title: item.title,
    text: item.text,
    found: Boolean(state.flags?.[item.flag]),
  }));

  const deductions = (world.deductions || []).map(item => ({
    id: item.id,
    title: item.title,
    solved: Boolean(state.flags?.[item.flag]),
    requires: (item.requires || []).map(flag => {
      const entry = (world.evidence || []).find(candidate => candidate.flag === flag);
      return { flag, title: entry?.title || flag, found: Boolean(state.flags?.[flag]) };
    }),
  }));

  const count = (list, key) => ({ found: list.filter(entry => entry[key]).length, total: list.length });

  return {
    people,
    places,
    clues,
    deductions,
    counts: {
      people: count(people, 'met'),
      places: count(places, 'visited'),
      clues: count(clues, 'found'),
      deductions: count(deductions, 'solved'),
    },
  };
}

export function codexTabs(codex) {
  return [
    { key: 'people', label: 'Głosy', count: codex.counts.people },
    { key: 'places', label: 'Miejsca', count: codex.counts.places },
    { key: 'clues', label: 'Tropy', count: codex.counts.clues },
    { key: 'deductions', label: 'Dedukcje', count: codex.counts.deductions },
  ];
}

export function searchCodex(codex, tab, query) {
  const list = codex[tab] || [];
  return filterCodex(list, query, tab === 'people' ? ['name'] : tab === 'places' ? ['name', 'sub', 'note', 'district'] : ['title', 'text']);
}
