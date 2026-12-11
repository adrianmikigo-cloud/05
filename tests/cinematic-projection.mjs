// Act I as a film: the montage that already sits in the repo, played without touching
// the game. The rules worth testing are not visual — they are the promises: the file is
// what the descriptor says it is, the projection never writes a save, never takes a
// choice, and the score comes back exactly as it was.

import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import {
  PROJECTION,
  SCENE_CLIP_LIMIT,
  isSceneClip,
  formatBytes,
  formatClock,
  progressPercent,
  projectionMeta,
  resumePlan,
  wouldTouchSave,
  describeTime,
} from '../cinematic/js/engines/projection-engine.js';

const failures = [];
const check = (name, condition, detail = '') => {
  if (condition) { console.log(`ok   ${name}`); return; }
  failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
  console.log(`FAIL ${name}${detail ? ` — ${detail}` : ''}`);
};

// ── the descriptor tells the truth ─────────────────────────────────────────
const filmPath = PROJECTION.src;
const posterPath = PROJECTION.poster;
check('the montage exists where the descriptor says', fs.existsSync(filmPath), filmPath);
check('the poster exists where the descriptor says', fs.existsSync(posterPath), posterPath);
const realBytes = fs.existsSync(filmPath) ? fs.statSync(filmPath).size : 0;
check('the declared size is the size on disk', realBytes === PROJECTION.bytes, `${realBytes} vs ${PROJECTION.bytes}`);
check('the label matches the size', formatBytes(PROJECTION.bytes) === '8,7 MB', formatBytes(PROJECTION.bytes));

// ── and it is honest about not being a scene clip ──────────────────────────
check('the montage is heavier than a scene clip may be', !isSceneClip(PROJECTION.bytes));
check('the scene-clip limit is 8 MB', SCENE_CLIP_LIMIT === 8 * 1024 * 1024, String(SCENE_CLIP_LIMIT));
check('a normal clip still counts as a clip', isSceneClip(4 * 1024 * 1024));
const meta = projectionMeta();
check('the meta admits the oversize instead of hiding it', meta.oversizedForSceneClip === true);
check('the meta lists scenes, narrator, size and the save promise', meta.badges.join(' · ').includes('10 scen') && meta.badges.join(' · ').includes('lektor') && meta.badges.join(' · ').includes('8,7 MB') && meta.badges.join(' · ').includes('nie zmienia zapisu'), meta.badges.join(' · '));
check('the meta warns about data', /8,7 MB/.test(meta.warning) && /offline/.test(meta.warning), meta.warning);

// ── time helpers ───────────────────────────────────────────────────────────
check('the clock formats seconds', formatClock(7) === '0:07' && formatClock(102) === '1:42', formatClock(102));
check('the clock refuses unknown durations', formatClock(NaN) === '—' && formatClock(undefined) === '—');
check('progress clamps to 0–100', progressPercent(30, 60) === 50 && progressPercent(120, 60) === 100 && progressPercent(-5, 60) === 0);
check('progress survives a missing duration', progressPercent(3, 0) === 0 && progressPercent(3, undefined) === 0);
check('the readout pairs clock and total', (() => { const r = describeTime(12, 90); return r.clock === '0:12' && r.total === '1:30' && r.percent === 13; })());

// ── the promises ───────────────────────────────────────────────────────────
check('the projection never touches the save', wouldTouchSave() === false);
check('narration is not restarted behind the player’s back', resumePlan({ music: true, sfx: true }).narration === false);
check('the mix plan keeps what was on', resumePlan({ music: true, sfx: false }).music === true && resumePlan({ music: true, sfx: false }).sfx === false);
check('the mix plan keeps what was off', resumePlan({ music: false, sfx: false }).music === false);

// ── the service worker streams it, never caches it ─────────────────────────
const sw = fs.readFileSync(path.join('cinematic', 'sw.js'), 'utf8');
check('the montage is not in the precache', !/films\/keyframes-scenes-01-10/.test(sw) && !sw.includes(PROJECTION.src));
check('films are a network-only branch', /STREAM_PATTERN[\s\S]{0,200}fetch\(request\)/.test(sw));
// The cache name is versioned; the montage landed after v2, so anything from v3 up is fine.
const shellVersion = Number((sw.match(/const CACHE = 'fv-v(\d+)'/) || [])[1] || 0);
check('the shell cache is versioned past the montage', shellVersion >= 3, String(shellVersion));

// ── the page offers the film without loading it ────────────────────────────
const html = fs.readFileSync(path.join('cinematic', 'index.html'), 'utf8');
check('the intro offers the film', /id="projectionButton"/.test(html));
check('the video starts without a source', /<video id="projectionVideo"[^>]*preload="none"/.test(html) && !/id="projectionVideo"[^>]*src=/.test(html));
check('the layer starts hidden', /<section class="projection-screen" id="projectionScreen"[^>]*hidden/.test(html));
check('the layer is a labelled dialog', /id="projectionScreen" role="dialog" aria-modal="true" aria-labelledby="projectionTitle"/.test(html));
check('the poster is wired to a real file', html.includes(PROJECTION.poster) === false || fs.existsSync(posterPath));
const css = fs.readFileSync(path.join('cinematic', 'cinematic.css'), 'utf8');
check('the layer has styles', /\.projection-screen\s*\{/.test(css) && /\.projection-screen\[hidden\]\s*\{ display:none \}/.test(css));

// ── end to end in jsdom ────────────────────────────────────────────────────
const dom = new JSDOM(html, { url: 'http://localhost/cinematic/', pretendToBeVisual: true });
const { window } = dom;
globalThis.window = window;
globalThis.document = window.document;
globalThis.localStorage = window.localStorage;
globalThis.HTMLElement = window.HTMLElement;
globalThis.Element = window.Element;
globalThis.Node = window.Node;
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
let plays = 0;
let pauses = 0;
// jsdom's `paused` is read-only, so the stubs only count calls; the app reads the flag
// through `syncProjectionTime`, which we drive directly with timeupdate events.
window.HTMLMediaElement.prototype.play = function play() { plays += 1; return Promise.resolve(); };
window.HTMLMediaElement.prototype.pause = function pause() { pauses += 1; };
globalThis.Audio = class {
  constructor(src = '') { this.src = src; this.paused = true; this.volume = 1; this.loop = false; this.preload = ''; this.currentTime = 0; }
  play() { this.paused = false; return Promise.resolve(); }
  pause() { this.paused = true; }
};
globalThis.fetch = async () => ({ ok: false, status: 404, json: async () => ({}) });

const click = element => element.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true }));
const text = id => document.getElementById(id)?.textContent?.trim() ?? '';
const visible = id => document.getElementById(id)?.hidden === false;

try {
  await import('../cinematic/js/app.js');

  check('the game boots on the intro screen', visible('introScreen'));
  check('no save exists before the projection', localStorage.getItem('warsaw-cinematic-story-v1') === null);
  check('the video has no source until asked', document.getElementById('projectionVideo').getAttribute('src') === null);

  click(document.getElementById('projectionButton'));
  const video = document.getElementById('projectionVideo');
  check('the projection opens', visible('projectionScreen'));
  check('the stage is marked as projecting', document.body.classList.contains('is-projecting'));
  check('the film is fetched only now', (video.src || '').endsWith('assets/media/films/keyframes-scenes-01-10-lektor.mp4'), video.src);
  check('the film starts playing', plays >= 1);
  check('the note is the honest one', /nie zapisuje przebiegu/.test(text('projectionNote')), text('projectionNote'));
  check('the meta carries the size and the promise', /8,7 MB/.test(text('projectionMeta')) && /nie zmienia zapisu/.test(text('projectionMeta')), text('projectionMeta'));
  check('the dialog takes focus', document.activeElement === document.getElementById('projectionClose'));
  check('the projection wrote no save', localStorage.getItem('warsaw-cinematic-story-v1') === null && localStorage.getItem('warsaw-cinematic-endings-v1') === null);
  check('the game is still on the intro screen underneath', visible('introScreen'));

  video.currentTime = 30;
  Object.defineProperty(video, 'duration', { value: 120, configurable: true });
  video.dispatchEvent(new window.Event('timeupdate'));
  check('the clock follows the film', text('projectionClock') === '0:30 / 2:00', text('projectionClock'));
  check('the bar follows the clock', document.getElementById('projectionBar').style.width === '25%', document.getElementById('projectionBar').style.width);

  const playsBefore = plays;
  click(document.getElementById('projectionPlay'));
  check('the play button drives the film', plays > playsBefore, `${playsBefore} → ${plays}`);
  check('the play button names the next action', ['Odtwórz', 'Pauza'].includes(text('projectionPlay')), text('projectionPlay'));

  const pausesBefore = pauses;
  document.body.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
  check('Escape closes the projection', !visible('projectionScreen'));
  check('closing stops the film', pauses > pausesBefore);
  check('the stage loses the projecting mark', !document.body.classList.contains('is-projecting'));
  check('closing restores focus to the opener', document.activeElement === document.getElementById('projectionButton'));
  check('and still no save', localStorage.getItem('warsaw-cinematic-story-v1') === null);

  click(document.getElementById('projectionButton'));
  check('it can be opened again', visible('projectionScreen'));
  click(document.getElementById('projectionClose'));
  check('and closed with the button', !visible('projectionScreen'));
} catch (error) {
  failures.push(`the app threw: ${error?.stack || error}`);
  console.log(`FAIL the app threw: ${error?.stack || error}`);
}

console.log('');
if (failures.length) {
  console.log(`${failures.length} failed`);
  for (const failure of failures) console.log(` - ${failure}`);
  process.exit(1);
}
console.log('all projection checks passed');
process.exit(0);
