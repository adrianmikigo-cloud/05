/* ==========================================================================
   STORY STUDIO — application bootstrap
   Hash router, shell chrome (rail, topbar, crumbs, save chip), global
   keyboard map, command palette wiring, language and appearance controllers.
   ========================================================================== */
import { $, $$, esc, html, icon, debounce, fmtRelative, isTypingTarget } from './core/utils.js';
import { t, setLanguage, getLanguage, applyStaticI18n } from './i18n.js';
import {
  bus, readPrefs, writePrefs, listProjects, openProject, current, getActiveProjectId,
  setActiveProjectId, seedIfEmpty, readIndex, usageBytes, backendInfo, setSaveStatus, flushSave,
  projectStats,
} from './core/store.js';
import {
  toast, openPalette, openModal, applyAppearance, LAYOUTS, THEMES, closeAllModals, closeInspector,
} from './core/ui.js';
import { buildWarsawProject, buildDocumentaryProject } from './data/seed.js';
import { registerNav } from './core/nav.js';

import * as dashboard from './views/dashboard.js';
import * as projects from './views/projects.js';
import * as script from './views/script.js';
import * as scenes from './views/scenes.js';
import * as characters from './views/characters.js';
import * as storyboard from './views/storyboard.js';
import * as media from './views/media.js';
import * as audio from './views/audio.js';
import * as prompts from './views/prompts.js';
import * as timeline from './views/timeline.js';
import * as notes from './views/notes.js';
import * as settings from './views/settings.js';

/* -------------------------------------------------------------------------
   Module registry
   ------------------------------------------------------------------------- */
export const MODULES = {
  dashboard: { title: 'Dashboard', icon: 'grid', view: dashboard, needsProject: false },
  projects: { title: 'Projekty', icon: 'folder', view: projects, needsProject: false },
  script: { title: 'Scenariusz', icon: 'script', view: script, needsProject: true },
  scenes: { title: 'Sceny', icon: 'scenes', view: scenes, needsProject: true },
  characters: { title: 'Postacie', icon: 'users', view: characters, needsProject: true },
  storyboard: { title: 'Storyboard', icon: 'storyboard', view: storyboard, needsProject: true },
  media: { title: 'Multimedia', icon: 'image', view: media, needsProject: true },
  audio: { title: 'Audio Studio', icon: 'audio', view: audio, needsProject: true },
  prompts: { title: 'Prompty AI', icon: 'sparkles', view: prompts, needsProject: true },
  timeline: { title: 'Oś czasu', icon: 'timeline', view: timeline, needsProject: true },
  notes: { title: 'Notatki', icon: 'note', view: notes, needsProject: true },
  settings: { title: 'Ustawienia', icon: 'settings', view: settings, needsProject: false },
};

const MODULE_ORDER = ['dashboard', 'projects', 'script', 'scenes', 'characters', 'storyboard', 'media', 'audio', 'prompts', 'timeline', 'notes', 'settings'];
const NUMBER_KEYS = { 1: 'dashboard', 2: 'projects', 3: 'script', 4: 'scenes', 5: 'characters', 6: 'storyboard', 7: 'media', 8: 'audio', 9: 'prompts', 0: 'timeline' };

/* -------------------------------------------------------------------------
   Router state
   ------------------------------------------------------------------------- */
export const state = {
  route: { module: 'dashboard', param: null, sub: null },
  prefs: readPrefs(),
  railCollapsed: false,
  booted: false,
};

function parseHash() {
  const raw = (location.hash || '#/dashboard').replace(/^#\/?/, '');
  const [pathPart, queryPart] = raw.split('?');
  const segments = pathPart.split('/').filter(Boolean);
  const module = MODULES[segments[0]] ? segments[0] : 'dashboard';
  const param = segments[1] ? decodeURIComponent(segments[1]) : null;
  const sub = segments[2] || null;
  const query = {};
  if (queryPart) {
    for (const kv of queryPart.split('&')) {
      const [k, v] = kv.split('=');
      if (k) query[decodeURIComponent(k)] = decodeURIComponent(v || '');
    }
  }
  return { module, param, sub, query };
}

export function go(module, param = null, sub = null, query = null) {
  const parts = [module];
  if (param) parts.push(encodeURIComponent(param));
  if (sub) parts.push(encodeURIComponent(sub));
  let hash = `#/${parts.join('/')}`;
  if (query) {
    const qs = new URLSearchParams(Object.entries(query).filter(([, v]) => v != null && v !== '')).toString();
    if (qs) hash += `?${qs}`;
  }
  if (location.hash === hash) render();
  else location.hash = hash;
}

registerNav(go);

export const route = () => state.route;

/* -------------------------------------------------------------------------
   Shell rendering
   ------------------------------------------------------------------------- */
function renderRailProject() {
  const host = $('#railProject');
  if (!host) return;
  const proj = current();
  const idx = readIndex();
  if (!proj) {
    host.innerHTML = html`
      <button class="projswitch" type="button" data-action="new-project">
        <span class="projswitch__dot" style="background:var(--ink-faint)"></span>
        <span class="projswitch__meta"><strong>Brak projektu</strong><span>Utwórz nowy projekt</span></span>
        ${icon('plus')}
      </button>
    `;
    return;
  }
  const count = idx.projects.length;
  host.innerHTML = html`
    <button class="projswitch" type="button" data-action="project-switch" aria-haspopup="menu">
      <span class="projswitch__dot" style="background:${proj.color || 'var(--accent)'}"></span>
      <span class="projswitch__meta">
        <strong>${proj.title}</strong>
        <span>${proj.demo ? 'Przykład · ' : ''}${count} ${count === 1 ? 'projekt' : 'projekty'}</span>
      </span>
      ${icon('chevron-down')}
    </button>
  `;
  host.querySelector('.projswitch').addEventListener('click', (e) => {
    const { contextMenu } = window.__ssUI;
    const items = idx.projects.map((p) => ({
      label: p.title,
      icon: p.id === proj.id ? 'check' : 'folder',
      checked: p.id === proj.id,
      onClick: () => activateProject(p.id),
    }));
    items.push(null, { label: 'Wszystkie projekty', icon: 'grid', onClick: () => go('projects') });
    items.push({ label: 'Nowy projekt', icon: 'plus', onClick: () => createProjectFlow() });
    contextMenu(items, { anchor: e.currentTarget, align: 'start' });
  });
}

function renderNav() {
  $$('#mainNav .navlink').forEach((a) => {
    const isActive = a.dataset.route === state.route.module;
    a.classList.toggle('is-active', isActive);
    if (isActive) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
}

function renderCrumbs() {
  const host = $('#crumbs');
  const mod = MODULES[state.route.module];
  const proj = current();
  const parts = [];
  if (state.route.module !== 'dashboard') {
    parts.push(`<a href="#/dashboard">Dashboard</a>`);
  }
  if (proj && mod.needsProject) {
    parts.push(`<a href="#/projects">${esc(proj.title)}</a>`);
  }
  let label = mod.title;
  if (state.route.param && state.route.module === 'scenes' && proj) {
    const s = proj.scenes.find((x) => x.id === state.route.param);
    if (s) label = `Scena ${s.number} · ${s.title}`;
  }
  if (state.route.param && state.route.module === 'characters' && proj) {
    const c = proj.characters.find((x) => x.id === state.route.param);
    if (c) label = c.name;
  }
  if (state.route.param && state.route.module === 'media' && proj) {
    const a = proj.assets.find((x) => x.id === state.route.param);
    if (a) label = a.name;
  }
  if (state.route.param && state.route.module === 'storyboard' && proj) {
    const s = proj.scenes.find((x) => x.id === state.route.param);
    if (s) label = `Storyboard · Scena ${s.number}`;
  }
  parts.push(`<strong>${esc(label)}</strong>`);
  host.innerHTML = parts.join('<span class="sep">/</span>');
}

function renderTopbarActions() {
  const host = $('#topbarActions');
  if (!host) return;
  const proj = current();
  const mod = state.route.module;
  if (proj && MODULES[mod]?.needsProject) {
    host.innerHTML = html`
      <button class="btn btn--sm btn--ghost" type="button" data-action="export-menu" title="Eksport projektu">${icon('download')}<span class="hide-sm">Eksport</span></button>
      <button class="btn btn--sm btn--primary" type="button" data-action="quick-scene" title="Nowa scena">${icon('plus')}<span class="hide-sm">Scena</span></button>
    `;
  } else if (mod === 'projects' || mod === 'dashboard') {
    host.innerHTML = html`
      <button class="btn btn--sm btn--primary" type="button" data-action="new-project">${icon('plus')}<span class="hide-sm">${t('dashboard.newProject')}</span></button>
    `;
  } else {
    host.innerHTML = '';
  }
  host.querySelector('[data-action="export-menu"]')?.addEventListener('click', (e) => openExportMenu(e.currentTarget));
  host.querySelector('[data-action="new-project"]')?.addEventListener('click', () => createProjectFlow());
  host.querySelector('[data-action="quick-scene"]')?.addEventListener('click', () => quickNewScene());
}

function renderStorageChip() {
  const bytes = usageBytes();
  const info = backendInfo();
  const quota = 5 * 1024 * 1024;
  const pct = Math.min(100, (bytes / quota) * 100);
  const bar = $('#storageBar');
  if (bar) bar.style.width = `${pct.toFixed(1)}%`;
  const label = $('#storageLabel');
  if (label) {
    label.textContent = info.backend === 'localStorage'
      ? `localStorage · ${(bytes / 1024).toFixed(0)} KB`
      : 'pamięć ulotna (brak zapisu!)';
  }
  const chip = $('#storageChip');
  if (chip) chip.title = info.backend === 'localStorage'
    ? `${t('storage.local')} · ${(bytes / 1024).toFixed(1)} KB / ~5 MB`
    : t('storage.memory');
}

function renderSaveChip(payload) {
  const host = $('#topbarStatus');
  if (!host) return;
  const info = backendInfo();
  const map = {
    saved: { cls: 'saved', text: info.backend === 'localStorage' ? t('save.saved') : 'Tryb pamięci' },
    saving: { cls: 'saving', text: t('save.saving') },
    error: { cls: 'error', text: t('common.saveError') },
    local: { cls: 'local', text: t('save.local') },
  };
  const s = map[payload?.state || 'saved'] || map.saved;
  host.innerHTML = html`<span class="savechip" data-state="${s.cls}"><i></i><span>${s.text}</span></span>`;
  renderStorageChip();
}

/* -------------------------------------------------------------------------
   View lifecycle
   ------------------------------------------------------------------------- */
let currentCleanup = null;

async function render() {
  const nextRoute = parseHash();
  const prevRoute = state.route;
  const proj = current();
  const mod = MODULES[nextRoute.module];

  // needs an active project?
  if (mod.needsProject && !proj) {
    if (listProjects().length) {
      openProject(getActiveProjectId() || listProjects()[0].id);
    } else {
      go('dashboard');
      return;
    }
  }

  // notify previous view to tear down timers / listeners
  try {
    if (currentCleanup) currentCleanup();
  } catch (e) {
    console.warn('[app] cleanup failed', e);
  }
  currentCleanup = null;

  state.route = nextRoute;
  writePrefs({ lastRoute: `#/${nextRoute.module}${nextRoute.param ? `/${nextRoute.param}` : ''}` });
  closeInspector();
  renderNav();
  renderCrumbs();
  renderTopbarActions();

  const view = $('#view');
  view.dataset.mode = view.dataset.mode === 'fixed' ? 'fixed' : 'scroll';
  view.dataset.mode = 'scroll';
  view.innerHTML = '';
  view.scrollTop = 0;

  const ctx = {
    go,
    route: nextRoute,
    project: current(),
    rerender: () => render(),
    refresh: () => {
      renderCrumbs();
      renderTopbarActions();
      renderRailProject();
    },
    setCleanup: (fn) => { currentCleanup = fn; },
    setSubbar: (htmlContent) => setSubbar(htmlContent),
    clearSubbar: () => setSubbar(null),
    setMode: (m) => { view.dataset.mode = m; },
    LANG: getLanguage(),
  };

  try {
    await mod.view.render(view, ctx);
  } catch (err) {
    console.error('[app] view failed', err);
    view.innerHTML = html`
      <div class="page">
        <div class="empty">
          <div class="empty__icon">${icon('warning')}</div>
          <h3>Nie udało się wczytać modułu</h3>
          <p>${String(err && err.message ? err.message : err)}</p>
          <div class="empty__actions">
            <button class="btn" type="button" onclick="location.hash='#/dashboard'">Dashboard</button>
            <button class="btn btn--primary" type="button" onclick="location.reload()">Odśwież</button>
          </div>
        </div>
      </div>`;
  }
  if (prevRoute.module !== nextRoute.module) window.scrollTo(0, 0);
  document.title = `${mod.title} · ${current()?.title || 'STORY STUDIO'} — STORY STUDIO`;
  const app = $('#app');
  if (app.dataset.rail === 'open') setRailOpen(false);
}

export function setSubbar(content) {
  const host = $('#subbar');
  if (!host) return;
  if (!content) {
    host.hidden = true;
    host.innerHTML = '';
    return;
  }
  host.hidden = false;
  host.innerHTML = typeof content === 'string' ? content : '';
}

/* -------------------------------------------------------------------------
   Project activation & creation
   ------------------------------------------------------------------------- */
export function activateProject(id) {
  flushSave();
  const doc = openProject(id);
  if (!doc) {
    toast('Nie znaleziono projektu.', { kind: 'error' });
    return;
  }
  renderRailProject();
  // stay on the current module if it belongs to a project
  if (!MODULES[state.route.module].needsProject) go('dashboard');
  else render();
  bus.emit('project:activated', id);
}

export async function createProjectFlow() {
  const { openModal: openModalFn, toast: toastFn } = window.__ssUI;
  const kinds = [
    { id: 'film', label: 'Film fabularny', icon: 'film' },
    { id: 'series', label: 'Serial', icon: 'scenes' },
    { id: 'documentary', label: 'Dokument', icon: 'camera' },
    { id: 'animation', label: 'Animacja', icon: 'sparkles' },
    { id: 'short', label: 'Krótki metraż', icon: 'film' },
    { id: 'interactive', label: 'Opowieść interaktywna', icon: 'roadmap' },
  ];
  let kind = 'film';
  const body = document.createElement('div');
  body.innerHTML = html`
    <div class="stack">
      <div class="field">
        <span class="flabel">Tytuł projektu</span>
        <input class="input" name="title" placeholder="np. Nocny tramwaj" data-focus />
      </div>
      <div class="field">
        <span class="flabel">Rodzaj produkcji</span>
        <div class="quickgrid" data-kinds>
          ${kinds.map((k) => html`<button class="quickcard" type="button" data-kind="${k.id}" aria-pressed="${k.id === 'film'}">
            <span>${icon(k.icon)}</span>
            <span><strong>${k.label}</strong><small>${k.id === 'film' ? '16:9 · 24 fps' : k.id === 'series' ? 'odcinki + akty' : k.id === 'documentary' ? 'lokalizacje + wywiady' : k.id === 'animation' ? 'storyboard + prompty' : k.id === 'short' ? 'krótki format' : 'gałęzie i wybory'}</small></span>
          </button>`)}
        </div>
      </div>
      <div class="field">
        <span class="flabel">Logline <em class="faint" style="font-style:normal">(opcjonalne)</em></span>
        <textarea class="textarea" name="logline" rows="2" placeholder="Jedno zdanie o sercu historii."></textarea>
      </div>
      <label class="check"><input type="checkbox" name="withDemo" checked /> Dołącz przykładową scenę, postać i materiały demo</label>
      <p class="small faint">Projekt zostanie zapisany w tej przeglądarce (localStorage) — bez serwera.</p>
    </div>
  `;
  body.querySelectorAll('[data-kind]').forEach((btn) => {
    btn.addEventListener('click', () => {
      kind = btn.dataset.kind;
      body.querySelectorAll('[data-kind]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    });
  });
  openModalFn({
    title: 'Nowy projekt',
    subtitle: 'Każdy projekt ma własne środowisko pracy i bibliotekę zasobów.',
    body,
    size: 'md',
    actions: [
      { label: 'Anuluj', onClick: (h) => h.close() },
      {
        label: 'Utwórz projekt',
        variant: 'primary',
        icon: 'plus',
        onClick: (h) => {
          const title = body.querySelector('[name="title"]').value.trim() || 'Nowy projekt';
          const logline = body.querySelector('[name="logline"]').value.trim();
          const withDemo = body.querySelector('[name="withDemo"]').checked;
          h.close();
          createProject({ title, logline, kind, withDemo });
        },
      },
    ],
    onMount: () => setTimeout(() => body.querySelector('[data-focus]')?.focus(), 40),
  });
}

export function createProject({ title, logline = '', kind = 'film', withDemo = false }) {
  const { blankProject, createProject: createProjectRaw, normalizeDoc } = window.__ssStore;
  const doc = normalizeDoc(blankProject({
    title,
    logline,
    kind,
    format: kind === 'series' ? 'Serial · 16:9 · 24 fps' : kind === 'documentary' ? 'Dokument · 16:9 · 25 fps' : 'Film · 16:9 · 24 fps',
    status: 'development',
  }));
  if (withDemo) {
    const seed = buildWarsawProject();
    // borrow a small, coherent starter set from the demo project
    doc.characters = seed.characters.slice(0, 1).map((c) => ({ ...c, id: c.id, demo: true }));
    doc.scenes = seed.scenes.slice(0, 1).map((s) => ({ ...s, demo: true }));
    doc.shots = seed.shots.filter((x) => x.sceneId === doc.scenes[0].id).slice(0, 3).map((x) => ({ ...x, demo: true }));
    doc.scenes[0].shotIds = doc.shots.map((x) => x.id);
    doc.assets = seed.assets.filter((a) => a.sceneIds.includes('scene-01') || a.kind === 'audio').slice(0, 8).map((a) => ({ ...a, sceneIds: a.sceneIds.map(() => doc.scenes[0].id) }));
    doc.assets = [];
    doc.scenes[0].assetIds = [];
    doc.audio.tracks = seed.audio.tracks.filter((x) => x.sceneId === 'scene-01').map((x) => ({ ...x, sceneId: doc.scenes[0].id, assetId: null, src: null, status: 'missing' }));
    doc.timeline.order = [doc.scenes[0].id];
    doc.script.blocks = seed.script.blocks.slice(0, 20).map((x) => ({ ...x, sceneId: x.sceneId ? doc.scenes[0].id : null }));
  }
  createProjectRaw(doc);
  openProject(doc.id);
  renderRailProject();
  bus.emit('project:created', doc.id);
  toast(`Utworzono projekt „${title}”.`, { kind: 'ok' });
  go('script');
}

function quickNewScene() {
  window.__ssScenes?.newSceneFlow?.();
}

/* -------------------------------------------------------------------------
   Export menu (global)
   ------------------------------------------------------------------------- */
function openExportMenu(anchor) {
  const proj = current();
  if (!proj) return;
  const { contextMenu } = window.__ssUI;
  const call = (fn) => () => import('./views/settings.js').then((m) => m.runExport(fn, proj));
  contextMenu(
    [
      { heading: true, label: 'Scenariusz' },
      { label: 'TXT (.txt)', icon: 'download', onClick: call('script-txt') },
      { label: 'PDF (prawdziwy plik)', icon: 'download', onClick: call('script-pdf') },
      { label: 'DOCX (Word)', icon: 'download', onClick: call('script-docx') },
      { label: 'Markdown (.md)', icon: 'download', onClick: call('script-md') },
      null,
      { heading: true, label: 'Produkcja' },
      { label: 'Lista scen (CSV)', icon: 'download', onClick: call('scenes-csv') },
      { label: 'Lista ujęć (CSV)', icon: 'download', onClick: call('shots-csv') },
      { label: 'Lista materiałów (CSV)', icon: 'download', onClick: call('media-csv') },
      { label: 'Lista audio (CSV)', icon: 'download', onClick: call('audio-csv') },
      { label: 'Prompty (TXT)', icon: 'download', onClick: call('prompts-txt') },
      null,
      { heading: true, label: 'Projekt' },
      { label: 'Projekt .json (pełny)', icon: 'save', onClick: call('project-json') },
      { label: 'Kopia zapasowa', icon: 'archive', onClick: call('backup-create') },
    ],
    { anchor, align: 'end' }
  );
}

/* -------------------------------------------------------------------------
   Global search sources for the command palette
   ------------------------------------------------------------------------- */
function paletteSources() {
  const proj = current();
  const nav = MODULE_ORDER.map((id) => ({
    id: `nav-${id}`,
    title: MODULES[id].title,
    hint: 'Moduł',
    icon: MODULES[id].icon,
    keywords: `nawigacja ${id}`,
    run: () => go(id),
  }));
  const actions = [
    { id: 'act-new', title: 'Nowy projekt', hint: 'Akcja', icon: 'plus', keywords: 'utwórz projekt', run: () => createProjectFlow() },
    { id: 'act-backup', title: 'Utwórz kopię zapasową', hint: 'Akcja', icon: 'archive', keywords: 'backup kopia', run: () => import('./views/settings.js').then((m) => m.runExport('backup-create', current())) },
    { id: 'act-export', title: 'Eksport projektu (.json)', hint: 'Akcja', icon: 'save', keywords: 'eksport json', run: () => import('./views/settings.js').then((m) => m.runExport('project-json', current())) },
    { id: 'act-theme', title: 'Ustawienia wyglądu (8 układów × 8 motywów)', hint: 'Ustawienia', icon: 'palette', keywords: 'motyw kolory układ', run: () => { go('settings'); } },
  ];
  const groups = [
    { label: 'Akcje', items: actions },
    { label: 'Moduły', items: nav },
  ];
  if (!proj) return groups;
  const scenes = proj.scenes.map((s) => ({
    id: `sc-${s.id}`,
    title: `#${s.number} ${s.title}`,
    hint: 'Scena',
    icon: 'scenes',
    keywords: `${s.locationName} ${s.timeOfDay} ${(s.tags || []).join(' ')}`,
    run: () => go('scenes', s.id),
  }));
  const chars = proj.characters.map((c) => ({
    id: `ch-${c.id}`,
    title: c.name,
    hint: c.role || 'Postać',
    icon: 'users',
    keywords: `${c.epithet || ''} ${c.district || ''}`,
    run: () => go('characters', c.id),
  }));
  const assets = proj.assets.slice(0, 120).map((a) => ({
    id: `as-${a.id}`,
    title: a.name,
    hint: a.kind === 'image' ? 'Grafika' : a.kind === 'video' ? 'Wideo' : 'Audio',
    icon: a.kind === 'audio' ? 'audio' : a.kind === 'video' ? 'film' : 'image',
    keywords: (a.tags || []).join(' '),
    run: () => go('media', a.id),
  }));
  groups.push({ label: 'Sceny', items: scenes }, { label: 'Postacie', items: chars }, { label: 'Materiały', items: assets });
  return groups;
}

/* -------------------------------------------------------------------------
   Rail behaviour
   ------------------------------------------------------------------------- */
function setRailOpen(open) {
  const app = $('#app');
  if (!app) return;
  app.dataset.rail = open ? 'open' : app.dataset.rail === 'open' ? 'collapsed' : app.dataset.rail;
  if (open) app.dataset.rail = 'open';
  else if (window.innerWidth <= 900) app.dataset.rail = 'collapsed';
  const btn = $('.topbar__menu');
  if (btn) btn.setAttribute('aria-expanded', String(open));
  let backdrop = $('.rail-backdrop');
  if (open) {
    if (!backdrop) {
      backdrop = document.createElement('button');
      backdrop.type = 'button';
      backdrop.className = 'rail-backdrop';
      backdrop.setAttribute('aria-label', 'Zamknij menu');
      backdrop.addEventListener('click', () => setRailOpen(false));
      document.body.appendChild(backdrop);
    }
  } else backdrop?.remove();
}

function toggleRail() {
  const app = $('#app');
  if (window.innerWidth <= 900) {
    setRailOpen(app.dataset.rail !== 'open');
    return;
  }
  const collapsed = app.dataset.rail === 'collapsed';
  app.dataset.rail = collapsed ? 'expanded' : 'collapsed';
  localStorage.setItem('ss-rail', app.dataset.rail);
}

/* -------------------------------------------------------------------------
   Language / appearance
   ------------------------------------------------------------------------- */
export function setLang(lang) {
  setLanguage(lang);
  state.prefs = writePrefs({ lang });
  applyStaticI18n();
  const btn = $('#langBtn .langtag');
  if (btn) btn.textContent = lang === 'en' ? 'EN' : 'PL';
  document.documentElement.setAttribute('lang', lang);
  render();
  bus.emit('lang:changed', lang);
}

function applyPrefs() {
  const p = state.prefs;
  setLanguage(p.lang);
  applyAppearance({ theme: p.theme, layout: p.layout, motion: p.motion });
  applyStaticI18n();
  const btn = $('#langBtn .langtag');
  if (btn) btn.textContent = p.lang === 'en' ? 'EN' : 'PL';
  $('#app').dataset.rail = localStorage.getItem('ss-rail') || 'expanded';
}

/* -------------------------------------------------------------------------
   Global keyboard
   ------------------------------------------------------------------------- */
function bindKeyboard() {
  document.addEventListener('keydown', (e) => {
    const meta = e.metaKey || e.ctrlKey;
    // command palette
    if (meta && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openPalette(paletteSources);
      return;
    }
    if (meta && e.key.toLowerCase() === 's') {
      // let editors handle their own save; otherwise flush the store
      if (!isTypingTarget(e.target) || e.target.closest('[data-form]') == null) {
        e.preventDefault();
        flushSave();
        toast('Projekt zapisany lokalnie.', { kind: 'ok', timeout: 1800 });
      }
      return;
    }
    if (e.key === 'Escape') {
      closeInspector();
      return;
    }
    if (isTypingTarget(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
    if (document.querySelector('.modal-host[data-open="true"]')) return;
    // module hotkeys
    if (NUMBER_KEYS[e.key] && !e.shiftKey) {
      const mod = MODULES[NUMBER_KEYS[e.key]];
      if (!mod.needsProject || current()) {
        e.preventDefault();
        go(NUMBER_KEYS[e.key]);
      }
    }
    if (e.key === '/') {
      e.preventDefault();
      openPalette(paletteSources);
    }
  });
}

/* -------------------------------------------------------------------------
   Boot
   ------------------------------------------------------------------------- */
export async function boot() {
  applyPrefs();

  // seed demo data on first run
  const seeded = seedIfEmpty(buildWarsawProject);
  if (seeded) {
    const doc2 = buildDocumentaryProject();
    const { writeProjectRaw } = window.__ssStore;
    writeProjectRaw(doc2, { touch: false });
  }
  const activeId = getActiveProjectId() || listProjects()[0]?.id;
  if (activeId) openProject(activeId);

  // shell wiring
  renderRailProject();
  renderSaveChip({ state: 'saved' });
  bus.on('save:status', renderSaveChip);
  bus.on('project:mutated', renderRailProject);
  bus.on('project:written', () => {
    renderStorageChip();
    bus.emit('save:status', { state: 'saved' });
  });
  bus.on('storage:estimate', () => renderStorageChip());

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const action = el.dataset.action;
    if (action === 'toggle-rail') toggleRail();
    else if (action === 'lang-toggle') setLang(getLanguage() === 'pl' ? 'en' : 'pl');
    else if (action === 'open-palette') openPalette(paletteSources);
    else if (action === 'new-project') createProjectFlow();
    else if (action === 'project-switch') return;
    else if (action === 'go') {
      e.preventDefault();
      go(el.dataset.route || 'dashboard');
    }
  });

  window.addEventListener('hashchange', () => render());
  window.addEventListener('beforeunload', () => flushSave());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) flushSave();
  });
  bindKeyboard();

  await render();
  $('#app').dataset.ready = 'true';
  state.booted = true;
  document.querySelector('.boot')?.remove();
  if (!state.prefs.onboarded && !seeded) {
    // no auto-tour; keep it quiet for returning users
  }
  writePrefs({ onboarded: true });
}

/* expose internals that modules rely on (kept intentionally small) */
window.__ssApp = { go, route, MODULES, state, setLang, createProject, activateProject, paletteSources };

/* -------------------------------------------------------------------------
   Startup — the store & UI kit exports are re-exposed for module helpers
   (avoids circular imports between app.js and the views).
   ------------------------------------------------------------------------- */
import * as storeApi from './core/store.js';
import * as uiApi from './core/ui.js';
window.__ssStore = storeApi;
window.__ssUI = uiApi;

boot().catch((err) => {
  console.error('[app] boot failed', err);
  const view = document.querySelector('#view');
  if (view) {
    view.innerHTML = `<div class="page"><div class="empty"><div class="empty__icon">!</div><h3>Nie udało się uruchomić studia</h3><p>${String(err && err.message ? err.message : err)}</p></div></div>`;
  }
});
