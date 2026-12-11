// A link that points at one scene, not at a whole run: ?mission=&scene=&view=preview
// opens director mode straight away and still records nothing. Boots the real
// app.js in jsdom, like tests/cinematic-director.mjs.

import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';

const html = fs.readFileSync(path.join('cinematic', 'index.html'), 'utf8');
const dom = new JSDOM(html, { url: 'http://localhost/cinematic/?mission=dawn&scene=dawn-1&view=preview', pretendToBeVisual: true });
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
const key = name => document.body.dispatchEvent(new window.KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const text = id => document.getElementById(id)?.textContent?.trim() ?? '';
const visible = id => document.getElementById(id)?.hidden === false;

try {
  await import('../cinematic/js/app.js');

  // ── the link opens the scene it names, in preview mode ───────────────────
  check('the preview link opens the stage', visible('storyScreen') && !visible('introScreen'));
  check('the preview bar explains the mode', visible('directorBar') && /PODGLĄD/.test(text('directorBar')));
  check('the named scene is the one on screen', text('sceneTitle') === 'Most nad Wisłą', text('sceneTitle'));
  check('the bar shows the position inside the mission', text('directorCounter') === '01 / 02', text('directorCounter'));
  check('a preview link writes no save', localStorage.getItem('warsaw-cinematic-story-v1') === null);
  check('a preview link records no ending', localStorage.getItem('warsaw-cinematic-endings-v1') === null);

  // ── stepping and sharing stay inside the preview ─────────────────────────
  click(document.getElementById('directorNext'));
  check('stepping forward follows the mission', text('sceneTitle') === 'Co zostawimy po sobie?', text('sceneTitle'));
  check('the finale is readable but not playable', [...document.querySelectorAll('#choiceList .choice-button')].every(button => button.disabled));
  click(document.getElementById('directorBrowse'));
  click(document.getElementById('directorShare'));
  await sleep(20);
  check('the preview can be shared as a link to the scene', /mission=dawn/.test(text('toast')) && /view=preview/.test(text('toast')), text('toast'));
  check('the shared scene link names the open scene', /scene=dawn-choice/.test(text('toast')), text('toast'));
  check('sharing never writes a save', localStorage.getItem('warsaw-cinematic-story-v1') === null);

  // ── leaving lands on the invitation, not in a run ────────────────────────
  key('Escape');
  key('Escape');
  check('leaving the preview returns to the intro', visible('introScreen') && !visible('storyScreen'));
  check('the intro still offers the link', visible('introLink'));
  check('the preview button is offered for the link', Boolean(document.getElementById('linkPreviewButton')) && document.getElementById('linkPreviewButton').hidden !== true);
  click(document.getElementById('linkPreviewButton'));
  check('the link card can open the same preview again', visible('directorBar') && text('sceneTitle') === 'Most nad Wisłą', text('sceneTitle'));
  key('Escape');
  click(document.getElementById('linkIgnoreButton'));
  check('ignoring the link clears the invitation', !visible('introLink'));
  check('ignoring the link leaves no run behind', localStorage.getItem('warsaw-cinematic-story-v1') === null);
  check('ignoring the link removes the query', !String(window.location.search || '').includes('view=preview'), window.location.search);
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
console.log('all preview-link checks passed');
process.exit(0);
