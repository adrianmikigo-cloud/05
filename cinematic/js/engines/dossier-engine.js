// Case dossier — the run as a document you can print or save as PDF.
//
// Every line comes from the save: the same numbers as the credits, the same
// ending text, the clues that were actually found. A dossier of a run that
// found nothing prints zeros — it never fills the page with lore the player
// did not uncover. Pure data; `app.js` renders it into the print sheet.

import { buildCredits } from './credits-engine.js?v=1';
import { getMissionStatus } from './mission-engine.js?v=2';
import { getFoundEvidence } from './evidence-engine.js?v=2';
import { relationshipTier, relationshipValue } from './relationship-engine.js?v=2';

const MONTHS = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];

export function polishDate(now = new Date()) {
  const date = now instanceof Date ? now : new Date(now);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

// The log stores `{missionId, sceneIndex, choiceId}`. Older saves (and the
// credits fixture) only kept the id, so the lookup falls back to searching the
// graph instead of printing `undefined` on a document.
function locateChoice(world, entry) {
  const wanted = entry.choiceId || entry.id;
  const scene = world.missions?.[entry.missionId]?.scenes?.[entry.sceneIndex];
  const direct = (scene?.choices || []).find(choice => choice.id === wanted);
  if (direct) return { choice: direct, mission: world.missions[entry.missionId], scene };
  for (const [missionId, mission] of Object.entries(world.missions || {})) {
    for (const candidate of mission.scenes || []) {
      const found = (candidate.choices || []).find(choice => choice.id === wanted);
      if (found) return { choice: found, mission, scene: candidate };
    }
  }
  return { choice: null, mission: world.missions?.[entry.missionId] || null, scene: scene || null };
}

function decisionRows(world, state) {
  return (state.choices || []).map((entry, index) => {
    const { choice, mission, scene } = locateChoice(world, entry);
    return {
      index: index + 1,
      mission: mission ? `MISJA ${mission.number} · ${mission.title}` : String(entry.missionId || ''),
      scene: scene?.title || '',
      label: choice?.label || entry.choiceId || entry.id || 'decyzja',
    };
  });
}

export function buildDossier(world, state, options = {}) {
  const credits = buildCredits(world, state);
  const order = world.missionOrder || Object.keys(world.missions || {});
  const flags = state.flags || {};
  const now = options.now ? new Date(options.now) : new Date();

  const route = order.filter(id => world.missions[id]).map(id => {
    const mission = world.missions[id];
    const status = getMissionStatus(id, world, state);
    return {
      missionId: id,
      number: mission.number || '',
      title: mission.title || id,
      chapter: mission.chapter || '',
      location: mission.location || '',
      status,
      statusLabel: { completed: 'ukończona', available: 'otwarta', locked: 'zablokowana' }[status] || status,
    };
  });

  const evidence = getFoundEvidence(world, state).map(item => ({ title: item.title, text: item.text }));
  // `data.js` gives every deduction its own flag, so the dossier asks the save
  // directly instead of guessing a flag name from the id.
  const deductions = (world.deductions || [])
    .filter(item => Boolean(item.flag && flags[item.flag]))
    .map(item => ({ title: item.title, clue: item.clue }));

  const voices = Object.entries(state.relationships || {})
    .map(([id, value]) => ({
      id,
      name: world.characters?.[id]?.name || id,
      role: world.characters?.[id]?.role || '',
      value: relationshipValue(state, id),
      tier: relationshipTier(relationshipValue(state, id)).label,
    }))
    .filter(voice => world.characters?.[voice.id]);

  return {
    brand: credits.brand,
    work: credits.work,
    season: 'SEZON 01',
    subtitle: 'GRA FILMOWA · WARSZAWA, JEDNA NOC',
    dateLabel: polishDate(now),
    statusLabel: flags.story_complete ? 'przebieg ukończony' : 'przebieg w trakcie',
    ending: { ...credits.ending, reached: Boolean(flags.story_complete) },
    run: [
      ['MISJE', `${credits.stats.missions} / ${credits.stats.totalMissions}`],
      ['DECYZJE', String(credits.stats.choices)],
      ['TROPY', String(credits.stats.clues)],
      ['DEDUKCJE', `${credits.stats.deductions} / ${credits.stats.totalDeductions}`],
      ['CELE POBOCZNE', String(credits.stats.optional)],
      ['TRASA', (credits.sections.find(section => section.key === 'run')?.lines || []).find(([key]) => key === 'TRASA')?.[1] || '—'],
      ['SZYFR', (credits.sections.find(section => section.key === 'run')?.lines || []).find(([key]) => key === 'SZYFR')?.[1] || '—'],
    ],
    bonds: credits.stats.bonds,
    route,
    decisions: decisionRows(world, state),
    evidence,
    deductions,
    voices,
    inventory: [...(state.inventory || [])],
    sources: (credits.sections.find(section => section.key === 'sources')?.lines || []).map(([label, value]) => ({ label, value })),
  };
}

// A plain-text mirror of the same document: used by tests, and useful when a
// browser prints through a text pipeline instead of a page.
export function dossierText(dossier) {
  const lines = [dossier.brand, dossier.work, `${dossier.season} · ${dossier.subtitle}`, `Dziennik sprawy · ${dossier.dateLabel} · ${dossier.statusLabel}`, ''];
  lines.push(`ZAKOŃCZENIE: ${dossier.ending.reached ? dossier.ending.label : 'jeszcze nie wybrane'}`);
  if (dossier.ending.reached) lines.push(dossier.ending.line);
  lines.push('', 'PRZEBIEG');
  for (const [label, value] of dossier.run) lines.push(`${label}: ${value}`);
  lines.push('', 'DROGA');
  for (const mission of dossier.route) lines.push(`MISJA ${mission.number} · ${mission.title} — ${mission.statusLabel}`);
  if (dossier.decisions.length) {
    lines.push('', 'DECYZJE');
    for (const decision of dossier.decisions) lines.push(`${decision.index}. ${decision.label} (${decision.scene})`);
  }
  if (dossier.evidence.length) {
    lines.push('', 'TROPY');
    for (const clue of dossier.evidence) lines.push(`- ${clue.title}: ${clue.text}`);
  }
  if (dossier.deductions.length) {
    lines.push('', 'DEDUKCJE');
    for (const deduction of dossier.deductions) lines.push(`- ${deduction.title}: ${deduction.clue}`);
  }
  lines.push('', 'GŁOSY');
  for (const voice of dossier.voices) lines.push(`${voice.name}: ${voice.tier}`);
  if (dossier.inventory.length) lines.push('', `EKWIPUNEK: ${dossier.inventory.join(' · ')}`);
  return lines.join('\n');
}
