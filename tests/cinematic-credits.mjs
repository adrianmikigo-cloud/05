// The ending screen and the credits, booted from a real save file.
//
// jsdom has no endings of its own, so the test writes the save a finished run
// would leave behind and then lets the real app read it — no mocked UI.

import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';

const html = fs.readFileSync(path.join('cinematic', 'index.html'), 'utf8');
const dom = new JSDOM(html, { url: 'http://localhost/cinematic/', pretendToBeVisual: true });
const { window } = dom;

globalThis.window = window;
globalThis.document = window.document;
globalThis.localStorage = window.localStorage;
globalThis.HTMLElement = window.HTMLElement;
globalThis.Element = window.Element;
globalThis.Node = window.Node;
globalThis.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
globalThis.innerWidth = 1440;
globalThis.innerHeight = 900;
globalThis.requestAnimationFrame = callback => setTimeout(callback, 0);
globalThis.Image = class {
  constructor() { this.complete = false; this.naturalWidth = 0; }
  set src(value) { this._src = value; }
  get src() { return this._src; }
};

window.HTMLMediaElement.prototype.play = () => Promise.resolve();
window.HTMLMediaElement.prototype.pause = () => {};

const audioLog = [];
globalThis.Audio = class {
  constructor(src = '') { this.src = src; this.paused = true; this.volume = 1; this.loop = false; this.preload = ''; this.currentTime = 0; audioLog.push(this); }
  play() { this.paused = false; return Promise.resolve(); }
  pause() { this.paused = true; }
};

const locations = JSON.parse(fs.readFileSync(path.join('warsaw-map', 'data', 'locations.json'), 'utf8'));
globalThis.fetch = async url => {
  if (String(url).includes('locations.json')) return { ok: true, status: 200, json: async () => locations };
  return { ok: false, status: 404, json: async () => ({}) };
};

// A run that went through the archive, solved the cipher with a deduction and
// published the map.
localStorage.setItem('warsaw-cinematic-story-v1', JSON.stringify({
  version: 1,
  missionId: 'dawn',
  sceneIndex: 1,
  completedMissions: ['prologue', 'archive', 'cipher'],
  unlockedMissions: ['prologue', 'archive', 'depot', 'cipher', 'dawn'],
  flags: {
    route: 'archive', trusted_halina: true, archive_open: true,
    cipher_solved: true, cipher_method: 'deduced', deduction_timing: true,
    final_choice: 'shared', story_complete: true,
  },
  choices: [{ id: 'trust-halina' }, { id: 'code-324-deduced' }, { id: 'share-map' }],
  inventory: ['Mosiężny żeton'],
  clues: ['Skasowany bilet', 'Nazwa ulicy'],
  relationships: { zosia: 2, kuba: 0, antek: 1, nina: 3, mila: 0, halina: 2 },
  missionProgress: {},
  history: [],
  preferences: { layout: 'cinema', palette: 'nocturne', captions: true, autoPlay: false, autoSpeed: 11000, reducedMotion: false, sfx: true, music: true, cinema: true },
}));

const failures = [];
const check = (name, condition, detail = '') => {
  if (condition) { console.log(`ok   ${name}`); return; }
  failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
  console.log(`FAIL ${name}${detail ? ` — ${detail}` : ''}`);
};
const click = element => element.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true }));
const text = id => document.getElementById(id)?.textContent?.trim() ?? '';
const linesOf = section => Object.fromEntries(
  [...document.querySelectorAll(`.credits-section[data-section="${section}"] .credits-line`)]
    .map(line => [line.querySelector('small')?.textContent?.trim(), line.querySelector('b')?.textContent?.trim()]),
);

try {
  await import('../cinematic/js/app.js');

  click(document.getElementById('continueButton'));
  check('the saved run opens on the final scene', text('sceneTitle') === 'Co zostawimy po sobie?', text('sceneTitle'));
  check('the ending card is shown', document.getElementById('endingActions').hidden === false);
  check('a continued run opens with its chapter card', document.getElementById('chapterCard').hidden === false);
  click(document.getElementById('chapterCardSkip'));
  check('the chapter card can be skipped', document.getElementById('chapterCard').hidden === true);

  const creditsButton = document.getElementById('creditsButton');
  check('the ending offers end credits', Boolean(creditsButton) && creditsButton.hidden === false);

  click(creditsButton);
  const screen = document.getElementById('creditsScreen');
  check('the credits screen opens', screen.hidden === false);
  check('the credits open as a dialog', screen.getAttribute('role') === 'dialog' && screen.getAttribute('aria-modal') === 'true');
  check('the credits carry the work title', text('creditsScroll').includes('Ulica Pięciu Głosów'), text('creditsScroll').slice(0, 60));
  check('the credits carry the brand', text('creditsScroll').includes('FIVE VOICES'));
  check('the stage behind the credits is inert', document.getElementById('narrative').hasAttribute('inert'));
  check('the credits themselves are not inert', !screen.hasAttribute('inert'));

  const run = linesOf('run');
  check('the credits count the missions actually finished', run.MISJE === '3 / 5', run.MISJE);
  check('the credits count the decisions', run.DECYZJE === '3', run.DECYZJE);
  check('the credits count the clues', run.TROPY === '2', run.TROPY);
  check('the credits count the deductions', run.DEDUKCJE === '1 / 3', run.DEDUKCJE);
  check('the credits name the bonds', run.ZAUFANIE === 'Zosia · Nina · Halina', run.ZAUFANIE);
  check('the credits state the route', run.TRASA === 'archiwum', run.TRASA);
  check('the credits state how the cipher was solved', String(run.SZYFR).includes('rytmu i zegara'), run.SZYFR);

  const ending = linesOf('ending');
  check('the credits name the decision', ending.DECYZJA === 'mapa opublikowana', ending.DECYZJA);
  check('the credits end with the ending the player reached', text('creditsEnding').includes('Oddaliście mapę mieszkańcom'), text('creditsEnding'));
  check('the credits do not advertise an ending that was not reached', !text('creditsScroll').includes('rejestr Haliny ujawniony'));

  const cast = linesOf('cast');
  check('the credits give every voice a line', Object.keys(cast).length === 6, String(Object.keys(cast).length));
  check('the credits credit the city archive', text('creditsScroll').includes('warsaw-map'));

  const video = document.getElementById('creditsVideo');
  check('the credits roll over a real clip', video.src.includes('endcard') || video.dataset.src?.includes('endcard'), video.src || video.dataset.src || 'no clip');
  check('the music stops under the credits', audioLog.every(audio => audio.paused === true));

  click(document.getElementById('creditsClose'));
  check('the credits close back to the ending card', screen.hidden === true);
  check('closing the credits frees the stage', !document.getElementById('narrative').hasAttribute('inert'));
  check('the ending card is still there', document.getElementById('endingActions').hidden === false);

  // ── the archive keeps the ending the player reached ───────────────────────
  check('the finished run is written into the archive', Boolean(localStorage.getItem('warsaw-cinematic-endings-v1')));
  click(document.getElementById('galleryButton'));
  const gallery = document.getElementById('endingsDrawer');
  check('the ending card opens the archive', gallery.hidden === false);
  check('the counter shows one ending of four', text('endingsCount') === '1 / 4', text('endingsCount'));
  check('exactly one ending is marked as found', document.querySelectorAll('.ending-card.is-found').length === 1, String(document.querySelectorAll('.ending-card.is-found').length));
  const foundCard = document.querySelector('.ending-card.is-found');
  check('the found card names the decision', foundCard.textContent.includes('mapa opublikowana'), foundCard.textContent.slice(0, 60));
  check('the found card keeps its ending line', foundCard.textContent.includes('Oddaliście mapę mieszkańcom'), foundCard.textContent.slice(0, 80));
  check('the found card is dated', /Znalezione \d/.test(foundCard.textContent), foundCard.textContent.slice(-40));
  check('the other three stay unhidden secrets', document.querySelectorAll('.ending-card:not(.is-found)').length === 3);
  check('the graph marks the archive route', document.querySelector('#runGraph .graph-edge.is-taken[data-edge="prologue->archive"]') !== null);
  check('the graph marks the finished run', document.querySelectorAll('#runGraph .graph-edge.is-taken').length === 3, String(document.querySelectorAll('#runGraph .graph-edge.is-taken').length));
  check('the archive summary counts one of four', text('endingsSummary').includes('1 z 4'), text('endingsSummary'));
  click(document.querySelector('[data-close="endingsDrawer"]'));

  // ── the trailer replays the scenes of this run ────────────────────────────
  const trailerButton = document.getElementById('trailerButton');
  check('the ending offers a trailer of the run', Boolean(trailerButton) && trailerButton.hidden === false);
  click(trailerButton);
  const trailer = document.getElementById('trailerScreen');
  check('the trailer opens over the stage', trailer.hidden === false);
  check('the trailer opens on a real scene of this run', text('trailerTitle') === 'Co zostawimy po sobie?', text('trailerTitle'));
  check('the trailer names the mission', text('trailerMeta').includes('MISJA'), text('trailerMeta'));
  check('the trailer shows the scene frame', (document.getElementById('trailerShot').style.backgroundImage || '').includes('scene-12-the-second-map'), document.getElementById('trailerShot').style.backgroundImage);
  check('the trailer starts its progress bar', document.getElementById('trailerFill').style.width === '100%' || document.getElementById('trailerFill').style.width.endsWith('%'), document.getElementById('trailerFill').style.width);

  click(document.getElementById('trailerNext'));
  check('the trailer closes with the ending that happened', text('trailerTitle') === 'Wasza wersja miasta', text('trailerTitle'));
  check('the trailer ends with the real ending line', text('trailerText').includes('Oddaliście mapę mieszkańcom'), text('trailerText'));
  check('the trailer ends with the real numbers', text('trailerMeta').includes('misji') && text('trailerMeta').includes('decyzji'), text('trailerMeta'));
  check('the trailer hands over to the credits', document.getElementById('trailerCredits').hidden === false);
  check('the trailer hides the beat controls at the end', document.getElementById('trailerNext').hidden === true);

  click(document.getElementById('trailerCredits'));
  check('the trailer hands over to the real credits', document.getElementById('creditsScreen').hidden === false && trailer.hidden === true);
  click(document.getElementById('creditsClose'));
  check('the ending card is back after the credits', document.getElementById('endingActions').hidden === false);
} catch (error) {
  failures.push(`threw: ${error?.stack || error}`);
  console.log('FAIL threw', error);
}

console.log(`\n${failures.length ? `${failures.length} failed` : 'all checks passed'}`);
process.exit(failures.length ? 1 : 0);
