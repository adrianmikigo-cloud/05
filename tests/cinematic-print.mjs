// The printable case dossier: one click turns the save into a document.
// Boots the real app.js in jsdom from a finished save (like the credits test)
// and checks the sheet that the printer would receive.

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
globalThis.File = window.File;
globalThis.FileReader = window.FileReader;
globalThis.location = window.location;
globalThis.history = window.history;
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
globalThis.Audio = class {
  constructor(src = '') { this.src = src; this.paused = true; this.volume = 1; this.loop = false; this.preload = ''; this.currentTime = 0; }
  play() { this.paused = false; return Promise.resolve(); }
  pause() { this.paused = true; }
};
globalThis.fetch = async () => ({ ok: false, status: 404, json: async () => ({}) });

let printed = 0;
window.print = () => { printed += 1; };

// A finished archive run with a real choice log (missionId + sceneIndex + choiceId).
localStorage.setItem('warsaw-cinematic-story-v1', JSON.stringify({
  version: 1,
  missionId: 'dawn',
  sceneIndex: 1,
  completedMissions: ['prologue', 'archive', 'cipher'],
  unlockedMissions: ['prologue', 'archive', 'depot', 'cipher', 'dawn'],
  flags: {
    route: 'archive', trusted_halina: true, archive_open: true, found_stop: true, found_map_line: true,
    cipher_solved: true, cipher_method: 'deduced', deduction_route: true,
    final_choice: 'archive-record', story_complete: true,
  },
  choices: [
    { missionId: 'prologue', sceneIndex: 2, choiceId: 'trust-halina' },
    { missionId: 'cipher', sceneIndex: 0, choiceId: 'code-324-deduced' },
    { missionId: 'dawn', sceneIndex: 1, choiceId: 'archive-record' },
  ],
  inventory: ['Mosiężny żeton'],
  clues: ['Skasowany bilet', 'Nazwa wymazanej ulicy'],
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
const sheet = () => document.getElementById('printSheet');

try {
  await import('../cinematic/js/app.js');

  click(document.getElementById('continueButton'));
  click(document.getElementById('chapterCardSkip'));
  check('the run opens on the finale', text('sceneTitle') === 'Co zostawimy po sobie?', text('sceneTitle'));
  check('the sheet exists but is hidden by the stylesheet', sheet().textContent === '' && sheet().getAttribute('aria-hidden') === 'true');

  // ── one click: the sheet is filled and the printer is asked ──────────────
  const button = document.getElementById('printDossierButton');
  check('the finale offers the dossier', Boolean(button) && document.getElementById('endingActions').hidden === false);
  click(button);
  check('the browser print dialog is called', printed === 1, String(printed));
  check('the sheet carries the brand', sheet().textContent.includes('FIVE VOICES'));
  check('the sheet carries the work title', sheet().textContent.includes('Ulica Pięciu Głosów'));
  check('the sheet states the run is finished', sheet().textContent.includes('przebieg ukończony'), sheet().textContent.slice(0, 160));
  check('the sheet names the ending that happened', sheet().textContent.includes('rejestr Haliny ujawniony'));
  check('the sheet keeps the ending line', sheet().textContent.includes('Halina zaufała wam'));
  check('the sheet repeats the credits numbers', sheet().textContent.includes('3 / 5'), sheet().textContent.slice(0, 200));
  check('the sheet counts the decisions', document.querySelectorAll('#printSheet .print-decision').length === 3, String(document.querySelectorAll('#printSheet .print-decision').length));
  check('the decisions are printed with their real labels', sheet().textContent.includes('Opublikować mapę') === false && sheet().textContent.includes('Ujawnić archiwalny oryginał'), sheet().textContent.slice(0, 400));
  check('the decisions name the scene they were made in', document.querySelector('#printSheet .print-decision small')?.textContent.includes('MISJA'), document.querySelector('#printSheet .print-decision small')?.textContent || '');
  check('the sheet lists the route', document.querySelectorAll('#printSheet .print-route').length === 5, String(document.querySelectorAll('#printSheet .print-route').length));
  const routeNotes = [...document.querySelectorAll('#printSheet .print-route small')].map(note => note.textContent);
  check('the route marks finished missions', routeNotes.filter(note => note.endsWith('ukończona')).length === 3, routeNotes.join(' | '));
  check('the route never hides where a mission stands', routeNotes.every(note => /(ukończona|otwarta|zablokowana)$/.test(note)), routeNotes.join(' | '));
  check('the sheet prints the found evidence', sheet().textContent.includes('Bilet na przystanku') && sheet().textContent.includes('Nazwa wymazanej ulicy'));
  check('the sheet lists three found clues and one deduction', document.querySelectorAll('#printSheet .print-clue').length === 4, String(document.querySelectorAll('#printSheet .print-clue').length));
  check('unfound clues stay out of the document', !sheet().textContent.includes('Data z fotografii') && !sheet().textContent.includes('Zamek zajezdni'));
  check('the sheet prints the solved deduction', sheet().textContent.includes('Przystanek wskazuje ulicę'), sheet().textContent.slice(0, 400));
  check('the sheet prints every voice', document.querySelectorAll('#printSheet .print-voice').length === 6, String(document.querySelectorAll('#printSheet .print-voice').length));
  check('the sheet prints the sources', sheet().textContent.includes('warsaw-map') && sheet().textContent.includes('city-reborn'));
  check('the sheet carries the inventory once', sheet().textContent.includes('EkwipunekMosiężny żeton'), sheet().textContent.slice(sheet().textContent.indexOf('Ekwipunek'), sheet().textContent.indexOf('Ekwipunek') + 40));
  check('the sheet ends with how it was made', sheet().textContent.includes('bez serwera i bez konta'));
  check('the sheet prints its own share link', sheet().textContent.includes('mission=dawn'), sheet().textContent.slice(0, 220));
  check('the document title becomes the dossier name', document.title.includes('dziennik sprawy'), document.title);

  // ── the codex offers the same button, and Ctrl+P re-renders the sheet ────
  click(document.getElementById('openCodex'));
  const codexPrint = document.getElementById('codexPrintButton');
  check('the codex offers the dossier too', Boolean(codexPrint));
  click(codexPrint);
  check('the codex button prints as well', printed === 2, String(printed));
  window.dispatchEvent(new window.Event('beforeprint'));
  check('a browser print of its own still fills the sheet', document.querySelectorAll('#printSheet .print-section').length >= 6, String(document.querySelectorAll('#printSheet .print-section').length));

  // ── nothing about printing touched the save ─────────────────────────────
  const save = JSON.parse(localStorage.getItem('warsaw-cinematic-story-v1'));
  check('printing never rewrites the run', save.flags.final_choice === 'archive-record' && save.completedMissions.length === 3);

  // ── the stylesheets keep the sheet off the screen and in the printer ────
  const css = fs.readFileSync(path.join('cinematic', 'cinematic.css'), 'utf8');
  const printCss = fs.readFileSync(path.join('cinematic', 'print.css'), 'utf8');
  check('the sheet is display:none on screen', /\.print-sheet\s*\{\s*display:\s*none\s*\}/.test(css));
  check('the print sheet is a separate, print-only stylesheet', /<link rel="stylesheet" href="print\.css[^"]*" media="print">/.test(html));
  check('the print rules hide the app chrome', /\.app[^{]*\{[^}]*display:\s*none/.test(printCss));
  check('the print rules show the sheet', /\.print-sheet\s*\{\s*display:\s*block/.test(printCss));
  check('the print rules set a page margin', /@page\s*\{[^}]*margin:/.test(printCss));
  check('the print rules keep sections from splitting', /break-inside:\s*avoid/.test(printCss));
  check('printing is black on white, not the stage palette', /background:\s*#fff/.test(printCss) && /color:\s*#14110c/.test(printCss));
} catch (error) {
  failures.push(`threw ${error?.stack || error}`);
  console.log(`FAIL threw ${error?.stack || error}`);
}

console.log('');
if (failures.length) {
  console.log(`${failures.length} failed`);
  for (const failure of failures) console.log(` - ${failure}`);
  process.exit(1);
}
console.log('all dossier checks passed');
process.exit(0);
