// Controls: the shortcut sheet is generated from controls-engine.js and shown in
// Settings + on the first screen. This test proves three things:
//   1. the engine's own data is complete,
//   2. every key the real `keydown` handler reacts to is on the sheet,
//   3. the swipe thresholds the sheet quotes are the ones the slider uses.

import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import { CONTROL_GROUPS, SWIPE, KEY_ALIASES, aliasKey, documentedKeys, introHint } from '../cinematic/js/engines/controls-engine.js';

const failures = [];
const check = (name, condition, detail = '') => {
  if (condition) { console.log(`ok   ${name}`); return; }
  failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
  console.log(`FAIL ${name}${detail ? ` — ${detail}` : ''}`);
};

check('four control groups', CONTROL_GROUPS.length === 4, `got ${CONTROL_GROUPS.length}`);
check('every row has keys and a label', CONTROL_GROUPS.every(group => group.rows.length && group.rows.every(row => row.keys.length && row.label.trim())));
check('group keys are unique', new Set(CONTROL_GROUPS.map(group => group.key)).size === CONTROL_GROUPS.length);
check('swipe threshold is 65 px', SWIPE.minPx === 65, `got ${SWIPE.minPx}`);

// --- the sheet cannot drift from the handler -------------------------------
const app = fs.readFileSync(path.join('cinematic', 'js', 'app.js'), 'utf8');
const literals = new Set();
for (const match of app.matchAll(/event\.key\s*===\s*'([^']+)'/g)) literals.add(match[1]);
for (const match of app.matchAll(/\[((?:\s*'[^']+',?)+)\]\s*\.includes\(event\.key\)/g)) {
  for (const key of match[1].matchAll(/'([^']+)'/g)) literals.add(key[1]);
}
check('the handler reacts to keys at all', literals.size >= 8, `found ${literals.size}`);
check('the scanner sees inline lists too', literals.has('Enter') && literals.has('ArrowLeft'), [...literals].join(' '));

const documented = new Set(documentedKeys());
const missing = [...literals].map(aliasKey).filter(key => !documented.has(key));
check('every handled key is on the sheet', missing.length === 0, `missing: ${missing.join(', ')}`);

// Gesture rows are prose, not key tokens — they must not invent keys the code ignores.
const proseTokens = CONTROL_GROUPS.flatMap(group => group.rows.flatMap(row => row.keys)).filter(key => !KEY_ALIASES[key] && !Object.values(KEY_ALIASES).includes(key));
check('gesture rows are described, not bound', proseTokens.every(token => /klik|dotknij|przesuń/.test(token)), proseTokens.join(', '));

check('intro hint mentions the gesture', /palcem/.test(introHint()) && /Strzałki/.test(introHint()));

// --- the slider really uses the documented numbers ------------------------
const slider = fs.readFileSync(path.join('cinematic', 'js', 'engines', 'slider-engine.js'), 'utf8');
check('slider imports the shared swipe budget', /import \{ SWIPE \} from '\.\/controls-engine\.js/.test(slider));
check('slider compares against SWIPE', /SWIPE\.minPx/.test(slider) && /SWIPE\.slope/.test(slider));
check('no stray swipe constant in the slider', !/\b65\b/.test(slider) && !/\b1\.2\b/.test(slider));
check('gesture row quotes the real threshold', CONTROL_GROUPS.flatMap(g => g.rows).some(row => row.label.includes(`${SWIPE.minPx} px`)));

// --- the rendered drawer ---------------------------------------------------
const html = fs.readFileSync(path.join('cinematic', 'index.html'), 'utf8');
const dom = new JSDOM(html, { url: 'http://localhost/cinematic/', pretendToBeVisual: true });
const { document } = dom.window;
check('settings drawer holds the sheet', Boolean(document.querySelector('#settingsDrawer #controlsList')));
check('sheet has a heading for screen readers', document.querySelector('#settingsDrawer #controlsHeading')?.tagName === 'H3');
check('first screen carries the hint slot', Boolean(document.querySelector('#introScreen #introHint')));

// --- the real app renders the sheet ---------------------------------------
// Boot app.js exactly as the page does: the sheet must come from `renderControls()`
// at startup, not from a test-only copy of the renderer.
const { window } = dom;
globalThis.window = window;
globalThis.document = document;
globalThis.localStorage = window.localStorage;
globalThis.HTMLElement = window.HTMLElement;
globalThis.Element = window.Element;
globalThis.Node = window.Node;
globalThis.getComputedStyle = window.getComputedStyle;
globalThis.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
globalThis.innerWidth = 1440;
globalThis.innerHeight = 900;
globalThis.requestAnimationFrame = callback => setTimeout(callback, 0);
globalThis.Image = class { constructor() { this.complete = false; this.naturalWidth = 0; } set src(value) { this._src = value; } get src() { return this._src; } };
window.HTMLMediaElement.prototype.play = () => Promise.resolve();
window.HTMLMediaElement.prototype.pause = () => {};
globalThis.Audio = class { constructor(src = '') { this.src = src; this.paused = true; this.volume = 1; } play() { this.paused = false; return Promise.resolve(); } pause() { this.paused = true; } };
globalThis.fetch = async () => ({ ok: false, status: 404, json: async () => ({}) });

await import('../cinematic/js/app.js');

const rows = [...document.querySelectorAll('#controlsList .controls-group li')];
const expected = CONTROL_GROUPS.reduce((sum, group) => sum + group.rows.length, 0);
check('the app fills the sheet on boot', rows.length === expected, `${rows.length} / ${expected}`);
check('group titles survive the boot', [...document.querySelectorAll('#controlsList h4')].map(node => node.textContent).join('|') === CONTROL_GROUPS.map(group => group.title).join('|'));
check('keys render as <kbd> chips', document.querySelectorAll('#controlsList kbd').length >= 14);
check('rows pair keys with a label', rows.every(row => row.querySelector('.controls-keys') && row.querySelector('.controls-label')));
check('hotkeys appear as single letters', ['M', 'A', 'K', 'P'].every(key => [...document.querySelectorAll('#controlsList kbd')].some(chip => chip.textContent === key)));
check('the first screen carries the hint', document.getElementById('introHint').textContent === introHint(), document.getElementById('introHint').textContent);
check('hint is plain text, no markup', document.getElementById('introHint').children.length === 0);
check('the sheet lives inside the settings drawer, hidden until opened', document.getElementById('settingsDrawer').hidden === true && document.querySelectorAll('#settingsDrawer #controlsList li').length === expected);

// --- CSS: the sheet is readable and survives small screens ---------------
const css = fs.readFileSync(path.join('cinematic', 'cinematic.css'), 'utf8');
check('kbd chips are styled', /\.controls kbd\s*\{/.test(css));
check('sheet has a phone layout', /@media \(max-width: 760px\)[^{]*\{[^}]*\.controls-group li/.test(css));
check('no animation is required to read it', !/\.controls[^{]*\{[^}]*animation:/.test(css));

console.log('');
console.log(failures.length ? `${failures.length} failed` : 'all controls checks passed');
// The booted app keeps audio timers alive; exit explicitly like the other suites.
process.exit(failures.length ? 1 : 0);
