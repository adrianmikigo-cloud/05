// End credits — the run, told back to the player.
//
// Everything here is derived from the saved state: no invented numbers, no
// "seventh ending" teaser. If the player never found a deduction, the credits
// say zero.

import { objectiveProgress } from './state-engine.js?v=2';

export const ENDING_TEXT = {
  'archive-record': 'Halina zaufała wam na tyle, by wspólnie ujawnić oryginalny rejestr. Ulica nie może już zniknąć z oficjalnej mapy.',
  'workshop-ledger': 'Kuba powierzył wam księgę dziadka. Jej kopie trafią do mieszkańców, którzy pamiętali wymazaną ulicę.',
  shared: 'Oddaliście mapę mieszkańcom i ocaliliście wspólną pamięć miasta.',
  hidden: 'Zachowaliście mapę w tajemnicy, dopóki Warszawa nie będzie gotowa ją zobaczyć.',
};

export const ENDING_DEFAULT = 'Wasza decyzja dopisała nową wersję historii.';

export const FINAL_CHOICE_LABEL = {
  shared: 'mapa opublikowana',
  hidden: 'mapa zachowana w tajemnicy',
  'archive-record': 'rejestr Haliny ujawniony',
  'workshop-ledger': 'księga dziadka oddana mieszkańcom',
};

export const SOURCES = [
  ['ATLAS MIASTA', 'warsaw-map — miejsca, dzielnice i zdjęcia archiwum'],
  ['REKONSTRUKCJE', 'city-reborn — trzy warianty odbudowy ulicy'],
  ['MUZYKA I DŹWIĘK', 'story-studio/assets/audio'],
  ['KADRY', 'assets/img-webp/keyframes'],
  ['WIDEO', 'assets/media/acts — klipy aktu I'],
];

export function endingLine(finalChoice) {
  return ENDING_TEXT[finalChoice] || ENDING_DEFAULT;
}

export function finalChoiceLabel(finalChoice) {
  return FINAL_CHOICE_LABEL[finalChoice] || 'decyzja własna';
}

export function cipherLine(flags = {}) {
  if (!flags.cipher_solved) return 'własna droga — rytm nie został powtórzony';
  return flags.cipher_method === 'deduced' ? '3–2–4 — odczytany z rytmu i zegara' : '3–2–4 — powtórzony z kasety Niny';
}

export function routeLine(flags = {}) {
  if (flags.route === 'archive') return 'archiwum';
  if (flags.route === 'depot') return 'zajezdnia';
  return 'droga wspólna';
}

// Characters in the order the story gives them a line.
export function castInOrder(world, missions = world.missionOrder || Object.keys(world.missions)) {
  const seen = [];
  for (const id of missions) {
    for (const character of world.missions[id]?.cast || []) {
      if (!seen.includes(character)) seen.push(character);
    }
  }
  return seen.map(character => world.characters[character]?.name || character);
}

export function buildCredits(world, state) {
  const missions = world.missionOrder || Object.keys(world.missions);
  const flags = state.flags || {};
  const completed = missions.filter(id => state.completedMissions.includes(id));
  const deductions = Object.keys(flags).filter(key => key.startsWith('deduction_'));
  const deductionTotal = (world.deductions || []).length;
  const bonds = Object.entries(state.relationships || {})
    .filter(([, value]) => Number(value) >= 2)
    .map(([id]) => world.characters[id]?.name)
    .filter(Boolean);
  const optional = missions
    .flatMap(id => objectiveProgress(world.missions[id], state))
    .filter(objective => objective.optional && objective.done).length;

  const stats = {
    missions: completed.length,
    totalMissions: missions.length,
    choices: (state.choices || []).length,
    clues: (state.clues || []).length,
    deductions: deductions.length,
    totalDeductions: deductionTotal,
    optional,
    bonds,
  };

  return {
    brand: 'FIVE VOICES',
    work: 'Ulica Pięciu Głosów',
    subtitles: ['gra filmowa', 'Warszawa, jedna noc'],
    stats,
    ending: {
      key: flags.final_choice || flags.ending || 'unknown',
      label: finalChoiceLabel(flags.final_choice),
      line: endingLine(flags.final_choice),
    },
    sections: [
      {
        key: 'run',
        title: 'TWÓJ PRZEBIEG',
        lines: [
          ['MISJE', `${stats.missions} / ${stats.totalMissions}`],
          ['DECYZJE', String(stats.choices)],
          ['TROPY', String(stats.clues)],
          ['DEDUKCJE', deductionTotal ? `${stats.deductions} / ${deductionTotal}` : String(stats.deductions)],
          ['CELE POBOCZNE', String(stats.optional)],
          ['TRASA', routeLine(flags)],
          ['SZYFR', cipherLine(flags)],
          ['ZAUFANIE', bonds.join(' · ') || 'żadna relacja nie przekroczyła progu'],
        ],
      },
      { key: 'ending', title: 'ZAKOŃCZENIE', lines: [['DECYZJA', finalChoiceLabel(flags.final_choice)]] },
      { key: 'cast', title: 'GŁOSY', lines: castInOrder(world, missions).map(name => [name, 'głos opowieści']) },
      { key: 'sources', title: 'ŹRÓDŁA', lines: SOURCES },
    ],
  };
}

// Flat list of strings — handy for tests and for screen readers.
export function creditsText(credits) {
  return [
    credits.brand,
    credits.work,
    ...credits.subtitles,
    ...credits.sections.flatMap(section => [section.title, ...section.lines.flatMap(([label, value]) => [label, value])]),
    credits.ending.line,
  ];
}
