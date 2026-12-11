// Offline shell: the manifest, the service worker and the promise they make.
//
// This test does not need a browser. It reads `sw.js` the way the browser would
// and checks the two things that actually break offline games: a precache list
// that points at files which do not exist, and a shell that forgets a module
// the app imports. The last block boots the real app in jsdom to prove the
// registration is guarded when a browser has no service worker at all.

import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';

const root = 'cinematic';
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const exists = file => fs.existsSync(path.join(root, file));

const failures = [];
const check = (name, condition, detail = '') => {
  if (condition) { console.log(`ok   ${name}`); return; }
  failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
  console.log(`FAIL ${name}${detail ? ` — ${detail}` : ''}`);
};

// ── manifest ────────────────────────────────────────────────────────────────
const manifest = JSON.parse(read('manifest.webmanifest'));
check('the manifest is valid JSON with a Polish identity', manifest.lang === 'pl-PL' && manifest.name.includes('FIVE VOICES'));
check('the manifest is installable (standalone + scope)', manifest.display === 'standalone' && manifest.scope === './');
check('the app starts at the game, not the portfolio', manifest.start_url.startsWith('./'), manifest.start_url);
check('the manifest paints the same ink as the stage', manifest.background_color === '#080b11' && manifest.theme_color === '#080b11');
check('the manifest ships 192 and 512 icons', manifest.icons.some(icon => icon.sizes === '192x192') && manifest.icons.some(icon => icon.sizes === '512x512'));

const pngSize = file => {
  const buffer = fs.readFileSync(path.join(root, file));
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
};
for (const icon of manifest.icons) {
  check(`icon ${icon.src} exists`, exists(icon.src), icon.src);
  if (!exists(icon.src)) continue;
  const [width, height] = icon.sizes.split('x').map(Number);
  const actual = pngSize(icon.src);
  check(`icon ${icon.src} really is ${icon.sizes}`, actual.width === width && actual.height === height, `${actual.width}x${actual.height}`);
}
check('a maskable icon is offered for android launchers', manifest.icons.some(icon => icon.purpose === 'maskable'));
const appleIcon = 'icons/apple-touch-icon.png';
check('iOS gets a 180 px touch icon', exists(appleIcon) && pngSize(appleIcon).width === 180, exists(appleIcon) ? String(pngSize(appleIcon).width) : 'missing');

// ── service worker: the precache list is real ───────────────────────────────
const sw = read('sw.js');
const precacheBlock = sw.match(/const PRECACHE = \[([\s\S]*?)\];/);
check('the service worker has a precache list', Boolean(precacheBlock));
const precache = [...(precacheBlock?.[1] || '').matchAll(/'([^']+)'/g)].map(match => match[1]);
check('the precache is not empty', precache.length >= 10, String(precache.length));
const missing = precache.filter(entry => {
  const clean = entry.replace(/^\.\//, '').split('?')[0];
  if (clean === '' || clean === 'index.html') return !exists('index.html');
  return !exists(clean);
});
check('every precached file exists on disk', missing.length === 0, missing.join(', '));

// Every module the app imports has to survive a cold start offline.
const app = read('js/app.js');
const imports = [...app.matchAll(/from '\.\/(js\/[^'?]+)/g)].map(match => match[1]);
const engines = fs.readdirSync(path.join(root, 'js', 'engines')).map(file => `js/engines/${file}`);
const notPrecached = [...imports, ...engines].filter(file => !precache.includes(`./${file}`));
check('the shell carries every module the app imports', notPrecached.length === 0, notPrecached.join(', '));
check('the shell carries every engine on disk', engines.every(file => precache.includes(`./${file}`)), engines.filter(file => !precache.includes(`./${file}`)).join(', '));

// ── service worker: the rules ───────────────────────────────────────────────
check('the cache is versioned', /const CACHE = 'fv-v\d+'/.test(sw), (sw.match(/const CACHE = '[^']+'/) || [''])[0]);
check('the old caches are dropped on activate', /caches\.keys\(\)[\s\S]*?caches\.delete/.test(sw));
check('the worker takes over open pages', /skipWaiting/.test(sw) && /clients\.claim/.test(sw));
check('data is fetched network-first', /DATA_PATTERN[\s\S]{0,80}networkFirst/.test(sw));
check('media is fetched cache-first', /MEDIA_PATTERN[\s\S]{0,80}cacheFirst/.test(sw));
check('a navigation falls back to the cached shell', /request\.mode === 'navigate'[\s\S]*?'\.\/index\.html'/.test(sw));
check('the media cache is bounded', /MEDIA_LIMIT = \d+/.test(sw) && /trimMedia/.test(sw));
check('cross-origin requests stay out of the cache', /url\.origin !== self\.location\.origin/.test(sw));
check('only GET requests are intercepted', /request\.method !== 'GET'/.test(sw));

// ── typography is part of the shell ────────────────────────────────────────
// The game used to pull four families from Google Fonts. Offline that meant a fallback
// face in every heading, so the faces are now local files and must be in the shell.
const fontsCss = read('fonts.css');
const page = read('index.html');
const faces = [...fontsCss.matchAll(/url\('\.\/fonts\/([^']+)'\)/g)].map(match => match[1]);
check('the stylesheet declares local font faces', faces.length >= 10, String(faces.length));
check('every declared face exists on disk', faces.every(face => exists(`fonts/${face}`)), faces.filter(face => !exists(`fonts/${face}`)).join(', '));
check('every declared face is precached', faces.every(face => precache.includes(`./fonts/${face}`)), faces.filter(face => !precache.includes(`./fonts/${face}`)).join(', '));
check('no face file is precached without a rule', fs.readdirSync(path.join(root, 'fonts')).every(face => faces.includes(face)), fs.readdirSync(path.join(root, 'fonts')).filter(face => !faces.includes(face)).join(', '));
check('the page no longer asks Google for fonts', !/fonts\.googleapis\.com|fonts\.gstatic\.com/.test(page));
check('the page loads the local stylesheet', /<link rel="stylesheet" href="fonts\.css\?v=2">/.test(page));
check('the two most used faces are preloaded', /rel="preload" href="fonts\/manrope-latin-400-normal\.woff2"/.test(page) && /rel="preload" href="fonts\/cormorant-garamond-latin-500-normal\.woff2"/.test(page));
check('every face carries a unicode range', (fontsCss.match(/unicode-range:/g) || []).length === faces.length);
check('the faces use font-display swap', (fontsCss.match(/font-display: swap/g) || []).length === faces.length);

// ── the page wires it up ────────────────────────────────────────────────────
const html = read('index.html');
check('the page links the manifest', /<link rel="manifest" href="manifest\.webmanifest">/.test(html));
check('the page declares the theme colour', /<meta name="theme-color" content="#080b11">/.test(html));
check('the page gives iOS its own icon', /<link rel="apple-touch-icon" href="icons\/apple-touch-icon\.png">/.test(html));
check('the app registers the worker in its own scope', /serviceWorker\.register\('\.\/sw\.js',\s*\{\s*scope:\s*'\.\/'/.test(app), (app.match(/serviceWorker\.register\([^)]*\)/) || [''])[0]);
check('registration is guarded', /'serviceWorker' in navigator/.test(app));
check('the settings drawer explains offline mode', /id="offlineNote"/.test(html) && /Offline/.test(html));

// ── a browser without service workers still plays the game ──────────────────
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
window.HTMLMediaElement.prototype.play = () => Promise.resolve();
window.HTMLMediaElement.prototype.pause = () => {};
globalThis.Audio = class {
  constructor(src = '') { this.src = src; this.paused = true; this.volume = 1; this.loop = false; this.preload = ''; this.currentTime = 0; }
  play() { this.paused = false; return Promise.resolve(); }
  pause() { this.paused = true; }
};
globalThis.fetch = async () => ({ ok: false, status: 404, json: async () => ({}) });

try {
  await import('../cinematic/js/app.js');
  click(document.getElementById('startButton'));
} catch (error) {
  failures.push(`the app threw without a service worker: ${error?.message}`);
  console.log(`FAIL the app threw without a service worker: ${error?.message}`);
}
function click(element) { element?.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true })); }

try {
  check('the app still boots without a service worker', document.getElementById('storyScreen').hidden === false);
  document.getElementById('openSettings')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true }));
  const note = document.getElementById('offlineNote');
  check('settings say the truth about this browser', /offline|HTTPS|sieci/i.test(note?.textContent || ''), note?.textContent || 'missing');
  check('the offline block is visible in the drawer', document.querySelector('#settingsDrawer .offline') !== null);
} catch (error) {
  failures.push(`the settings check threw: ${error?.message}`);
  console.log(`FAIL the settings check threw: ${error?.message}`);
}

// ── the worker's own logic, run for real in a sandbox ──────────────────────
// A service worker is plain JavaScript, so the rules above can be executed:
// stub `caches`, `fetch` and `self`, fire the lifecycle events, and check what
// the worker answers when the network is gone.
async function runWorker() {
  const vm = await import('node:vm');
  const caches = new Map();
  const network = [];
  let offline = false;
  const norm = value => {
    const url = new URL(value, 'https://example.test/cinematic/');
    return url.origin + url.pathname;
  };
  const response = (url, body = url) => ({ ok: true, url: norm(url), body, clone() { return { ...this }; } });
  const api = {
    async open(name) {
      if (!caches.has(name)) caches.set(name, new Map());
      const store = caches.get(name);
      return {
        async add(url) { store.set(norm(url), response(url)); },
        async put(request, res) { store.set(norm(request.url || request), res); },
        async match(request, options = {}) {
          const key = norm(request.url || request);
          return store.get(key) || null;
        },
        async keys() { return [...store.keys()].map(url => ({ url })); },
        async delete(key) { return store.delete(norm(key.url || key)); },
      };
    },
    async keys() { return [...caches.keys()]; },
    async match(request) {
      for (const store of caches.values()) {
        const hit = store.get(norm(request.url || request));
        if (hit) return hit;
      }
      return null;
    },
    async delete(name) { return caches.delete(name); },
  };
  const listeners = {};
  const sandbox = {
    URL,
    Promise,
    console,
    caches: api,
    fetch: async request => {
      if (offline) throw new Error('offline');
      network.push(norm(request.url || request));
      return response(request.url || request);
    },
    self: {
      location: { origin: 'https://example.test' },
      addEventListener: (type, handler) => { listeners[type] = handler; },
      skipWaiting: async () => {},
      clients: { claim: async () => {} },
    },
  };
  sandbox.self.self = sandbox.self;
  vm.runInNewContext(sw, sandbox, { filename: 'sw.js' });

  const event = () => {
    let promise;
    return { waitUntil: value => { promise = value; }, respondWith: value => { promise = value; }, get promise() { return promise; } };
  };
  const install = event();
  listeners.install(install);
  await install.promise;
  const navigate = event();
  listeners.fetch({ ...navigate, request: { url: 'https://example.test/cinematic/index.html', method: 'GET', mode: 'navigate' } });
  const shellOffline = await navigate.promise;
  offline = true;
  const offlineNavigation = event();
  listeners.fetch({ ...offlineNavigation, request: { url: 'https://example.test/cinematic/index.html', method: 'GET', mode: 'navigate' } });
  const fallback = await offlineNavigation.promise;
  offline = false;

  const jsonRequest = { url: 'https://example.test/city-reborn/data/catalog.json', method: 'GET', mode: 'cors' };
  const jsonEvent = event();
  listeners.fetch({ ...jsonEvent, request: jsonRequest });
  await jsonEvent.promise;
  offline = true;
  const jsonOffline = event();
  listeners.fetch({ ...jsonOffline, request: jsonRequest });
  const cachedJson = await jsonOffline.promise;
  offline = false;

  const clip = { url: 'https://example.test/assets/media/acts/clip.mp4', method: 'GET', mode: 'cors' };
  const firstClip = event();
  listeners.fetch({ ...firstClip, request: clip });
  await firstClip.promise;
  const fetchesAfterFirst = network.filter(url => url.endsWith('clip.mp4')).length;
  offline = true;
  const secondClip = event();
  listeners.fetch({ ...secondClip, request: clip });
  const cachedClip = await secondClip.promise;
  offline = false;
  const fetchesAfterSecond = network.filter(url => url.endsWith('clip.mp4')).length;

  const mediaCache = caches.get([...caches.keys()].find(name => name.endsWith('-media')));
  for (let index = 0; index < 45; index += 1) {
    const extra = event();
    listeners.fetch({ ...extra, request: { url: `https://example.test/assets/media/acts/extra-${index}.mp4`, method: 'GET', mode: 'cors' } });
    await extra.promise;
  }

  const post = event();
  listeners.fetch({ ...post, request: { url: 'https://example.test/cinematic/index.html', method: 'POST', mode: 'navigate' } });

  return {
    shellSize: caches.get([...caches.keys()].find(name => name.endsWith('-shell'))).size,
    shellOffline,
    fallback,
    cachedJson,
    cachedClip,
    fetchesAfterFirst,
    fetchesAfterSecond,
    mediaSize: mediaCache.size,
    mediaLimit: Number((sw.match(/MEDIA_LIMIT = (\d+)/) || [])[1]),
    ignoredPost: post.promise === undefined,
    networkCalls: network.length,
  };
}

try {
  const worker = await runWorker();
  check('the worker precaches the whole shell', worker.shellSize >= 30, String(worker.shellSize));
  check('a cold start online serves the shell', worker.shellOffline?.ok === true);
  check('offline, a navigation still lands on the game', worker.fallback?.url?.endsWith('/cinematic/index.html') === true, String(worker.fallback?.url));
  check('the city catalogue is kept for offline reading', worker.cachedJson?.url?.endsWith('catalog.json') === true, String(worker.cachedJson?.url));
  check('a clip is fetched once and then served from memory', worker.fetchesAfterFirst === 1 && worker.fetchesAfterSecond === 1, `${worker.fetchesAfterFirst} / ${worker.fetchesAfterSecond}`);
  check('an offline clip still plays', worker.cachedClip?.url?.endsWith('clip.mp4') === true);
  check('the media cache trims itself', worker.mediaSize <= worker.mediaLimit, `${worker.mediaSize} of ${worker.mediaLimit}`);
  check('non-GET requests are left alone', worker.ignoredPost === true);
} catch (error) {
  failures.push(`the worker could not run: ${error?.stack || error}`);
  console.log(`FAIL the worker could not run: ${error?.stack || error}`);
}

console.log('');
if (failures.length) {
  console.log(`${failures.length} failed`);
  for (const failure of failures) console.log(` - ${failure}`);
  process.exit(1);
}
console.log('all offline checks passed');
process.exit(0);
