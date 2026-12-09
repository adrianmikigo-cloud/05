/**
 * CITY REBORN — end-to-end smoke test (jsdom).
 *   node tests/city-reborn.mjs [baseUrl]
 *
 * Checks the archive a visitor gets on GitHub Pages: catalogue integrity,
 * every file reachable, the grid, the ORIGINAL/RESTORED comparison, variant
 * switching, downloads, filters, language switch and archive mode (no bridge).
 *
 * Exit code 0 = all checks passed.
 */
import { JSDOM, VirtualConsole } from 'jsdom';

const BASE = (process.argv[2] || 'http://127.0.0.1:4321/city-reborn/').replace(/\/?$/, '/');

let pass = 0; const fails = [];
const check = (name, cond, detail = '') => {
  if (cond) pass++;
  else fails.push(name + (detail ? ' — ' + detail : ''));
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const html = await (await fetch(BASE)).text();
const appJs = await (await fetch(BASE + 'app.js')).text();
const catalog = await (await fetch(BASE + 'data/catalog.json')).json();

/* ── catalogue integrity ─────────────────────────────────────── */
check('catalogue has plates', catalog.plates.length > 0);
check('every plate declares three variants',
  catalog.plates.every((p) => p.variants.length === 3 && p.variants.map((v) => v.key).join() === 'historical,modern,future'));
check('source metadata is measured', catalog.plates.every((p) => p.sourceMeta.width > 0 && p.sourceMeta.aspect > 0));
check('source hash is a sha256',
  catalog.plates.every((p) => /^[0-9a-f]{64}$/.test(p.sourceMeta.sha256)));

const missing = [];
for (const plate of catalog.plates) {
  for (const rel of [plate.source, ...plate.variants.filter((v) => v.file).map((v) => v.file)]) {
    const res = await fetch(new URL('../' + rel, BASE), { method: 'HEAD' });
    if (!res.ok) missing.push(`${rel} (${res.status})`);
  }
}
check('every source and restoration is reachable', missing.length === 0, missing.slice(0, 4).join(', '));

// Is a generation bridge answering on this origin?
let bridge = null;
try {
  const res = await fetch(new URL('/api/health', BASE));
  if (res.ok) bridge = await res.json();
} catch { /* archive mode */ }

const ready = catalog.plates.reduce((n, p) => n + p.ready, 0);
check('at least one restoration is ready', ready > 0, `${ready}`);
check('restorations keep the source aspect (±6%)',
  catalog.plates.every((p) => p.variants.every((v) => !v.meta || Math.abs(v.meta.aspect / p.sourceMeta.aspect - 1) < 0.06)));

/* ── the page ────────────────────────────────────────────────── */
const errors = [];
const vc = new VirtualConsole();
vc.on('jsdomError', (e) => errors.push(String(e.message)));

// CITY_REBORN_ANCHOR=<location id> runs the whole suite against a catalogue in
// which the first plate is anchored in WARSAW MAP — the only way to check the
// map link without editing published data.
const ANCHOR = process.env.CITY_REBORN_ANCHOR || '';
if (ANCHOR) catalog.plates[0].mapPlace = ANCHOR;

const dom = new JSDOM(html, { url: BASE, runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: vc });
const { window } = dom;
window.fetch = (input, init) => {
  const url = new URL(String(input), BASE);
  if (ANCHOR && url.pathname.endsWith('/data/catalog.json')) {
    return Promise.resolve({ ok: true, status: 200, json: async () => catalog });
  }
  return fetch(url, init);
};
window.scrollTo = () => {};
globalThis.window = window;
window.eval(appJs);

for (let i = 0; i < 40 && window.document.querySelectorAll('#grid .card').length === 0; i++) await sleep(100);
const doc = window.document;
for (let i = 0; i < 40 && doc.getElementById('status').dataset.state === 'checking'; i++) await sleep(100);

check('grid renders every plate', doc.querySelectorAll('#grid .card').length === catalog.plates.length,
  `${doc.querySelectorAll('#grid .card').length} of ${catalog.plates.length}`);
check('card shows the variant counter', /\d\/3/.test(doc.querySelector('.card .card-badge')?.textContent || ''));
check('card previews each ready variant',
  doc.querySelectorAll('#grid .card-variant').length === catalog.plates.reduce((n, p) => n + p.ready, 0));
const thumbsOk = [];
for (const plate of catalog.plates) {
  for (const rel of [plate.sourceThumb, ...plate.variants.map((v) => v.thumb)].filter(Boolean)) {
    const res = await fetch(new URL('../' + rel, BASE), { method: 'HEAD' });
    if (!res.ok) thumbsOk.push(`${rel} (${res.status})`);
  }
}
check('every recorded thumbnail is reachable', thumbsOk.length === 0, thumbsOk.slice(0, 3).join(', '));
const status = doc.getElementById('status');
if (bridge) {
  const expected = (bridge.providers || []).length ? 'online' : 'nokey';
  check('bridge mode is announced', status.dataset.state === expected, `${status.dataset.state} ≠ ${expected}`);
  check('bridge reports its providers', Array.isArray(bridge.providers));
  check('generation is gated on a configured model',
    (bridge.providers || []).length > 0 || /klucz|key/i.test(doc.getElementById('dropHint').textContent));
} else {
  check('archive mode is announced without a bridge',
    status.dataset.state === 'offline' && /archiwum|archive/i.test(status.textContent));
  check('upload is disabled without the bridge', doc.getElementById('ingest').disabled === true);
  check('upload hint explains the bridge', /city_reborn_server|mostk|bridge/i.test(doc.getElementById('dropHint').textContent));
}

/* detail */
doc.querySelector('#grid .card').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
await sleep(120);
const plate = catalog.plates[0];
const firstVariant = plate.variants[0];
check('detail opens', doc.getElementById('detail').classList.contains('open'));
check('detail title matches the plate', doc.getElementById('dTitle').textContent === (plate.title.pl || plate.title.en));
const imgFile = (el) => (el.getAttribute('src') || '').split('?')[0];
check('comparison shows the restoration over the original',
  imgFile(doc.getElementById('cmpBase')).endsWith(firstVariant.file.split('/').pop()) &&
  imgFile(doc.getElementById('cmpSource')).endsWith(plate.source.split('/').pop()));
check('image sources carry no stale cache',
  /\?v=\d+$/.test(doc.getElementById('cmpBase').getAttribute('src') || ''));
check('three variant tabs', doc.querySelectorAll('#variants .variant').length === 3);
check('first variant is selected', doc.querySelector('#variants .variant')?.getAttribute('aria-selected') === 'true');
check('download link points at the restoration',
  doc.getElementById('dDownload').getAttribute('href')?.includes(`/${firstVariant.file.split('/').pop()}`) === true &&
  doc.getElementById('dDownload').hasAttribute('download'));
check('metadata lists the model', /image-to-image|gemini|openai|comfyui/i.test(doc.getElementById('dMeta').textContent));
check('prompt is recorded', (doc.getElementById('dPrompt').textContent || '').length > 80);
check('dossier download is offered from the detail bar',
  /provenance\/.+\.json$/.test(doc.getElementById('dDossier').getAttribute('href') || ''));
check('dossier download is offered from the provenance panel',
  doc.getElementById('dDossier2').getAttribute('href') === doc.getElementById('dDossier').getAttribute('href'));
const dossierHref = doc.getElementById('dDossier').getAttribute('href');
const dossierRes = dossierHref ? await fetch(dossierHref, { method: 'HEAD' }) : null;
check('dossier file is reachable', Boolean(dossierRes && dossierRes.ok), String(dossierRes?.status));
const dossier = dossierRes?.ok ? await (await fetch(dossierHref)).json() : null;
check('dossier carries the source hash',
  dossier?.plate?.source?.hash === plate.sourceMeta.sha256, dossier?.plate?.source?.hash);
check('dossier carries the three variants',
  dossier?.variants?.length === 3 && dossier.variants.every((v) => v.status === 'ready' && v.outputSha256));
check('source photograph is shown in the meta panel',
  (doc.getElementById('dSource')?.querySelector('img')?.getAttribute('src') || '').split('?')[0]
    .endsWith((plate.sourceThumb || plate.source).split('/').pop()) === true);
check('an unconfirmed plate says so instead of faking an archive link',
  !plate.sourceUrl && doc.getElementById('dSourceLink').hidden === true);

/* compare keyboard + variant switch */
const cmp = doc.getElementById('cmp');
const before = Number(cmp.getAttribute('aria-valuenow'));
cmp.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
check('compare handle reacts to the keyboard', Number(cmp.getAttribute('aria-valuenow')) > before);

const modern = plate.variants[1];
doc.querySelectorAll('#variants .variant')[1].dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
await sleep(80);
check('variant switch swaps the restoration',
  doc.getElementById('cmpBase').getAttribute('src').includes(modern.file.split('/').pop()) &&
  doc.getElementById('dDownload').getAttribute('href').includes(modern.file.split('/').pop()));
check('keyboard 3 selects the third variant', (() => {
  doc.dispatchEvent(new window.KeyboardEvent('keydown', { key: '3', bubbles: true }));
  return doc.querySelectorAll('#variants .variant')[2].getAttribute('aria-selected') === 'true';
})());

/* comparison modes + export pack + city page */
const modes = doc.querySelectorAll('#cmpModes .mode');
check('two comparison modes are offered', modes.length === 2);
modes[1].dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
await sleep(60);
check('variant ↔ variant compares two restorations',
  doc.getElementById('cmpBase').getAttribute('src').includes('modern') &&
  doc.getElementById('cmpSource').getAttribute('src').includes('historical'));
check('both sides are labelled with their variants',
  /MODERN|WSPÓŁCZESNA|MODERN RESTORATION/i.test(doc.getElementById('cmpTagRight').textContent) &&
  /HISTORICAL|HISTORYCZNA/i.test(doc.getElementById('cmpTagLeft').textContent));
check('side selectors appear in variant mode',
  doc.getElementById('cmpLeft').hidden === false && doc.getElementById('cmpRight').hidden === false);
doc.getElementById('cmpLeft').value = 'future';
doc.getElementById('cmpLeft').dispatchEvent(new window.Event('change', { bubbles: true }));
await sleep(60);
check('changing a side swaps the compared restoration',
  doc.getElementById('cmpSource').getAttribute('src').includes('future'));
modes[0].dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
await sleep(60);
check('back to original ↔ variant', doc.getElementById('cmpSource').getAttribute('src').split('?')[0].endsWith(plate.source.split('/').pop()));

check('pack download is offered', Boolean(doc.getElementById('dPack')) &&
  /-pack\.zip$/.test(doc.getElementById('dPack').getAttribute('download') || ''));
check('city page link points at the built page',
  /miasto\/[a-z-]+\/$/.test(doc.getElementById('dCityPage').getAttribute('href') || ''));
const cityRes = await fetch(doc.getElementById('dCityPage').getAttribute('href'), { method: 'HEAD' });
check('city page is reachable', cityRes.ok, String(cityRes.status));
const cityHtml = await (await fetch(doc.getElementById('dCityPage').getAttribute('href')).catch(() => null))?.text() || '';
check('city page lists the plate', cityHtml.includes(plate.id));

/* timeline + sort + city pack */
const tl = doc.querySelectorAll('#timeline .tl-step');
check('timeline shows the original and every ready variant', tl.length === 1 + plate.ready,
  `${tl.length} steps`);
check('timeline marks the current variant', doc.querySelector('#timeline .tl-step[aria-current="true"]') !== null);
const second = doc.querySelectorAll('#timeline .tl-step')[2];
second.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
await sleep(60);
check('timeline step switches the variant',
  doc.querySelectorAll('#variants .variant')[1].getAttribute('aria-selected') === 'true');
doc.querySelector('#timeline .tl-step').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
await sleep(60);
check('the original step shows the untouched photograph',
  doc.getElementById('cmp').getAttribute('aria-valuenow') === '0');

const sort = doc.getElementById('sortBy');
check('sort control offers year and variants', sort.querySelectorAll('option').length >= 4);
sort.value = 'year-desc';
sort.dispatchEvent(new window.Event('change', { bubbles: true }));
check('sorting keeps every plate on screen', doc.querySelectorAll('#grid .card').length === catalog.plates.length);
sort.value = 'default';
sort.dispatchEvent(new window.Event('change', { bubbles: true }));

check('city pack is offered', Boolean(doc.getElementById('cityPackLink')) &&
  /Paczka|pack/i.test(doc.getElementById('cityPackLink').textContent));

const historyBox = doc.getElementById('historyBox');
check('variant history is present in the UI', historyBox !== null);

/* deep link from the game: #/plate/<id> opens that plate */
const dlPlate = catalog.plates[0];
window.history.pushState({}, '', `#/plate/${encodeURIComponent(dlPlate.id)}`);
window.dispatchEvent(new window.PopStateEvent('popstate'));
await sleep(80);
check('a #/plate/<id> deep link opens the plate',
  doc.getElementById('detail').classList.contains('open') &&
  doc.getElementById('dTitle').textContent === (dlPlate.title.pl || dlPlate.title.en),
  doc.getElementById('dTitle').textContent);
check('the story link stays hidden when a plate records no storyPlace',
  doc.getElementById('dStory').hidden === true && !dlPlate.storyPlace);
check(ANCHOR ? 'an anchored plate links to its exact city-map location'
             : 'the map link stays hidden when a plate records no mapPlace',
  ANCHOR
    ? doc.getElementById('dMap').hidden === false &&
      (doc.getElementById('dMap').getAttribute('href') || '').includes(`warsaw-map/?place=${ANCHOR}`)
    : doc.getElementById('dMap').hidden === true,
  doc.getElementById('dMap').getAttribute('href') || 'brak href');
window.history.pushState({}, '', `${window.location.pathname}#library`);
window.dispatchEvent(new window.PopStateEvent('popstate'));
await sleep(60);
check('leaving the plate link closes the detail', !doc.getElementById('detail').classList.contains('open'));

/* filters + language */
doc.getElementById('back').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
await sleep(60);
check('detail closes', !doc.getElementById('detail').classList.contains('open'));
const search = doc.getElementById('search');
search.value = 'zzz-nie-ma-takiej';
search.dispatchEvent(new window.Event('input', { bubbles: true }));
check('empty state for a miss', !doc.getElementById('empty').hidden && doc.querySelectorAll('#grid .card').length === 0);
search.value = '';
search.dispatchEvent(new window.Event('input', { bubbles: true }));
check('clearing the search restores the grid', doc.querySelectorAll('#grid .card').length === catalog.plates.length);

const plTitle = doc.querySelector('.hero h1').textContent;
doc.getElementById('lang').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
await sleep(60);
check('language switch changes the copy',
  doc.documentElement.lang === 'en' && doc.querySelector('.hero h1').textContent !== plTitle);

check('no javascript errors', errors.length === 0, errors.slice(0, 2).join(' | '));

console.log(`\ncity-reborn e2e${ANCHOR ? " [anchor " + ANCHOR + "]" : ""}: ${pass} passed, ${fails.length} failed`);
if (fails.length) { console.log('FAILURES:\n - ' + fails.join('\n - ')); process.exit(1); }
process.exit(0);
