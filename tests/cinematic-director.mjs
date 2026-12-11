// Integration check for director mode: browse every scene, preview it without
// touching the save, step through the mission and come back exactly where the
// player was. Boots the real app.js in jsdom, like tests/cinematic-ui.mjs.

import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import { world } from '../cinematic/js/data.js';
import { buildSceneIndex } from '../cinematic/js/engines/director-engine.js';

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

const failures = [];
const check = (name, condition, detail = '') => {
  if (condition) { console.log(`ok   ${name}`); return; }
  failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
  console.log(`FAIL ${name}${detail ? ` — ${detail}` : ''}`);
};
const click = element => element.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true }));
const key = (name, target = document.body) => target.dispatchEvent(new window.KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const text = id => document.getElementById(id)?.textContent?.trim() ?? '';
const visible = id => document.getElementById(id)?.hidden === false;

try {
  await import('../cinematic/js/app.js');

  // ── the intro can open the browser without starting a run ───────────────
  click(document.getElementById('introDirector'));
  check('the intro offers the director mode', visible('directorBar'));
  check('the browser opens over a silent preview', visible('directorDrawer'));
  check('opening the browser wrote no save', localStorage.getItem('warsaw-cinematic-story-v1') === null);
  key('Escape');
  key('Escape');
  check('leaving the preview returns to the intro', visible('introScreen') && !visible('directorBar'));
  check('the intro preview left no save behind', localStorage.getItem('warsaw-cinematic-story-v1') === null);

  // ── a real run, saved ─────────────────────────────────────────────────────
  click(document.getElementById('startButton'));
  click(document.getElementById('chapterCardSkip'));
  click(document.getElementById('continueButtonStory'));
  await sleep(10);
  const beforeSave = localStorage.getItem('warsaw-cinematic-story-v1');
  const beforeScene = text('sceneTitle');
  const beforeCounter = text('sceneCounter');
  check('the run starts on the prologue', text('sceneTitle') === 'Przystanek widmo', beforeScene);
  check('a real run is written to the save', Boolean(beforeSave));

  // ── the browser lists every scene ────────────────────────────────────────
  key('d');
  check('D opens the director drawer', visible('directorDrawer'));
  check('the drawer lists every mission', document.querySelectorAll('#directorList .director-mission').length === 5, String(document.querySelectorAll('#directorList .director-mission').length));
  const expectedScenes = buildSceneIndex(world).reduce((total, group) => total + group.scenes.length, 0);
  check('the drawer lists every scene', document.querySelectorAll('#directorList .director-scene').length === expectedScenes, `${document.querySelectorAll('#directorList .director-scene').length} of ${expectedScenes}`);
  check('no scene is marked as current before the first preview', document.querySelectorAll('#directorList .director-scene.is-current').length === 0);
  check('the drawer counts what it lists', /scen/.test(text('directorFoot')), text('directorFoot'));

  // ── previewing the finale from a fresh save ──────────────────────────────
  const rows = [...document.querySelectorAll('#directorList .director-scene')];
  const finaleRow = rows.find(row => row.textContent.includes('Co zostawimy po sobie'));
  check('the browser can reach the finale', Boolean(finaleRow));
  click(finaleRow);
  check('previewing closes the drawer', !visible('directorDrawer'));
  check('the preview bar appears', visible('directorBar'));
  check('the bar names the previewed scene', text('directorLabel').includes('Co zostawimy po sobie'), text('directorLabel'));
  check('the bar counts the position in the mission', /0?2 \/ 0?2/.test(text('directorCounter')), text('directorCounter'));
  check('the stage shows the previewed scene', text('sceneTitle') === 'Co zostawimy po sobie?', text('sceneTitle'));
  check('the bar says nothing is recorded', /nie trafia do zapisu/.test(text('directorNote')), text('directorNote'));
  check('a preview never writes the save', localStorage.getItem('warsaw-cinematic-story-v1') === beforeSave);

  // ── decisions are visible but not taken ─────────────────────────────────
  const choices = [...document.querySelectorAll('#choiceList .choice-button')];
  check('the finale still shows its decisions', choices.length === 4, String(choices.length));
  check('every decision is disabled in a preview', choices.every(button => button.disabled));
  check('the lock explains why', choices.every(button => button.textContent.includes('Podgląd')));
  check('the ending card is not offered in a preview', !visible('endingActions'));
  check('previewing never records an ending', localStorage.getItem('warsaw-cinematic-endings-v1') === null);
  click(choices[0]);
  await sleep(10);
  check('clicking a decision in a preview changes nothing', localStorage.getItem('warsaw-cinematic-story-v1') === beforeSave);

  // ── stepping inside the mission ─────────────────────────────────────────
  check('the last scene cannot step forward', document.getElementById('directorNext').disabled === true);
  click(document.getElementById('directorPrev'));
  check('stepping back moves the stage', text('sceneTitle') === 'Most nad Wisłą', text('sceneTitle'));
  check('stepping back keeps the save untouched', localStorage.getItem('warsaw-cinematic-story-v1') === beforeSave);
  click(document.getElementById('directorNext'));
  check('stepping forward returns to the finale', text('sceneTitle') === 'Co zostawimy po sobie?', text('sceneTitle'));

  // ── jumping to an earlier mission by keyboard ───────────────────────────
  key('ArrowLeft');
  check('the left arrow steps the preview', text('sceneTitle') === 'Most nad Wisłą', text('sceneTitle'));
  click(document.getElementById('directorBrowse'));
  check('Sceny reopens the browser mid-preview', visible('directorDrawer'));
  check('the current scene is marked in the browser', document.querySelectorAll('#directorList .director-scene.is-current').length === 1);
  const prologueRow = [...document.querySelectorAll('#directorList .director-scene')].find(row => row.textContent.includes('Przystanek widmo'));
  click(prologueRow);
  check('another mission can be previewed', text('sceneTitle') === 'Przystanek widmo', text('sceneTitle'));
  check('the chapter card stays out of a preview', !visible('chapterCard'));

  // ── leaving the preview ─────────────────────────────────────────────────
  key('Escape');
  check('Escape leaves the preview', !visible('directorBar'));
  check('the player is back on their own scene', text('sceneTitle') === beforeScene, text('sceneTitle'));
  check('the counter is back too', text('sceneCounter') === beforeCounter, `${text('sceneCounter')} vs ${beforeCounter}`);
  check('the save survived the whole preview', localStorage.getItem('warsaw-cinematic-story-v1') === beforeSave);
  check('the run can continue normally after a preview', visible('continueButtonStory'));

  // ── the settings entry ──────────────────────────────────────────────────
  click(document.getElementById('openSettings'));
  const entry = document.getElementById('openDirector');
  check('settings offer the director mode', Boolean(entry) && entry.hidden !== true);
  click(entry);
  check('the settings entry opens the browser', visible('directorDrawer') && !visible('settingsDrawer'));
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
console.log('all director checks passed');
process.exit(0);
