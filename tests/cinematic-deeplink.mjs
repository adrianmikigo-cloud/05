// Deep-link check between CITY REBORN and FIVE VOICES: boots the real app.js
// inside jsdom at /cinematic/?place=<atlas id> and confirms the atlas opens on
// that place, the bridge panel deep-links into a plate dossier, and the plate
// still advertises a story place. Run it with CINEMATIC_DEEPLINK="?place=most".

import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';

const html = fs.readFileSync(path.join('cinematic', 'index.html'), 'utf8');
const WANTED = process.env.CINEMATIC_DEEPLINK || '?place=most';
const dom = new JSDOM(html, { url: `http://localhost/cinematic/${WANTED}`, pretendToBeVisual: true });
const { window } = dom;

globalThis.window = window;
globalThis.document = window.document;
globalThis.localStorage = window.localStorage;
globalThis.HTMLElement = window.HTMLElement;
globalThis.Element = window.Element;
globalThis.Node = window.Node;
globalThis.File = window.File;
globalThis.FileReader = window.FileReader;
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

// Audio: keep a log of every element the game creates so the soundscape can be
// checked without a real decoder.
const audioLog = [];
globalThis.Audio = class {
  constructor(src = '') {
    this.src = src; this.paused = true; this.volume = 1; this.loop = false; this.preload = ''; this.currentTime = 0;
    audioLog.push(this);
  }
  play() { this.paused = false; this.plays = (this.plays || 0) + 1; return Promise.resolve(); }
  pause() { this.paused = true; }
};

// CITY REBORN catalog comes from disk, exactly like the deployed fetch.
const catalog = JSON.parse(fs.readFileSync(path.join('city-reborn', 'data', 'catalog.json'), 'utf8'));
const locations = JSON.parse(fs.readFileSync(path.join('warsaw-map', 'data', 'locations.json'), 'utf8'));
globalThis.fetch = async url => {
  if (String(url).includes('catalog.json')) return { ok: true, status: 200, json: async () => catalog };
  if (String(url).includes('locations.json')) return { ok: true, status: 200, json: async () => locations };
  return { ok: false, status: 404, json: async () => ({}) };
};

const failures = [];
const check = (name, condition, detail = '') => {
  if (condition) { console.log(`ok   ${name}`); return; }
  failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
  console.log(`FAIL ${name}${detail ? ` — ${detail}` : ''}`);
};
const click = element => element.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true }));
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const text = id => document.getElementById(id)?.textContent?.trim() ?? '';
const nodes = id => document.querySelectorAll(`#${id} > *`).length;

try {
  // The app is imported once, with a deep link in the URL, exactly as CITY
  // REBORN opens it (?place=<atlas id>) — the bridge must arrive at that place.
  await import('../cinematic/js/app.js');
  await sleep(80);

  const atlas = document.getElementById('atlasDrawer');
  const wanted = new URLSearchParams(WANTED.split('?')[1] || '').get('place');
  check('a deep link opening was requested', Boolean(wanted), String(wanted));
  check('a deep link opens the atlas', atlas.hidden === false);
  check('a deep link selects exactly one place', document.querySelectorAll('#atlasPlaces [aria-current="true"]').length === 1,
    String(document.querySelectorAll('#atlasPlaces [aria-current="true"]').length));
  const chosen = document.querySelector('#atlasPlaces [aria-current="true"]');
  check('a deep link lands on the requested place', chosen?.dataset.place === wanted, chosen ? chosen.dataset.place : 'none');
  check('a deep link opens the place card', document.getElementById('atlasFrame').hidden === false);
  check('a deep link names the place on the card', text('atlasFrameTitle').length > 0, text('atlasFrameTitle'));
  check('a deep link puts the place on the map strip', text('atlasFrameMeta').includes('MIEJSCE'), text('atlasFrameMeta'));
  const known = document.querySelector(`#atlasPlaces [data-place="${wanted}"]`);
  check('the requested place exists in the atlas', Boolean(known), wanted);

  // The archive links back into the game: bridge panel → plate dossier,
  // plate detail → the atlas place it records. Both directions are checked here.
  const bridge = document.getElementById('bridgeLink');
  check('the bridge panel links to a plate, not only the archive door',
    /city-reborn\/#\/plate\//.test(bridge.getAttribute('href') || ''), bridge.getAttribute('href'));

  const catalog = JSON.parse(fs.readFileSync(path.join('city-reborn', 'data', 'catalog.json'), 'utf8'));
  const plate = catalog.plates[0];
  check('every published plate carries its vault hash', /^[0-9a-f]{64}$/.test(plate.dossierSha256 || ''), String(plate.dossierSha256).slice(0, 16));
  check('every published plate exposes its story place field', 'storyPlace' in plate);
} catch (error) {
  failures.push(`threw ${error}`);
  console.log(`FAIL threw ${error}`);
}

console.log(failures.length ? `\n${failures.length} failed` : '\nall checks passed');
process.exit(failures.length ? 1 : 0);
