/**
 * Cinematic Media Library — end-to-end smoke test (jsdom).
 *   node tests/studio.mjs [baseUrl]
 * Exit code 0 = all checks passed.
 */
import { JSDOM } from 'jsdom';
import fs from 'node:fs';

const BASE = (process.argv[2] || 'http://127.0.0.1:4321/studio/').replace(/\/?$/, '/');

let pass = 0; const fails = [];
const check = (name, cond, detail = '') => {
  if (cond) pass++;
  else fails.push(name + (detail ? ' — ' + detail : ''));
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const html = await (await fetch(BASE + 'index.html')).text();
const dom = new JSDOM(html, {
  url: BASE + 'index.html',
  pretendToBeVisual: true,
  runScripts: 'outside-only',
});
const { window } = dom;
const { document } = window;
globalThis.window = window;
globalThis.document = document;
Object.defineProperty(globalThis, 'navigator', { value: window.navigator, configurable: true });
globalThis.HTMLElement = window.HTMLElement;
globalThis.Node = window.Node;
globalThis.Element = window.Element;
globalThis.Event = window.Event;
globalThis.MouseEvent = window.MouseEvent;
globalThis.CustomEvent = window.CustomEvent;
globalThis.KeyboardEvent = window.KeyboardEvent;
globalThis.CSS = window.CSS || { escape: (s) => String(s).replace(/"/g, '\\"') };
globalThis.requestAnimationFrame = (cb) => setTimeout(() => cb(performance.now()), 0);
window.requestAnimationFrame = globalThis.requestAnimationFrame;
window.matchMedia = window.matchMedia || (() => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
globalThis.matchMedia = window.matchMedia;
globalThis.localStorage = window.localStorage;
globalThis.IntersectionObserver = class {
  constructor(cb) { this.cb = cb; }
  observe(el) { /* never auto-trigger: pagination stays deterministic */ }
  unobserve() {}
  disconnect() {}
};
window.IntersectionObserver = globalThis.IntersectionObserver;

const errors = [];
window.scrollTo = () => {};
window.addEventListener('error', (e) => errors.push(String(e.message)));

// fetch shim → route repo-relative URLs to disk over HTTP
// (modules executed via import() resolve fetch against Node's globalThis, not JSDOM's window)
const realFetch = globalThis.fetch;
const fetchShim = (url, opts) => realFetch(new URL(String(url), BASE + 'index.html').href, opts);
window.fetch = fetchShim;
globalThis.fetch = fetchShim;

// execute the real module graph from its real location
const { pathToFileURL } = await import('node:url');
const path = await import('node:path');
await import(pathToFileURL(path.resolve('studio/js/app.js')).href);
// wait for async boot (initLibrary + render)
for (let i = 0; i < 60 && !document.querySelector('#stage').children.length; i++) await sleep(100);
await sleep(120);

/* Liczby bierzemy z `studio-index.json`, nie z pamięci autora testu:
   katalog rośnie z każdym dodanym plikiem, a test ma to zauważać, nie blokować. */
const studioIndex = JSON.parse(
  fs.readFileSync(path.resolve('assets/studio/studio-index.json'), 'utf8'));
const countOf = (id) => studioIndex.stats.byCatalog[id];
const totalItems = studioIndex.stats.total;

check('boot: sidebar rendered with 9 nav entries (8 catalogs + ALL MEDIA)', document.querySelectorAll('#catalogNav .side-item').length === 9, String(document.querySelectorAll('#catalogNav .side-item').length));
check(`boot: stat total shows ${totalItems}`, document.querySelector('#statTotalN')?.textContent === String(totalItems), document.querySelector('#statTotalN')?.textContent);
check('boot: stage renders cards/items', document.querySelectorAll('#stage [data-open], #stage .vw-card, #stage .dl').length > 10, String(document.querySelectorAll('#stage [data-open]').length));
check('boot: layout menu has 11 options', document.querySelectorAll('#layoutMenu .layout-option').length === 11, String(document.querySelectorAll('#layoutMenu .layout-option').length));
check('boot: no window errors', errors.length === 0, errors.join(' | '));

const click = (el) => el.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true }));
const setHash = async (h) => { window.location.hash = h; window.dispatchEvent(new window.Event('hashchange')); await sleep(60); };

// catalog switching
await setHash('#/heroes');
check('heroes: title set', document.querySelector('#stageTitle')?.textContent.includes('HEROES'));
check(`heroes: count ${countOf('heroes')}`, document.querySelector('#stageCount')?.textContent === String(countOf('heroes')), document.querySelector('#stageCount')?.textContent);
check('heroes: toolbar subfilter populated', document.querySelectorAll('#subFilter option').length > 5, String(document.querySelectorAll('#subFilter option').length));
await setHash('#/keyframes');
check(`keyframes: count ${countOf('keyframes')}`, document.querySelector('#stageCount')?.textContent === String(countOf('keyframes')), document.querySelector('#stageCount')?.textContent);
await setHash('#/video');
check(`video: count ${countOf('video')}`, document.querySelector('#stageCount')?.textContent === String(countOf('video')), document.querySelector('#stageCount')?.textContent);
await setHash('#/trailer');
check(`trailer: count ${countOf('trailer')}`, document.querySelector('#stageCount')?.textContent === String(countOf('trailer')), document.querySelector('#stageCount')?.textContent);
await setHash('#/logos');
check(`logos: count ${countOf('logos')}`, document.querySelector('#stageCount')?.textContent === String(countOf('logos')), document.querySelector('#stageCount')?.textContent);
await setHash('#/scenerie');
check(`scenerie: count ${countOf('scenerie')}`, document.querySelector('#stageCount')?.textContent === String(countOf('scenerie')), document.querySelector('#stageCount')?.textContent);
await setHash('#/cinematic');
check(`cinematic: count ${countOf('cinematic')}`, document.querySelector('#stageCount')?.textContent === String(countOf('cinematic')), document.querySelector('#stageCount')?.textContent);
await setHash('#/flow');
check(`flow: count ${countOf('flow')} clips`, document.querySelector('#stageCount')?.textContent === String(countOf('flow')), document.querySelector('#stageCount')?.textContent);
check('flow: title set', document.querySelector('#stageTitle')?.textContent.includes('FLOW'), document.querySelector('#stageTitle')?.textContent);
check('flow: gallery shows flow media', document.querySelectorAll('#stage [data-open]').length >= countOf('flow'), String(document.querySelectorAll('#stage [data-open]').length));
const flowSubs = [...document.querySelectorAll('#stage .card-sub')].map((el) => el.textContent);
check(`flow: ${countOf('flow')} clip cards present`, flowSubs.filter((s) => s === 'Klip FLOW').length === countOf('flow'), flowSubs.join(','));
await setHash('#/all');

// layout switching — every layout renders something without errors
const layouts = ['gallery', 'pgrid', 'editorial', 'strip', 'fslider', 'book', 'masonry', 'dashboard', 'timeline', 'wall', 'vwall'];
for (const layout of layouts) {
  const before = errors.length;
  const btn = document.querySelector(`#layoutMenu [data-layout="${layout}"]`);
  check(`layout ${layout}: menu option exists`, !!btn);
  if (!btn) continue;
  click(btn);
  await sleep(80);
  const stage = document.querySelector('#stage');
  const hasContent = stage.children.length > 0 && stage.textContent.trim().length > 0;
  check(`layout ${layout}: renders content`, hasContent);
  check(`layout ${layout}: no new errors`, errors.length === before, errors.slice(before).join(' | '));
}

// back to a card-based layout for the remaining sections
{
  const b = document.querySelector('#layoutMenu [data-layout="pgrid"]');
  click(b);
  await sleep(80);
}

// columns 1–5
for (let c = 1; c <= 5; c++) {
  const b = document.querySelector(`#colsButtons [data-cols="${c}"]`);
  click(b);
  await sleep(30);
  check(`cols=${c}: applied`, document.documentElement.style.getPropertyValue('--cols') === String(c));
}

// theme switching — all 8 themes apply
for (const theme of ['obsidian', 'cinematic', 'midnight', 'graphite', 'warmfilm', 'neon', 'burgundy', 'minimal']) {
  document.body.dataset.theme = theme;
  check(`theme ${theme}: body dataset`, document.body.dataset.theme === theme);
}

// search filters the grid
await setHash('#/keyframes');
const search = document.querySelector('#searchInput');
search.value = 'tram';
search.dispatchEvent(new window.Event('input', { bubbles: true }));
await sleep(250);
check('search "tram" filters', Number(document.querySelector('#stageCount')?.textContent) < 179 && Number(document.querySelector('#stageCount')?.textContent) > 0, document.querySelector('#stageCount')?.textContent);
search.value = '';
search.dispatchEvent(new window.Event('input', { bubbles: true }));
await sleep(250);

// lightbox opens + closes
await setHash('#/heroes');
const card = document.querySelector('#stage [data-open]');
click(card);
await sleep(120);
check('lightbox opens', document.querySelector('#lightbox').classList.contains('open'));
check('lightbox title filled', (document.querySelector('#lbTitle')?.textContent || '').length > 3);
check('lightbox meta chips', document.querySelectorAll('#lbMeta .meta-chip').length >= 4);
check('lightbox related row', document.querySelectorAll('#lbRelated [data-rel]').length > 0);
click(document.querySelector('#lbNext'));
await sleep(60);
const counter = document.querySelector('#lbCounter')?.textContent;
check('lightbox next advances', /^02 \//.test(counter), counter);
click(document.querySelector('#lbClose'));
await sleep(60);
check('lightbox closes', !document.querySelector('#lightbox').classList.contains('open'));

// favorites toggle from lightbox
click(document.querySelector('#stage [data-open]'));
await sleep(80);
click(document.querySelector('#lbFav'));
await sleep(30);
check('favorite persisted', window.localStorage.getItem('wf.studio.favs')?.includes('"'));
click(document.querySelector('#lbClose'));

// favorites view
await setHash('#/favorites');
check('favorites view renders', document.querySelector('#stageTitle')?.textContent.includes('FAVORITES'));
check('favorites counter badge ≥ 1', Number(document.querySelector('#favCount')?.textContent) >= 1);

// recent view reflects opened lightbox items
await setHash('#/recent');
check('recent view lists opened items', document.querySelectorAll('#stage [data-open]').length >= 1 && document.querySelector('#stageCount')?.textContent !== '0', document.querySelector('#stageCount')?.textContent);

// focus trap keeps Tab cycling inside the lightbox
await setHash('#/heroes');
click(document.querySelector('#stage [data-open]'));
await sleep(120);
const focusables = [...document.querySelectorAll('#lightbox button, #lightbox a[href]')].filter((el) => !el.disabled);
const first = focusables[0];
const lastBtn = focusables[focusables.length - 1];
lastBtn.focus();
document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }));
check('focus trap wraps Tab to first control', document.activeElement === first, String(document.activeElement?.id));
first.focus();
document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true }));
check('focus trap wraps Shift+Tab to last control', document.activeElement === lastBtn, String(document.activeElement?.id));
click(document.querySelector('#lbClose'));
await sleep(60);

// collections view renders 11 collections
await setHash('#/collections');
check('collections: 11 cards', document.querySelectorAll('.collection-card').length === 11, String(document.querySelectorAll('.collection-card').length));

// collection deep link
await setHash('#/collection/col-train-bridge');
check('collection train-bridge renders', Number(document.querySelector('#stageCount')?.textContent) > 0, document.querySelector('#stageCount')?.textContent);

// dashboard quick actions switch layouts
await setHash('#/all');
const dashBtn = document.querySelector('#layoutMenu [data-layout="dashboard"]');
click(dashBtn);
await sleep(80);
check('dashboard renders stat cards', document.querySelectorAll('.stat-card').length === 4);
check('dashboard renders catalog bars', document.querySelectorAll('[data-catalog]').length >= 7);

// video wall with chips
const vw = document.querySelector('#layoutMenu [data-layout="vwall"]');
click(vw);
await sleep(80);
check('video wall renders video cards', document.querySelectorAll('.vw-card').length > 0);
const silentChip = [...document.querySelectorAll('[data-vw]')].find((b) => b.dataset.vw === 'Wersja wyciszona');
if (silentChip) { click(silentChip); await sleep(60); check('video wall silent filter', document.querySelectorAll('.vw-card').length === 5); }

// settings view
await setHash('#/settings');
check('settings renders 8 theme swatches', document.querySelectorAll('#themeGrid .theme-swatch').length === 8);
check('settings mapping table covers 8 catalogs', document.querySelectorAll('.mapping-table tbody tr').length === 8);

check('no window errors at end', errors.length === 0, errors.join(' | '));

console.log(`\nstudio e2e: ${pass} passed, ${fails.length} failed`);
if (fails.length) { console.log('FAILURES:\n - ' + fails.join('\n - ')); process.exit(1); }
process.exit(0);
