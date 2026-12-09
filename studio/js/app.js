/**
 * WARSAW FIVE — Cinematic Media Library · app controller
 * State, persistence, routing, toolbar, sidebar, lightbox, player, keyboard.
 */
import {
  DB, initLibrary, filtered, subsFor, getItem, getCollection, store, catalogLabel,
  assetUrl, fmtBytes, fmtDims, fmtDuration, fmtCount, extLabel,
} from './data.js';
import { LAYOUTS, renderLayout, GRID_LIKE, emptyState, layoutKey } from './views.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const VIEW_META = {
  all: { kicker: 'CINEMATIC MEDIA LIBRARY', title: 'ALL MEDIA', desc: 'Każdy zarejestrowany zasób produkcji w jednym strumieniu — oryginały nietknięte, indeks pełny.' },
  heroes: { kicker: 'KATALOG · 01', title: 'HEROES', desc: 'Bohaterowie — portrety, sylwetki, pozy, emocje i moodboardy postaci.' },
  keyframes: { kicker: 'KATALOG · 02', title: 'KEYFRAMES', desc: 'Kadry kluczowe i ujęcia — seria #001–#112 oraz sekwencje aktów i odcinków.' },
  cinematic: { kicker: 'KATALOG · 03', title: 'CINEMATIC', desc: 'Materiały filmowe — sceny, style renderingu, concept art, key visuals i props.' },
  scenerie: { kicker: 'KATALOG · 04', title: 'SCENERIE', desc: 'Lokacje — krajobrazy, wnętrza, miasta i otoczenie akcji.' },
  video: { kicker: 'KATALOG · 05', title: 'VIDEO', desc: 'Wszystkie materiały wideo — testy animacji, klipy aktów i pliki źródłowe.' },
  trailer: { kicker: 'KATALOG · 06', title: 'TRAILER', desc: 'Zwiastuny i gotowe sekwencje prezentacyjne — cięcia finalne.' },
  logos: { kicker: 'KATALOG · 07', title: 'LOGOS', desc: 'Logotypy — warianty EN/PL, przezroczyste RGBA, plansze i animacje.' },
  flow: { kicker: 'KATALOG · 08', title: 'FLOW', desc: 'Klipy produkcyjne z folderu flow/ — przejścia kamery, cięcia trailera, tramwaj i most; MP4 + plakaty <stem>.jpg.' },
  collections: { kicker: 'ZBIORY', title: 'COLLECTIONS', desc: 'Kuratorskie kolekcje Smart-Collections — reguły na prawdziwych nazwach plików.' },
  favorites: { kicker: 'ZBIORY', title: 'FAVORITES', desc: 'Twoje zapisane materiały — lokalnie w tej przeglądarce.' },
  recent: { kicker: 'ZBIORY', title: 'RECENTLY VIEWED', desc: 'Ostatnio podglądane materiały (24 ostatnie).' },
  settings: { kicker: 'SYSTEM', title: 'SETTINGS', desc: 'Wygląd, preferencje, dane indeksu i skróty klawiszowe.' },
};

const CATALOG_ICONS = {
  all: '<path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  heroes: '<circle cx="12" cy="8.2" r="3.6" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M5 20c1.4-3.6 4-5.4 7-5.4s5.6 1.8 7 5.4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  keyframes: '<rect x="3" y="4.5" width="18" height="15" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M8 4.5v15M16 4.5v15M3 9.5h5M3 14.5h5M16 9.5h5M16 14.5h5" stroke="currentColor" stroke-width="1.4"/>',
  cinematic: '<rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M3 10h18M3 14h18M9 5v14M15 5v14" stroke="currentColor" stroke-width="1.2" opacity=".8"/>',
  scenerie: '<path d="M4 18l5.2-7 4.2 5 3.3-4.4L21 18H4Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="9" cy="7" r="1.6" fill="none" stroke="currentColor" stroke-width="1.5"/>',
  video: '<rect x="3" y="5.5" width="18" height="13" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M10.5 9.5v5l4-2.5z" fill="currentColor"/>',
  trailer: '<path d="M4 10v4a1.5 1.5 0 0 0 1.5 1.5H8l5.5 4.5v-16L8 8.5H5.5A1.5 1.5 0 0 0 4 10Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M17.5 9.5a4 4 0 0 1 0 5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  logos: '<path d="M12 2.5 21 8v8l-9 5.5L3 16V8l9-5.5Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="12" cy="12" r="3.4" fill="none" stroke="currentColor" stroke-width="1.5"/>',
  flow: '<path d="M3 7.5c2.6-2.6 5.4 2.6 8 0s5.4 2.6 8 0M3 12c2.6-2.6 5.4 2.6 8 0s5.4 2.6 8 0M3 16.5c2.6-2.6 5.4 2.6 8 0s5.4 2.6 8 0" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
};

const THEMES = [
  { id: 'obsidian', name: 'Obsidian Black', dots: ['#060606', '#17171a', '#e8a33d'] },
  { id: 'cinematic', name: 'Cinematic Dark', dots: ['#0b1116', '#182430', '#e0a458'] },
  { id: 'midnight', name: 'Midnight Blue', dots: ['#050a18', '#131c42', '#82aaff'] },
  { id: 'graphite', name: 'Graphite Silver', dots: ['#e8e9ec', '#3f4756', '#a87b4f'] },
  { id: 'warmfilm', name: 'Warm Film', dots: ['#171008', '#2c2013', '#ff9d45'] },
  { id: 'neon', name: 'Neon Studio', dots: ['#090113', '#ff2ea6', '#00e0ff'] },
  { id: 'burgundy', name: 'Burgundy Cinema', dots: ['#150608', '#2b1418', '#d94f4f'] },
  { id: 'minimal', name: 'Minimal Light', dots: ['#fafafa', '#111111', '#b08850'] },
];

const state = {
  view: 'all', collectionId: null,
  layout: 'gallery', theme: 'cinematic', cols: 3, gap: 16, thumb: 100, density: 'spacious',
  kind: 'all', sub: '', sort: 'curated', search: '', favOnly: false, limit: 96,
};
let lastFiltered = [];
let lbList = [];
let lbIndex = 0;
let zoomScale = 1, panX = 0, panY = 0;
let searchDebounce = null;
let lastFocusedEl = null;

/* ─────────────────────────── helpers ─────────────────────────── */
const isGridLike = () => GRID_LIKE.has(state.layout);

function toast(msg) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  $('#toastWrap').appendChild(el);
  window.setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translateY(8px)'; }, 3200);
  window.setTimeout(() => el.remove(), 3600);
}

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; }
  catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(ta); ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch { return false; }
  }
}

function persist(key, value) { store.setPref(key, value); }

function currentLabel() {
  if (state.view === 'collection') return (getCollection(state.collectionId)?.name || 'KOLEKCJA').toUpperCase();
  return VIEW_META[state.view]?.title || 'ALL MEDIA';
}

/* ─────────────────────── stage rendering ─────────────────────── */
function renderSidebarCounts() {
  const favs = store.favorites().size;
  $('#favoritesCount').textContent = favs;
  $('#recentCount').textContent = Math.min(24, store.recents().length);
  $('#collectionsCount').textContent = DB.collections.length;
  $('#favCount').textContent = favs;
  $('#collectionsCount') && ($('#collectionsCount').title = `${DB.collections.length} kolekcji kuratorskich`);
}

function buildCatalogNav() {
  const allCount = DB.stats?.total ?? DB.items.length;
  const all = `<button class="side-item" data-view="all">
      <svg viewBox="0 0 24 24">${CATALOG_ICONS.all}</svg><span>ALL MEDIA</span><span class="side-count">${allCount}</span>
    </button>`;
  const cats = DB.catalogs.map((c) => `<button class="side-item" data-view="${c.id}">
      <svg viewBox="0 0 24 24">${CATALOG_ICONS[c.id] || CATALOG_ICONS.all}</svg><span>${esc(c.label)}</span><span class="side-count">${c.count}</span>
    </button>`).join('');
  $('#catalogNav').innerHTML = all + cats;
}

function renderStageHead(items) {
  const meta = state.view === 'collection'
    ? { kicker: 'KOLEKCJA KURATORSKA', title: currentLabel(), desc: getCollection(state.collectionId)?.desc || '' }
    : (VIEW_META[state.view] || VIEW_META.all);
  $('#stageKicker').textContent = meta.kicker;
  $('#stageTitle').innerHTML = `<em>${esc(meta.title)}</em>`;
  $('#stageDesc').textContent = meta.desc;
  $('#stageCount').textContent = items.length;
  $('#stageCountLabel').textContent = items.length === 1 ? 'materiał' : 'materiałów';
  document.title = `WARSAW FIVE — ${meta.title} · Cinematic Media Library`;
}

function renderSubFilter() {
  const select = $('#subFilter');
  const subs = subsFor(state.view, state.collectionId);
  const current = state.sub;
  select.innerHTML = `<option value="">Wszystkie podkategorie (${subs.reduce((a, [, n]) => a + n, 0)})</option>`
    + subs.map(([sub, n]) => `<option value="${esc(sub)}" ${sub === current ? 'selected' : ''}>${esc(sub)} (${n})</option>`).join('');
  if (current && !subs.some(([s]) => s === current)) { state.sub = ''; select.value = ''; }
}

function renderActiveBar(items) {
  const bar = $('#activeBar');
  const chips = [];
  if (state.search) chips.push({ key: 'search', label: 'Szukaj', value: `“${state.search}”` });
  if (state.sub) chips.push({ key: 'sub', label: 'Podkategoria', value: state.sub });
  if (state.kind !== 'all') chips.push({ key: 'kind', label: 'Typ', value: state.kind === 'image' ? 'Obrazy' : 'Wideo' });
  if (state.favOnly) chips.push({ key: 'favOnly', label: 'Filtr', value: 'Tylko ulubione' });
  if (state.sort !== 'curated') {
    const names = { 'name-asc': 'A → Z', 'name-desc': 'Z → A', newest: 'Najnowsze', largest: 'Największe pliki', resolution: 'Rozdzielczość' };
    chips.push({ key: 'sort', label: 'Sort', value: names[state.sort] });
  }
  const anyFilter = chips.length > 0 || state.view === 'favorites' || state.view === 'recent' || state.view === 'collection';
  bar.hidden = !anyFilter;
  $('#resultCount').textContent = `${items.length} ${items.length === 1 ? 'wynik' : 'wyników'}`;
  $('#activeChips').innerHTML = chips.map((c) => `<span class="chip">${esc(c.label)}: <b>${esc(c.value)}</b><button data-clear="${c.key}" aria-label="Usuń filtr"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button></span>`).join('');
}

function applyViewChrome() {
  $$('#catalogNav .side-item, .sidebar [data-view]').forEach((b) => {
    b.classList.toggle('active', b.dataset.view === state.view);
  });
  // columns control disabled where it has no effect
  $('#colsGroup').classList.toggle('disabled', !['gallery', 'pgrid', 'masonry', 'wall', 'vwall'].includes(state.layout));
}

function renderCollectionsView() {
  return `<div class="l-collections">
    ${DB.collections.map((c) => {
      const cover = c.ids.map((id) => DB.byId.get(id)).find((x) => x && x.thumb);
      return `<a class="collection-card" href="#/collection/${esc(c.id)}" data-collection="${esc(c.id)}">
        ${cover ? `<img loading="lazy" src="${esc(assetUrl(cover.thumb))}" alt="${esc(c.name)}">` : ''}
        <div><small>Kolekcja · ${c.count} poz.</small><h3>${esc(c.name)}</h3><p>${esc(c.desc)}</p></div>
      </a>`;
    }).join('')}
  </div>`;
}

const CATALOG_ROOTS = [
  ['heroes', 'assets/img · characters (masters) · assets/media/characters · assets/media/wallpapers'],
  ['keyframes', 'assets/img · keyframes · assets/media/keyframes · assets/media/acts (klatki)'],
  ['cinematic', 'assets/img · scenes · styles · cover · poster · concept-art · props · vehicles …'],
  ['scenerie', 'assets/img · locations · backgrounds · assets/media/scenery'],
  ['video', 'wszystkie pliki .mp4/.webm/.mov w repozytorium'],
  ['trailer', 'przekrojowe cięcia finalne (testy 1080p24, animacje logo, filmy lektor/ambient)'],
  ['logos', 'assets/media/logos + animacje logo (sting/reveal/endcard/bug)'],
  ['flow', 'flow/ — wszystkie klipy .mp4 (10) + plakaty <stem>.jpg'],
];

function renderSettingsView() {
  const usedBytes = (() => { try { return JSON.stringify(localStorage).length; } catch { return 0; } })();
  return `<div class="l-settings">
    <div class="settings-grid">
      <section class="settings-panel" style="grid-column:1/-1">
        <h2>Motyw — warianty kolorystyczne</h2>
        <div class="theme-grid" id="themeGrid">
          ${THEMES.map((t) => `<button class="theme-swatch${t.id === state.theme ? ' active' : ''}" data-theme="${t.id}" aria-pressed="${t.id === state.theme}">
              <span class="dots">${t.dots.map((d) => `<i style="background:${d}"></i>`).join('')}</span>
              <small>${esc(t.name)}</small>
            </button>`).join('')}
        </div>
      </section>
      <section class="settings-panel">
        <h2>Indeks zasobów</h2>
        <p>Statyczny indeks <code style="color:var(--accent-2)">assets/studio/studio-index.json</code> wytwarza
        <code style="color:var(--accent-2)">tools/build_studio_index.py</code> (stdlib, bez zależności) — wynik oraz pochodne WebP
        (<code style="color:var(--accent-2)">assets/studio/thumbs/</code>) są commitowane w repozytorium, więc strona serwuje wyłącznie własne pliki. Oryginalne pliki nigdy nie są przenoszone ani modyfikowane.
        Miniatury serwowane przez stronę to pochodne WebP (<code style="color:var(--accent-2)">assets/studio/thumbs/</code>) — oryginalne PNG-mastery nie są publikowane, tylko wybrane JPEG/WebP.</p>
        <dl class="bp-meta" style="margin-top:12px">
          <div><dt>Wygenerowano</dt><dd>${esc(DB.generated || '—')}</dd></div>
          <div><dt>Materiałów</dt><dd>${DB.stats?.total ?? '—'} · ${DB.stats?.images ?? 0} obrazów · ${DB.stats?.videos ?? 0} wideo</dd></div>
          <div><dt>Zajętość</dt><dd>${esc(DB.stats?.totalBytesHuman || '—')}</dd></div>
          <div><dt>Storage przeglądarki</dt><dd>${fmtBytes(usedBytes)}</dd></div>
        </dl>
      </section>
      <section class="settings-panel">
        <h2>Mapa katalogów → foldery (źródło prawdy)</h2>
        <table class="mapping-table"><thead><tr><th>Katalog</th><th>Rzeczywiste foldery w repozytorium</th></tr></thead><tbody>
          ${CATALOG_ROOTS.map(([c, roots]) => `<tr><td><b>${esc(c.toUpperCase())}</b></td><td><code>${esc(roots)}</code></td></tr>`).join('')}
        </tbody></table>
        <p style="margin-top:10px">Powiązane materiały wyliczane są z tokenów nazw plików (waga TF-IDF) oraz z manifestów produkcyjnych — żadne powiązanie nie jest fikcyjne.</p>
      </section>
      <section class="settings-panel">
        <h2>Skróty klawiszowe</h2>
        ${[['Ctrl / ⌘ + K', 'Globalna wyszukiwarka'], ['← / →', 'Nawigacja w sliderze, taśmie, timeline i książce'], ['Esc', 'Zamknij podgląd / player / menu'], ['F', 'Pełny ekran (Fullscreen Slider)'], ['1 – 5', 'Liczba kolumn'], ['/', 'Fokus na wyszukiwarkę']].map(([k, d]) => `<div class="kbd-row"><span>${esc(d)}</span><kbd>${esc(k)}</kbd></div>`).join('')}
      </section>
      <section class="settings-panel">
        <h2>Dane lokalne</h2>
        <p>Ulubione i ostatnio oglądane zapisywane są wyłącznie w tej przeglądarce (localStorage). Nic nie jest wysyłane na zewnątrz.</p>
        <div class="settings-actions">
          <button class="ghost-btn" id="resetPrefs">Resetuj preferencje widoku</button>
          <button class="danger-btn" id="clearLocalData">Wyczyść ulubione i ostatnie</button>
        </div>
      </section>
    </div>
  </div>`;
}

function refresh({ keepLimit = false } = {}) {
  if (!keepLimit) state.limit = 96;
  lastFiltered = filtered(state);
  renderStageHead(lastFiltered);
  renderSubFilter();
  renderActiveBar(lastFiltered);
  renderSidebarCounts();
  applyViewChrome();
  $('#clearFilters').style.visibility = 'visible';

  const stage = $('#stage');
  if (state.view === 'collections') { stage.innerHTML = renderCollectionsView(); }
  else if (state.view === 'settings') { stage.innerHTML = renderSettingsView(); wireSettings(stage); }
  else { renderLayout(stage, state.layout, lastFiltered, viewCtx()); }
  updateSentinel();
}

function viewCtx() {
  return {
    limit: state.limit,
    stateLabel: currentLabel(),
    api: {
      openLightbox, toggleFav: toggleFavorite, toast,
      gotoCatalog: (id) => setView(id),
      openPlayer,
    },
  };
}

function updateSentinel() {
  $('#sentinel').style.display = (isGridLike() && state.view !== 'collections' && state.view !== 'settings' && lastFiltered.length > state.limit) ? 'block' : 'none';
}

function wireSettings(stage) {
  $('#themeGrid', stage)?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-theme]');
    if (!btn) return;
    state.theme = btn.dataset.theme;
    persist('theme', state.theme);
    applyTheme();
    $$('#themeGrid .theme-swatch', stage).forEach((b) => { b.classList.toggle('active', b.dataset.theme === state.theme); b.setAttribute('aria-pressed', String(b.dataset.theme === state.theme)); });
  });
  $('#resetPrefs', stage)?.addEventListener('click', () => {
    store.clearPrefs();
    applyDefaults();
    applyChrome();
    refresh();
    toast('Preferencje widoku przywrócone.');
  });
  $('#clearLocalData', stage)?.addEventListener('click', () => {
    if (window.confirm('Usunąć wszystkie ulubione i listę ostatnio oglądanych w tej przeglądarce?')) {
      store.clearFavorites();
      store.clearRecents();
      refresh();
      toast('Dane lokalne zostały wyczyszczone.');
    }
  });
}

/* ─────────────────────── chrome / prefs ─────────────────────── */
function applyTheme() { document.body.dataset.theme = state.theme; }
function applyDensity() { document.body.dataset.density = state.density; }
function applySizing() {
  document.documentElement.style.setProperty('--cols', state.cols);
  document.documentElement.style.setProperty('--gap', `${state.gap}px`);
  document.documentElement.style.setProperty('--ts', state.thumb / 100);
  $('#gapValue').textContent = `${state.gap}px`;
  $('#thumbValue').textContent = `${state.thumb}%`;
  $$('#colsButtons button').forEach((b) => { const on = +b.dataset.cols === state.cols; b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on)); });
  $$('#densityGroup button').forEach((b) => { const on = b.dataset.density === state.density; b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on)); });
  const layout = LAYOUTS.find((l) => l.id === state.layout);
  if (layout) $('#layoutName').textContent = layout.name;
  $('#gapRange').value = state.gap;
  $('#thumbRange').value = state.thumb;
  $$('#layoutMenu .layout-option').forEach((b) => b.classList.toggle('active', b.dataset.layout === state.layout));
}
function applyChrome() { applyTheme(); applyDensity(); applySizing(); }
function applyDefaults() {
  Object.assign(state, { layout: 'gallery', theme: 'cinematic', cols: 3, gap: 16, thumb: 100, density: 'spacious' });
}

/* ─────────────────────── favorites ─────────────────────── */
function toggleFavorite(id, sourceBtn) {
  const now = store.toggleFavorite(id);
  $$(`[data-fav="${CSS.escape(id)}"]`).forEach((b) => {
    b.setAttribute('aria-pressed', String(now));
    const path = b.querySelector('path[fill]');
    if (path && b.classList.contains('icon-btn') === false) path.setAttribute('fill', now ? 'currentColor' : 'none');
  });
  renderSidebarCounts();
  if (state.view === 'favorites' || state.favOnly) refresh({ keepLimit: true });
  return now;
}

/* ─────────────────────── lightbox ─────────────────────── */
function lightboxItems() { return lbList.length ? lbList.map(getItem).filter(Boolean) : lastFiltered; }

function openLightbox(id, listIds = null) {
  lbList = listIds || lastFiltered.map((i) => i.id);
  if (!lbList.includes(id)) lbList = [id, ...lbList];
  lbIndex = lbList.indexOf(id);
  zoomScale = 1; panX = 0; panY = 0;
  paintLightbox();
  lastFocusedEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  $('#lightbox').classList.add('open');
  $('#lightbox').setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  window.setTimeout(() => $('#lbClose').focus(), 40);
  store.pushRecent(id);
  renderSidebarCounts();
  $('#lbClose').focus({ preventScroll: true });
}

function closeLightbox() {
  const lb = $('#lightbox');
  lb.classList.remove('open');
  lb.setAttribute('aria-hidden', 'true');
  const media = $('#lbMedia');
  const v = media.querySelector('video');
  if (v) { v.pause(); v.removeAttribute('src'); v.load(); }
  media.innerHTML = '';
  document.body.style.overflow = '';
  lastFocusedEl?.focus?.();
  lastFocusedEl = null;
}

function lbNav(delta) {
  const items = lightboxItems();
  if (!items.length) return;
  lbIndex = (lbIndex + delta + items.length) % items.length;
  zoomScale = 1; panX = 0; panY = 0;
  paintLightbox();
  store.pushRecent(lbList[lbIndex]);
  renderSidebarCounts();
}

function applyZoom() {
  const img = $('#lbMedia img');
  if (img) img.style.transform = `translate(${panX}px, ${panY}px) scale(${zoomScale})`;
  $('#lbMedia').classList.toggle('zoomed', zoomScale > 1.01);
}

function paintLightbox() {
  const items = lightboxItems();
  const it = items[lbIndex];
  if (!it) return;
  const media = $('#lbMedia');
  media.innerHTML = it.kind === 'video'
    ? `<video controls autoplay playsinline preload="metadata" ${it.thumb ? `poster="${esc(assetUrl(it.thumb) || '')}"` : ''} src="${esc(assetUrl(it.path))}"></video>`
    : `<img src="${esc(assetUrl(it.big || it.thumb))}" alt="${esc(it.title)}" onerror="this.onerror=null;this.src='${esc(assetUrl(it.thumb) || '')}'">`;
  $('#lbCounter').textContent = `${String(lbIndex + 1).padStart(2, '0')} / ${String(items.length).padStart(2, '0')}`;
  $('#lbCatalog').textContent = catalogLabel(it.catalog);
  $('#lbSub').textContent = it.sub;
  $('#lbTitle').textContent = it.title;
  $('#lbTitlePl').textContent = it.titlePl && it.titlePl !== it.title ? it.titlePl : '';
  const noteEl = $('#lbNote');
  noteEl.textContent = it.notePl || it.note || '';
  noteEl.style.display = noteEl.textContent ? '-webkit-box' : 'none';
  const meta = [
    ['Plik', it.name],
    ['Format', extLabel(it)],
    ['Rozmiar', fmtBytes(it.bytes)],
  ];
  if (it.w && it.h) meta.push(['Wymiary', `${fmtDims(it)} px`]);
  if (it.fps) meta.push(['FPS', String(it.fps)]);
  if (it.duration != null) meta.push(['Czas', fmtDuration(it.duration)]);
  meta.push(['Dodano', String(it.mtime).slice(0, 10)]);
  if (it.catalogs.length > 1) meta.push(['Widoczne w', it.catalogs.map((c) => c.toUpperCase()).join(' · ')]);
  $('#lbMeta').innerHTML = meta.map(([k, v]) => `<span class="meta-chip">${esc(k)} <b>${esc(v)}</b></span>`).join('');
  $('#lbPath').textContent = it.path;
  $('#lbPath').title = it.path;
  const open = $('#lbOpenOriginal');
  open.href = assetUrl(it.origPublished ? it.path : (it.big || it.thumb || it.path));
  open.title = it.origPublished ? 'Otwórz oryginalny plik' : 'Oryginalny PNG nie jest publikowany — otwieram pochodną WebP @2x';
  $('#lbDownload').href = assetUrl(it.kind === 'image' ? (it.big || it.thumb) : it.path);
  $('#lbDownload').setAttribute('download', it.name);
  const favBtn = $('#lbFav');
  favBtn.dataset.fav = it.id;
  favBtn.setAttribute('aria-pressed', String(store.isFavorite(it.id)));
  const rel = (it.related || []).map(getItem).filter(Boolean).slice(0, 14);
  $('#lbRelatedWrap').style.display = rel.length ? 'flex' : 'none';
  $('#lbRelated').innerHTML = rel.map((r) => r.thumb
    ? `<img loading="lazy" data-rel="${esc(r.id)}" src="${esc(assetUrl(r.thumb))}" alt="${esc(r.title)}" title="${esc(r.title)}">`
    : `<span class="meta-chip" title="${esc(r.path)}">${esc(r.name.slice(0, 18))}</span>`).join('');
  applyZoom();
}

/* ─────────────────────── video player ─────────────────────── */
let pmId = null;
function openPlayer(id) {
  const it = getItem(id);
  if (!it) return;
  pmId = id;
  const v = $('#pmVideo');
  v.poster = it.thumb ? assetUrl(it.thumb) : '';
  v.src = assetUrl(it.path);
  $('#pmTitle').textContent = it.title;
  $('#pmMeta').textContent = [extLabel(it), it.w && it.h ? `${it.w}×${it.h}` : null, it.fps ? `${it.fps} fps` : null, it.duration != null ? fmtDuration(it.duration) : null, fmtBytes(it.bytes), it.path].filter(Boolean).join(' · ');
  $('#pmFav').dataset.fav = id;
  $('#pmFav').setAttribute('aria-pressed', String(store.isFavorite(id)));
  $('#playerModal').classList.add('open');
  $('#playerModal').setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  v.play().catch(() => {});
  store.pushRecent(id);
  renderSidebarCounts();
}
function closePlayer() {
  const v = $('#pmVideo');
  v.pause(); v.removeAttribute('src'); v.load(); v.removeAttribute('poster');
  $('#playerModal').classList.remove('open');
  $('#playerModal').setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  pmId = null;
}

/* ─────────────────────── view switching / routing ─────────────────────── */
function setView(view, { collectionId = null, updateHash = true } = {}) {
  state.view = view;
  state.collectionId = collectionId;
  state.sub = '';
  state.kind = 'all';
  state.favOnly = false;
  state.search = '';
  $('#searchInput').value = '';
  $('#kindFilter').value = 'all';
  $('#favOnlyToggle').setAttribute('aria-pressed', 'false');
  if (state.view === 'all' || state.view === 'favorites' || state.view === 'recent' || state.view === 'collections' || state.view === 'settings' || DB.catalogs.some((c) => c.id === view)) {
    persist('catalog', view);
  }
  if (updateHash) {
    const hash = view === 'collection' ? `#/collection/${collectionId}` : `#/${view}`;
    if (window.location.hash !== hash) history.replaceState(null, '', hash);
  }
  refresh();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function applyHash() {
  const raw = (window.location.hash || '#/all').replace(/^#\/?/, '');
  const [head, param] = raw.split('/');
  if (head === 'collection' && param && getCollection(param)) { setView('collection', { collectionId: param, updateHash: false }); return; }
  const known = ['all', ...DB.catalogs.map((c) => c.id), 'collections', 'favorites', 'recent', 'settings'];
  setView(known.includes(head) ? head : 'all', { updateHash: false });
}

/* ─────────────────────── wire events ─────────────────────── */
function wireLayoutMenu() {
  const menu = $('#layoutMenu');
  menu.innerHTML = LAYOUTS.map((l) => `<button class="layout-option" data-layout="${l.id}" role="menuitem">
      <span class="layout-option-icon"><svg viewBox="0 0 24 24">${l.icon}</svg></span>
      <span><b>${esc(l.name)}</b><small>${esc(l.desc)}</small></span>
    </button>`).join('');
  $('#layoutBtn').addEventListener('click', () => {
    const open = menu.classList.toggle('open');
    $('#layoutBtn').setAttribute('aria-expanded', String(open));
  });
  menu.addEventListener('click', (e) => {
    const opt = e.target.closest('[data-layout]');
    if (!opt) return;
    state.layout = opt.dataset.layout;
    persist('layout', state.layout);
    menu.classList.remove('open');
    $('#layoutBtn').setAttribute('aria-expanded', 'false');
    applyChrome();
    refresh();
    toast(`Układ: ${LAYOUTS.find((l) => l.id === state.layout).name}`);
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.tb-views')) { menu.classList.remove('open'); $('#layoutBtn').setAttribute('aria-expanded', 'false'); }
  });
}

function wireStageDelegation() {
  const stage = $('#stage');
  const SEL = '[data-open], [data-play], .wall-item[data-open]';
  stage.addEventListener('click', (e) => {
    const fav = e.target.closest('[data-fav]');
    if (fav) { e.preventDefault(); e.stopPropagation(); toggleFavorite(fav.dataset.fav, fav); return; }
    const play = e.target.closest('[data-play]');
    if (play) { e.preventDefault(); openPlayer(play.dataset.play); return; }
    const open = e.target.closest('[data-open]');
    if (open) { e.preventDefault(); openLightbox(open.dataset.open, lastFiltered.map((i) => i.id)); return; }
    const cat = e.target.closest('[data-catalog]');
    if (cat) { setView(cat.dataset.catalog); return; }
    const coll = e.target.closest('[data-collection]');
    if (coll) { e.preventDefault(); setView('collection', { collectionId: coll.dataset.collection }); return; }
    const lo = e.target.closest('[data-open-layout]');
    if (lo) { state.layout = lo.dataset.openLayout; persist('layout', state.layout); applyChrome(); refresh(); return; }
    const vl = e.target.closest('[data-view-link]');
    if (vl) { setView(vl.dataset.viewLink); return; }
    const ga = e.target.closest('[data-goto-all]');
    if (ga) { setView('all'); return; }
  });
  stage.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      const open = e.target.closest('[data-open]');
      if (open) { e.preventDefault(); openLightbox(open.dataset.open, lastFiltered.map((i) => i.id)); }
    }
  });
  // collection card keyboard access is native (anchor)
}

function wireToolbar() {
  $$('#colsButtons button').forEach((b) => b.addEventListener('click', () => { state.cols = +b.dataset.cols; persist('cols', state.cols); applySizing(); refresh({ keepLimit: true }); }));
  $('#gapRange').addEventListener('input', (e) => { state.gap = +e.target.value; persist('gap', state.gap); applySizing(); });
  $('#thumbRange').addEventListener('input', (e) => { state.thumb = +e.target.value; persist('thumb', state.thumb); applySizing(); });
  $$('#densityGroup button').forEach((b) => b.addEventListener('click', () => { state.density = b.dataset.density; persist('density', state.density); applyDensity(); applySizing(); }));
  $('#kindFilter').addEventListener('change', (e) => { state.kind = e.target.value; refresh(); });
  $('#subFilter').addEventListener('change', (e) => { state.sub = e.target.value; refresh({ keepLimit: true }); });
  $('#sortSelect').addEventListener('change', (e) => { state.sort = e.target.value; refresh({ keepLimit: true }); });
  $('#favOnlyToggle').addEventListener('click', () => {
    state.favOnly = !state.favOnly;
    $('#favOnlyToggle').setAttribute('aria-pressed', String(state.favOnly));
    refresh({ keepLimit: true });
  });
  $('#searchInput').addEventListener('input', (e) => {
    window.clearTimeout(searchDebounce);
    searchDebounce = window.setTimeout(() => { state.search = e.target.value.trim(); refresh({ keepLimit: true }); }, 120);
  });
  $('#searchInput').addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.target.value = ''; state.search = ''; e.target.blur(); refresh(); } });
  $('#clearFilters').addEventListener('click', () => {
    Object.assign(state, { kind: 'all', sub: '', sort: 'curated', search: '', favOnly: false });
    $('#kindFilter').value = 'all'; $('#sortSelect').value = 'curated'; $('#favOnlyToggle').setAttribute('aria-pressed', 'false'); $('#searchInput').value = '';
    refresh();
  });
  $('#activeChips').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-clear]');
    if (!btn) return;
    const key = btn.dataset.clear;
    if (key === 'search') { state.search = ''; $('#searchInput').value = ''; }
    if (key === 'sub') state.sub = '';
    if (key === 'kind') { state.kind = 'all'; $('#kindFilter').value = 'all'; }
    if (key === 'favOnly') { state.favOnly = false; $('#favOnlyToggle').setAttribute('aria-pressed', 'false'); }
    if (key === 'sort') { state.sort = 'curated'; $('#sortSelect').value = 'curated'; }
    refresh();
  });
}

function wireSidebar() {
  $('#sidebar').addEventListener('click', (e) => {
    const item = e.target.closest('[data-view]');
    if (!item) return;
    setView(item.dataset.view);
    document.body.classList.remove('sidebar-open');
    $('#sidebarToggle').setAttribute('aria-expanded', 'false');
  });
  $('#sidebarToggle').addEventListener('click', () => {
    const open = document.body.classList.toggle('sidebar-open');
    $('#sidebarToggle').setAttribute('aria-expanded', String(open));
  });
  $('#sidebarBackdrop').addEventListener('click', () => document.body.classList.remove('sidebar-open'));
  $('#favCounterBtn').addEventListener('click', () => setView('favorites'));
  $('#randomPick').addEventListener('click', () => {
    const pool = lastFiltered.length ? lastFiltered : DB.items;
    if (!pool.length) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    openLightbox(pick.id, pool.map((i) => i.id));
  });
}

function wireLightbox() {
  $('#lightbox').addEventListener('click', (e) => { if (e.target.hasAttribute('data-lb-close')) closeLightbox(); });
  $('#lbClose').addEventListener('click', closeLightbox);
  $('#lbPrev').addEventListener('click', () => lbNav(-1));
  $('#lbNext').addEventListener('click', () => lbNav(1));
  $('#lbFav').addEventListener('click', (e) => toggleFavorite(e.currentTarget.dataset.fav));
  const doCopy = async (btn) => {
    const it = lightboxItems()[lbIndex];
    if (!it) return;
    const ok = await copyText(it.path);
    toast(ok ? `Ścieżka skopiowana:\n${it.path}` : 'Nie udało się skopiować ścieżki.');
  };
  $('#lbCopy').addEventListener('click', doCopy);
  $('#lbCopyPath2').addEventListener('click', doCopy);
  $('#lbZoomIn').addEventListener('click', () => { zoomScale = Math.min(3, zoomScale + 0.35); applyZoom(); });
  $('#lbZoomOut').addEventListener('click', () => { zoomScale = Math.max(1, zoomScale - 0.35); if (zoomScale === 1) { panX = 0; panY = 0; } applyZoom(); });
  const media = $('#lbMedia');
  media.addEventListener('wheel', (e) => {
    if (!media.querySelector('img')) return;
    e.preventDefault();
    zoomScale = Math.min(3, Math.max(1, zoomScale + (e.deltaY < 0 ? 0.22 : -0.22)));
    if (zoomScale === 1) { panX = 0; panY = 0; }
    applyZoom();
  }, { passive: false });
  let drag = null;
  media.addEventListener('pointerdown', (e) => {
    if (zoomScale <= 1.01 || !e.target.closest('img')) return;
    drag = { x: e.clientX - panX, y: e.clientY - panY };
    media.setPointerCapture(e.pointerId);
  });
  media.addEventListener('pointermove', (e) => {
    if (!drag) return;
    panX = e.clientX - drag.x; panY = e.clientY - drag.y;
    applyZoom();
  });
  const endDrag = () => { drag = null; };
  media.addEventListener('pointerup', endDrag);
  media.addEventListener('pointercancel', endDrag);
  $('#lbRelated').addEventListener('click', (e) => {
    const img = e.target.closest('[data-rel]');
    if (img) openLightbox(img.dataset.rel, lbList.length ? [...new Set([...lbList, img.dataset.rel])] : null);
  });
}

function wirePlayer() {
  $('#pmClose').addEventListener('click', closePlayer);
  $('#playerModal').addEventListener('click', (e) => { if (e.target.hasAttribute('data-pm-close')) closePlayer(); });
  $('#pmFav').addEventListener('click', (e) => toggleFavorite(e.currentTarget.dataset.fav));
  $('#pmCopy').addEventListener('click', async () => {
    const it = pmId && getItem(pmId);
    if (!it) return;
    const ok = await copyText(it.path);
    toast(ok ? 'Ścieżka skopiowana.' : 'Nie udało się skopiować ścieżki.');
  });
}

function wireKeyboard() {
  const trapTab = (e) => {
    if (e.key !== 'Tab') return false;
    const modal = $('#lightbox').classList.contains('open') ? $('#lightbox')
      : $('#playerModal').classList.contains('open') ? $('#playerModal') : null;
    if (!modal) return false;
    const focusables = $$('button:not([disabled]), a[href], video, [tabindex]:not([tabindex="-1"])', modal)
      .filter((el) => el.getClientRects().length > 0 || el.tagName === 'VIDEO' || el.tagName === 'BUTTON' || el.tagName === 'A');
    if (!focusables.length) return false;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;
    if (e.shiftKey) {
      if (active === first || !modal.contains(active)) { e.preventDefault(); last.focus(); }
    } else if (active === last || !modal.contains(active)) {
      e.preventDefault();
      first.focus();
    }
    return true;
  };
  document.addEventListener('keydown', (e) => {
    const typing = /^(input|textarea|select)$/i.test(e.target.tagName);
    if (trapTab(e)) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('#searchInput').focus(); return; }
    if (e.key === '/' && !typing) { e.preventDefault(); $('#searchInput').focus(); return; }
    if (e.key === 'Escape') {
      if ($('#lightbox').classList.contains('open')) { closeLightbox(); return; }
      if ($('#playerModal').classList.contains('open')) { closePlayer(); return; }
      if ($('#layoutMenu').classList.contains('open')) { $('#layoutMenu').classList.remove('open'); return; }
      if (document.body.classList.contains('sidebar-open')) { document.body.classList.remove('sidebar-open'); return; }
      return;
    }
    if (typing) return;
    const lb = $('#lightbox').classList.contains('open');
    if (lb) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); lbNav(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); lbNav(1); }
      return;
    }
    if ($('#playerModal').classList.contains('open')) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      if (layoutKey($('#stage'), state.layout, e.key)) e.preventDefault();
      return;
    }
    if (e.key.toLowerCase() === 'f' && state.layout === 'fslider') { $('#fslFullscreen')?.click(); return; }
    if (/^[1-5]$/.test(e.key)) {
      state.cols = +e.key; persist('cols', state.cols); applySizing(); refresh({ keepLimit: true });
    }
  });
}

/* ─────────────────────── sentinel / init ─────────────────────── */
function wireSentinel() {
  const sentinel = $('#sentinel');
  const io = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting && isGridLike() && lastFiltered.length > state.limit) {
      state.limit += 96;
      const stage = $('#stage');
      renderLayout(stage, state.layout, lastFiltered, viewCtx());
      updateSentinel();
    }
  }, { rootMargin: '800px' });
  io.observe(sentinel);
}

function loadStoredState() {
  const get = (k, d) => store.getPref(k, d);
  state.theme = get('theme', 'cinematic');
  state.layout = get('layout', 'gallery');
  state.cols = +get('cols', 3) || 3;
  state.gap = +get('gap', 16) || 16;
  state.thumb = +get('thumb', 100) || 100;
  state.density = get('density', 'spacious');
  // clamp ranges
  state.cols = Math.min(5, Math.max(1, state.cols));
  state.gap = Math.min(28, Math.max(4, state.gap));
  state.thumb = Math.min(140, Math.max(60, state.thumb));
  if (!LAYOUTS.some((l) => l.id === state.layout)) state.layout = 'gallery';
  if (!THEMES.some((t) => t.id === state.theme)) state.theme = 'cinematic';
}

async function boot() {
  try {
    await initLibrary();
  } catch (err) {
    $('#stage').innerHTML = `<div class="empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 9v4m0 4h.01M10.3 3.9 2.6 17a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" stroke-linejoin="round"/></svg>
      <h3>Nie udało się wczytać indeksu zasobów</h3>
      <p>${esc(String(err && err.message || err))}. Upewnij się, że plik <code>assets/studio/studio-index.json</code> istnieje (uruchom <code>python3 tools/build_studio_index.py</code>).</p>
      <button class="page-btn primary" id="retryIndex">Spróbuj ponownie</button></div>`;
    $('#retryIndex').addEventListener('click', () => window.location.reload());
    return;
  }
  buildCatalogNav();
  loadStoredState();
  $('#indexGenerated').textContent = (DB.generated || '').replace('T', ' ').replace('Z', ' UTC');
  $('#indexTotals').textContent = `${DB.stats?.total ?? 0} poz. · ${DB.stats?.totalBytesHuman ?? ''}`;
  $('#statTotalN').textContent = DB.stats?.total ?? DB.items.length;
  wireLayoutMenu(); wireToolbar(); wireSidebar(); wireLightbox(); wirePlayer(); wireKeyboard(); wireStageDelegation(); wireSentinel();
  applyChrome();
  window.addEventListener('hashchange', applyHash);
  applyHash(); // reads location.hash, renders
}

boot();
