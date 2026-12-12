// Service worker for FIVE VOICES — the game works on a train with no signal.
//
// Three caches, three honest rules:
//   PRECACHE  the shell (html, css, every engine module, icons) — a cold start
//             offline has to boot the whole game, not half of it,
//   DATA      the published JSON (city archive, reconstructions) — network
//             first, cached copy as the fallback, so numbers never go stale,
//   MEDIA     clips, posters, narration — cache on first use and trim, because
//             a season of media does not fit in a phone's storage.
//
// Scope is `/cinematic/`: the rest of the portfolio is untouched. Bump CACHE
// when the shell changes; the old caches are deleted on activate.

const CACHE = 'fv-v20';
const SHELL = `${CACHE}-shell`;
const DATA = `${CACHE}-data`;
const MEDIA = `${CACHE}-media`;
const MEDIA_LIMIT = 40;

const PRECACHE = [
  './',
  './index.html',
  './fonts.css',
  './fonts/caveat-latin-400-normal.woff2',
  './fonts/caveat-latin-ext-400-normal.woff2',
  './fonts/cormorant-garamond-latin-400-italic.woff2',
  './fonts/cormorant-garamond-latin-400-normal.woff2',
  './fonts/cormorant-garamond-latin-500-italic.woff2',
  './fonts/cormorant-garamond-latin-500-normal.woff2',
  './fonts/cormorant-garamond-latin-600-normal.woff2',
  './fonts/cormorant-garamond-latin-ext-400-italic.woff2',
  './fonts/cormorant-garamond-latin-ext-400-normal.woff2',
  './fonts/cormorant-garamond-latin-ext-500-italic.woff2',
  './fonts/cormorant-garamond-latin-ext-500-normal.woff2',
  './fonts/cormorant-garamond-latin-ext-600-normal.woff2',
  './fonts/dm-mono-latin-400-normal.woff2',
  './fonts/dm-mono-latin-ext-400-normal.woff2',
  './fonts/manrope-latin-400-normal.woff2',
  './fonts/manrope-latin-500-normal.woff2',
  './fonts/manrope-latin-600-normal.woff2',
  './fonts/manrope-latin-700-normal.woff2',
  './fonts/manrope-latin-ext-400-normal.woff2',
  './fonts/manrope-latin-ext-500-normal.woff2',
  './fonts/manrope-latin-ext-600-normal.woff2',
  './fonts/manrope-latin-ext-700-normal.woff2',
  './cinematic.css',
  './print.css',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './fonts/dm-sans-latin-400-normal.woff2',
  './fonts/dm-sans-latin-500-normal.woff2',
  './fonts/dm-sans-latin-600-normal.woff2',
  './fonts/dm-sans-latin-700-normal.woff2',
  './fonts/dm-sans-latin-ext-400-normal.woff2',
  './fonts/dm-sans-latin-ext-500-normal.woff2',
  './fonts/dm-sans-latin-ext-600-normal.woff2',
  './fonts/dm-sans-latin-ext-700-normal.woff2',
  './fonts/indie-flower-latin-400-normal.woff2',
  './fonts/indie-flower-latin-ext-400-normal.woff2',
  './fonts/inter-latin-400-normal.woff2',
  './fonts/inter-latin-500-normal.woff2',
  './fonts/inter-latin-600-normal.woff2',
  './fonts/inter-latin-700-normal.woff2',
  './fonts/inter-latin-ext-400-normal.woff2',
  './fonts/inter-latin-ext-500-normal.woff2',
  './fonts/inter-latin-ext-600-normal.woff2',
  './fonts/inter-latin-ext-700-normal.woff2',
  './fonts/kalam-latin-400-normal.woff2',
  './fonts/kalam-latin-ext-400-normal.woff2',
  './fonts/shadows-into-light-latin-400-normal.woff2',
  './fonts/shadows-into-light-latin-ext-400-normal.woff2',
 './fonts/patrick-hand-latin-400-normal.woff2',
 './fonts/patrick-hand-latin-ext-400-normal.woff2',
 './fonts/caveat-brush-latin-400-normal.woff2',
 './fonts/caveat-brush-latin-ext-400-normal.woff2',
 './fonts/pacifico-latin-400-normal.woff2',
 './fonts/pacifico-latin-ext-400-normal.woff2',
 './fonts/yellowtail-latin-400-normal.woff2',
 './fonts/yellowtail-latin-ext-400-normal.woff2',
 './fonts/shadows-into-light-two-latin-400-normal.woff2',
 './fonts/shadows-into-light-two-latin-ext-400-normal.woff2',
 './fonts/courgette-latin-400-normal.woff2',
 './fonts/courgette-latin-ext-400-normal.woff2',
 './js/app.js',
  './js/data.js',
  './js/engines/audio-engine.js',
  './js/engines/bridge-engine.js',
  './js/engines/choice-engine.js',
  './js/engines/city-engine.js',
  './js/engines/codex-engine.js',
  './js/engines/controls-engine.js',
  './js/engines/credits-engine.js',
  './js/engines/dialogue-engine.js',
  './js/engines/director-engine.js',
  './js/engines/dossier-engine.js',
  './js/engines/edition-engine.js',
  './js/engines/ending-card-engine.js',
  './js/engines/endings-engine.js',
  './js/engines/evidence-engine.js',
  './js/engines/mission-engine.js',
  './js/engines/narration-engine.js',
  './js/engines/projection-engine.js',
  './js/engines/relationship-engine.js',
  './js/engines/reveal-engine.js',
  './js/engines/save-engine.js',
  './js/engines/scene-engine.js',
  './js/engines/score-engine.js',
  './js/engines/sfx-engine.js',
  './js/engines/situation-engine.js',
  './js/engines/slider-engine.js',
  './js/engines/state-engine.js',
  './js/engines/story-engine.js',
  './js/engines/trailer-engine.js',
  './js/engines/ui-sound-engine.js',
];

const MEDIA_PATTERN = /\.(mp4|webm|webp|jpe?g|png|mp3|wav|ogg|m4a)(\?.*)?$/i;
// The act montage is 8,7 MB and is streamed on demand: caching it would eat a fifth of
// the media budget for something a phone downloads once. It stays online-only.
const STREAM_PATTERN = /\/assets\/media\/films\//;
const DATA_PATTERN = /\.json(\?.*)?$/i;

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(SHELL)
      // One missing file must not block the whole install: the shell is added
      // file by file, and whatever failed is simply fetched again online.
      .then(cache => Promise.all(PRECACHE.map(path => cache.add(path).catch(() => null))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => !key.endsWith(CACHE)).map(key => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', event => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

async function trimMedia(cache) {
  const keys = await cache.keys();
  const overflow = keys.length - MEDIA_LIMIT;
  if (overflow <= 0) return;
  // Oldest first — `keys()` is ordered by insertion.
  await Promise.all(keys.slice(0, overflow).map(key => cache.delete(key)));
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request, { ignoreSearch: true });
  if (cached) return cached;
  const response = await fetch(request);
  if (response && (response.ok || response.type === 'opaque')) {
    await cache.put(request, response.clone());
    if (cacheName === MEDIA) await trimMedia(cache);
  }
  return response;
}

async function networkFirst(request, cacheName, fallback) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response && response.ok) await cache.put(request, response.clone());
    return response;
  } catch (error) {
    const cached = await cache.match(request, { ignoreSearch: true }) || (fallback ? await caches.match(fallback, { ignoreSearch: true }) : null);
    if (cached) return cached;
    throw error;
  }
}

// Shell files: answer from the cache immediately, refresh in the background.
async function staleWhileRevalidate(request) {
  const cache = await caches.open(SHELL);
  const cached = await cache.match(request, { ignoreSearch: true });
  const network = fetch(request)
    .then(response => {
      if (response && response.ok) cache.put(request, response.clone());
      return response;
    })
    .catch(() => null);
  return cached || network || fetch(request);
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // fonts and analytics stay out of the cache

  // A navigation always ends on the game: offline that means the cached shell.
  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request, SHELL, './index.html'));
    return;
  }
  if (DATA_PATTERN.test(url.pathname)) {
    event.respondWith(networkFirst(request, DATA));
    return;
  }
  if (STREAM_PATTERN.test(url.pathname)) {
    // Straight to the network — no cache read, no cache write, no truncation of a range.
    event.respondWith(fetch(request));
    return;
  }
  if (MEDIA_PATTERN.test(url.pathname)) {
    event.respondWith(cacheFirst(request, MEDIA));
    return;
  }
  event.respondWith(staleWhileRevalidate(request));
});
