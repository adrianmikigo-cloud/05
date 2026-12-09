/**
 * FLOW page — end-to-end smoke test (jsdom).
 *   node tests/flow.mjs [baseUrl]
 *
 * Checks static fallback, enhanced boot, unique per-item share controls, all layouts,
 * deep-link playback, direct file URLs and the offline fallback.
 *
 * Exit code 0 = all checks passed.
 */
import { JSDOM } from 'jsdom';

const BASE = (process.argv[2] || 'http://127.0.0.1:4321/flow/').replace(/\/?$/, '/');

let pass = 0; const fails = [];
const check = (name, cond, detail = '') => {
  if (cond) pass++;
  else fails.push(name + (detail ? ' — ' + detail : ''));
};

const html = await (await fetch(BASE)).text();
const flowJs = await (await fetch(BASE + 'flow.js')).text();
const catalogue = await (await fetch(BASE + 'flow.json')).json();

function prepare(dom, { offline = false } = {}) {
  const { window } = dom;
  window.matchMedia = window.matchMedia || (() => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  window.HTMLMediaElement.prototype.play = function () { return Promise.resolve(); };
  window.HTMLMediaElement.prototype.pause = function () {};
  window.HTMLMediaElement.prototype.load = function () {};
  if (offline) window.fetch = () => Promise.reject(new Error('offline'));
  return window;
}
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

/* 1 ── static markup: the catalogue exists before any script runs */
const noJs = new JSDOM(html, { url: BASE });
const staticCards = noJs.window.document.querySelectorAll('#stage .fcard');
const itemsById = new Map(catalogue.items.map(item => [item.id, item]));
const directHref = rel => /^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(rel) || /^(?:data:|#|\.\.?\/)/i.test(rel)
  ? rel : '../' + String(rel || '').replace(/^\/+/, '');
check('static grid renders every catalogue item', staticCards.length === catalogue.items.length,
  `${staticCards.length} of ${catalogue.items.length}`);
check('static cards link directly to their own media files', [...staticCards].every(a => {
  const item = itemsById.get(a.dataset.open);
  return item && a.getAttribute('href') === directHref(item.path);
}));
check('existing MP4 entries retain direct file links', catalogue.items.filter(i => /\.mp4$/i.test(i.path)).every(item => {
  const card = [...staticCards].find(a => a.dataset.open === item.id);
  return card?.getAttribute('href') === directHref(item.path);
}));
check('static cards carry data-open ids', [...staticCards].every(a => !!a.dataset.open));
check('catalogue has a unique stable ID for every media item',
  catalogue.items.every(i => !!i.id) && new Set(catalogue.items.map(i => i.id)).size === catalogue.items.length);
check('noscript notice present', !!noJs.window.document.querySelector('noscript .flow-notice'));
check('FLOW CLIPS category rendered statically',
  /FLOW CLIPS/.test(noJs.window.document.querySelector('#stage').innerHTML));
check('no unpublished silent cut in the catalogue',
  !catalogue.items.some(i => /_silent\.mp4$/.test(i.path)),
  catalogue.items.filter(i => /_silent\.mp4$/.test(i.path)).map(i => i.path).join(', '));

/* every referenced file must be reachable on the site */
const missing = [];
for (const item of catalogue.items) {
  for (const rel of [item.path, item.big || item.thumb || item.poster]) {
    const res = await fetch(new URL('../' + rel, BASE), { method: 'HEAD' });
    if (!res.ok) missing.push(`${rel} (${res.status})`);
  }
}
check('every catalog asset and poster is reachable', missing.length === 0, missing.slice(0, 4).join(', '));

/* 2 ── enhanced boot from the inlined catalogue, network deliberately dead */
const enhanced = new JSDOM(html, { url: BASE, runScripts: 'outside-only', pretendToBeVisual: true });
const win = prepare(enhanced, { offline: true });
win.eval(flowJs);
await sleep(250);
const doc = win.document;
const chips = [...doc.querySelectorAll('#chipRow .chip')].map(c => c.textContent.trim());
check('player boots without a network round-trip', doc.documentElement.dataset.flowBooted === '1');
check('enhanced grid renders every film', doc.querySelectorAll('#stage .fcard').length === catalogue.items.length);
check('category chips include FLOW CLIPS', chips.some(c => c.startsWith('FLOW CLIPS')));
check('FLOW CLIPS chip counts the flow/ clips',
  chips.some(c => c.startsWith('FLOW CLIPS') && c.endsWith(String(catalogue.items.filter(i => i.category === 'FLOW CLIPS').length))));
check('hero video points at a repo-root asset', /^\.\.\/.+\.mp4$/.test(doc.getElementById('heroVideo').getAttribute('src') || ''));
check('count pill matches the catalogue', doc.getElementById('catCount').textContent.startsWith(String(catalogue.items.length)));
check('no boot notice when the catalogue is inlined', !doc.getElementById('flowNotice'));
const defaultShares = [...doc.querySelectorAll('#stage [data-share]')];
check('every default-grid item has its own share control', defaultShares.length === catalogue.items.length);
check('share controls map one-to-one to unique catalogue IDs',
  new Set(defaultShares.map(b => b.dataset.share)).size === catalogue.items.length &&
  catalogue.items.every(i => defaultShares.some(b => b.dataset.share === i.id)));

const flowClip = catalogue.items.find(i => i.category === 'FLOW CLIPS');
let copiedLink = '';
Object.defineProperty(win.navigator, 'clipboard', {
  configurable: true,
  value: { writeText: async text => { copiedLink = text; } },
});
doc.querySelector(`[data-share="${flowClip.id}"]`).click();
await sleep(0);
const copiedId = copiedLink ? new URL(copiedLink).searchParams.get('media') : null;
check('share action copies a unique link to the selected item', copiedId === flowClip.id, copiedLink);
check('share action announces the copy', doc.getElementById('flowToast').classList.contains('show'));

doc.querySelector(`[data-open="${flowClip.id}"]`).click();
await sleep(0);
check('opening a card updates the address with its unique media ID',
  new URL(win.location.href).searchParams.get('media') === flowClip.id);
check('player opens the selected title', doc.getElementById('pmTitle').textContent === flowClip.title);
check('player keeps the direct file URL available',
  doc.getElementById('pmDirect').href === new URL('../' + flowClip.path, BASE).href);
doc.getElementById('pmClose').click();
check('closing the player removes only the media deep-link', !new URL(win.location.href).searchParams.has('media'));

/* Every alternate layout retains an item-level share control. */
for (const layout of ['grid', 'fullslider', 'strip', 'editorial', 'mosaic', 'vposters', 'hshowcase', 'gallery']) {
  if (layout !== 'grid') {
    doc.querySelector(`[data-layout="${layout}"]`).click();
    await sleep(220);
  }
  const buttons = [...doc.querySelectorAll('#stage [data-share]')];
  const expected = layout === 'fullslider' ? 1 : catalogue.items.length;
  check(`${layout} layout exposes item-level share controls`, buttons.length === expected,
    `${buttons.length} of ${expected}`);
  if (layout === 'fullslider') {
    check('fullscreen slider share control follows the current slide',
      buttons[0]?.dataset.share === doc.querySelector('.fs-btn')?.dataset.open);
  }
}

/* A copied deep link opens the exact item in a fresh page. */
const deepLink = new JSDOM(html, {
  url: `${BASE}?media=${encodeURIComponent(flowClip.id)}`,
  runScripts: 'outside-only',
  pretendToBeVisual: true,
});
const deepWin = prepare(deepLink);
deepWin.eval(flowJs);
await sleep(250);
check('shared deep link opens the requested item on arrival',
  deepWin.document.getElementById('player').classList.contains('open') &&
  deepWin.document.getElementById('pmTitle').textContent === flowClip.title);

/* The same item/link system also handles image and audio entries. */
const typedCatalogue = JSON.parse(JSON.stringify(catalogue));
typedCatalogue.items.push(
  { id: 'share-test-photo', title: 'Share Test Photo', category: 'FLOW CLIPS', path: 'flow/share-test-photo.jpg' },
  { id: 'share-test-audio', title: 'Share Test Audio', category: 'FLOW CLIPS', path: 'flow/share-test-audio.mp3' },
);
const typedHtml = html.replace(
  /(<script type="application\/json" id="flowData">)[\s\S]*?(<\/script>)/,
  (_, start, end) => start + JSON.stringify(typedCatalogue) + end,
);
const typedDom = new JSDOM(typedHtml, { url: BASE, runScripts: 'outside-only', pretendToBeVisual: true });
const typedWin = prepare(typedDom, { offline: true });
typedWin.eval(flowJs);
await sleep(250);
const typedDoc = typedWin.document;
const photoCard = typedDoc.querySelector('[data-open="share-test-photo"]');
const audioCard = typedDoc.querySelector('[data-open="share-test-audio"]');
check('photo catalogue entries get direct artwork links',
  photoCard?.querySelector('.fcard-media img')?.getAttribute('src') === '../flow/share-test-photo.jpg');
check('audio catalogue entries get an audio tile and unique link control',
  !!audioCard?.querySelector('.media-placeholder.audio') &&
  typedDoc.querySelector('[data-share="share-test-audio"]')?.dataset.share === 'share-test-audio');

/* 3 ── fallback: catalogue block removed *and* the network down */
const fallbackHtml = html.replace(/<script type="application\/json" id="flowData">[\s\S]*?<\/script>/, '');
const fallback = new JSDOM(fallbackHtml, { url: BASE, runScripts: 'outside-only', pretendToBeVisual: true });
const win2 = prepare(fallback, { offline: true });
win2.eval(flowJs);
await sleep(250);
const doc2 = win2.document;
check('static grid survives a failed boot', doc2.querySelectorAll('#stage .fcard').length === catalogue.items.length);
check('failed boot explains itself', !!doc2.getElementById('flowNotice'));

console.log(`\nflow e2e: ${pass} passed, ${fails.length} failed`);
if (fails.length) { console.log('FAILURES:\n - ' + fails.join('\n - ')); process.exit(1); }
process.exit(0);
