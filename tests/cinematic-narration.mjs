// Narration: who reads the story, and what happens when a line has no recording.
//
// The interesting part is not the audio — it is the honesty. A scene either has its own
// clip (the lektor reads exactly that text) or it does not, and then the mission recording
// plays while the code says `fallback`. Silence is a third, deliberate state.
//
// The map is checked against the disk in both directions: a clip on disk that nobody
// references is dead weight, and a reference without a file is a promise the game cannot
// keep.

import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import {
  SCENE_NARRATION,
  NARRATION_PREFERENCES,
  NARRATION_LABEL,
  NARRATION_HINT,
  NARRATION_VOICE,
  narrationFile,
  narrationCoverage,
  normalisePreference,
  resolveNarration,
  describeSource,
} from '../cinematic/js/engines/narration-engine.js';
import { world } from '../cinematic/js/data.js';

const failures = [];
const check = (name, condition, detail = '') => {
  if (condition) { console.log(`ok   ${name}`); return; }
  failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
  console.log(`FAIL ${name}${detail ? ` — ${detail}` : ''}`);
};

const NARRATION_DIR = path.join('assets', 'audio', 'narration');
const scenes = Object.values(world.missions).flatMap(mission => mission.scenes.map(scene => ({ ...scene, missionAudio: mission.audio })));

// ── every scene knows where it stands ──────────────────────────────────────
check('the season has twelve scenes', scenes.length === 12, String(scenes.length));
const knownIds = new Set(scenes.map(scene => scene.id));
const mappedIds = Object.keys(SCENE_NARRATION);
check('every mapped scene exists in the story', mappedIds.every(id => knownIds.has(id)), mappedIds.filter(id => !knownIds.has(id)).join(', '));

const coverage = narrationCoverage(scenes.map(scene => scene.id));
check('coverage is counted, not guessed', coverage.covered.length + coverage.missing.length === 12, JSON.stringify({ covered: coverage.covered.length, missing: coverage.missing.length }));
check('a scene without a clip is reported as missing', coverage.missing.every(id => narrationFile(id) === null));

// ── the map and the disk agree ─────────────────────────────────────────────
for (const [sceneId, file] of Object.entries(SCENE_NARRATION)) {
  const full = path.join(NARRATION_DIR, file);
  const exists = fs.existsSync(full);
  check(`the clip for ${sceneId} exists`, exists, file);
  if (exists) {
    const size = fs.statSync(full).size;
    check(`the clip for ${sceneId} is a real recording`, size > 5000 && size < 1024 * 1024, `${Math.round(size / 1024)} kB`);
  }
}
const onDisk = fs.readdirSync(NARRATION_DIR).filter(name => name.endsWith('.mp3'));
const unreferenced = onDisk.filter(name => !Object.values(SCENE_NARRATION).includes(name));
check('no clip on disk is orphaned', unreferenced.length === 0, unreferenced.join(', '));
const wavOnDisk = fs.readdirSync(NARRATION_DIR).filter(name => name.endsWith('.wav'));
check('the human lektor recording is untouched', wavOnDisk.length === 1, wavOnDisk.join(', '));

// ── the three preferences, and the fallback ────────────────────────────────
check('three preferences are offered', NARRATION_PREFERENCES.join(',') === 'ai,mission,off', NARRATION_PREFERENCES.join(','));
check('each preference has a label and a hint', NARRATION_PREFERENCES.every(value => NARRATION_LABEL[value] && NARRATION_HINT[value]));
check('an unknown preference falls back to ai', normalisePreference('shout') === 'ai' && normalisePreference(undefined) === 'ai');

const withClip = scenes.find(scene => narrationFile(scene.id));
// All twelve scenes are recorded now, so the fallback is proven on an id the map does not
// know — the same path a newly written scene takes before anyone records it.
const withoutClip = scenes.find(scene => !narrationFile(scene.id)) || { id: 'scena-bez-nagrania', missionAudio: scenes[0].missionAudio };
check('the harness covers both the clip and the fallback path', Boolean(withClip) && Boolean(withoutClip), `${withClip?.id} / ${withoutClip?.id}`);
check('every scene in the season has its own clip', scenes.every(scene => narrationFile(scene.id)), String(scenes.filter(s => !narrationFile(s.id)).length));

const aiWithClip = resolveNarration({ preference: 'ai', sceneId: withClip.id, missionAudio: withClip.missionAudio });
check('a voiced scene plays its own clip', aiWithClip.kind === 'scene' && aiWithClip.file === narrationFile(withClip.id) && aiWithClip.reason === 'scene-clip', JSON.stringify(aiWithClip));

const aiWithout = resolveNarration({ preference: 'ai', sceneId: withoutClip.id, missionAudio: withoutClip.missionAudio });
check('an unvoiced scene falls back to the mission recording', aiWithout.kind === 'mission' && aiWithout.file === withoutClip.missionAudio && aiWithout.reason === 'fallback', JSON.stringify(aiWithout));
check('and says so in words', describeSource(aiWithout).includes('bez klipu sceny'), describeSource(aiWithout));

const mission = resolveNarration({ preference: 'mission', sceneId: withClip.id, missionAudio: withClip.missionAudio });
check('the mission preference ignores the clip', mission.kind === 'mission' && mission.reason === 'preference-mission', JSON.stringify(mission));

const off = resolveNarration({ preference: 'off', sceneId: withClip.id, missionAudio: withClip.missionAudio });
check('off means silence, not a quieter clip', off.kind === 'silent' && off.file === '' && off.reason === 'preference-off', JSON.stringify(off));

const noAudio = resolveNarration({ preference: 'mission', sceneId: withClip.id, missionAudio: '' });
check('no mission recording is silence, not a crash', noAudio.kind === 'silent' && noAudio.reason === 'no-mission-audio');
check('the voice is documented', Boolean(NARRATION_VOICE.id) && /voice-/.test(NARRATION_VOICE.id), NARRATION_VOICE.id);
check('the voice warns that ids do not travel', /sesji/.test(NARRATION_VOICE.note));

// ── the page ───────────────────────────────────────────────────────────────
const html = fs.readFileSync(path.join('cinematic', 'index.html'), 'utf8');
check('settings offer a lektor choice', /id="narrationSelect"/.test(html));
check('settings explain the current mode', /id="narrationNote"/.test(html));
check('the app imports the engine', fs.readFileSync(path.join('cinematic/js/app.js'), 'utf8').includes('narration-engine.js'));
const sw = fs.readFileSync(path.join('cinematic', 'sw.js'), 'utf8');
check('the engine is in the offline shell', sw.includes("'./js/engines/narration-engine.js'"));

// ── end to end ─────────────────────────────────────────────────────────────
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
const narration = document.getElementById('narrationAudio');
const played = [];
// Only the narration element counts: the scene video is an HTMLMediaElement as well and
// plays on every render, which would drown the assertion.
window.HTMLMediaElement.prototype.play = function play() {
  if (this.id === 'narrationAudio' && this.src) played.push(this.src);
  return Promise.resolve();
};
window.HTMLMediaElement.prototype.pause = function pause() {};
window.HTMLMediaElement.prototype.load = function load() {};
Object.defineProperty(window.HTMLMediaElement.prototype, 'paused', { configurable: true, get() { return false; } });
globalThis.Audio = class {
  constructor(src = '') { this.src = src; this.paused = true; this.volume = 1; this.loop = false; this.preload = ''; this.currentTime = 0; }
  play() { this.paused = false; return Promise.resolve(); }
  pause() { this.paused = true; }
};
globalThis.fetch = async () => ({ ok: false, status: 404, json: async () => ({}) });

const click = element => element.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true }));
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const lastSrc = () => played[played.length - 1] || '';

try {
  await import('../cinematic/js/app.js');
  click(document.getElementById('startButton'));
  await sleep(60);
  check('the first scene plays its own clip', /assets\/audio\/narration\/scene-01-intro-1\.mp3$/.test(lastSrc()), lastSrc());
  check('and the file really exists', (() => { const name = lastSrc().split('/').pop(); return fs.existsSync(path.join(NARRATION_DIR, name)); })());

  click(document.getElementById('openSettings'));
  const select = document.getElementById('narrationSelect');
  check('the select offers three modes', select.options.length === 3, String(select.options.length));
  check('the note counts the voiced scenes', /\d+ z 12 scen/.test(document.getElementById('narrationNote').textContent), document.getElementById('narrationNote').textContent);

  select.value = 'mission';
  select.dispatchEvent(new window.Event('change', { bubbles: true }));
  await sleep(60);
  check('choosing the mission recording switches the source', lastSrc().includes('/book02/audio/'), lastSrc());

  const before = played.length;
  select.value = 'off';
  select.dispatchEvent(new window.Event('change', { bubbles: true }));
  await sleep(60);
  check('choosing silence plays nothing new', played.length === before, `${before} → ${played.length}`);

  select.value = 'ai';
  select.dispatchEvent(new window.Event('change', { bubbles: true }));
  await sleep(60);
  check('coming back to the lektor plays the scene clip again', /narration\/scene-01/.test(lastSrc()), lastSrc());
  check('the preference is saved with the run', JSON.parse(localStorage.getItem('warsaw-cinematic-story-v1') || '{}').preferences?.narration === 'ai', localStorage.getItem('warsaw-cinematic-story-v1')?.slice(0, 120));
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
console.log('all narration checks passed');
process.exit(0);
