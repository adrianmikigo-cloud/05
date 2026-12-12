// Router, sidebar, breadcrumbs, global search and the command palette.
//
// Hash routing keeps every URL relative and works on GitHub Pages without any
// server rewrite rules.

import { icon } from './icons.js';
import { esc, raw, toast, openModal, debounce, copyText } from './ui.js';
import { state, project, boot, flush, subscribe } from './state.js';
import {
  productionStats, characterById, locationById, findEpisode, findScene, findShot,
  makeProject, uid, findSeries, allEpisodes,
} from './model.js';

import dashboard from './views/dashboard.js';
import projects from './views/projects.js';
import series from './views/series.js';
import episodes from './views/episodes.js';
import sceneManager from './views/scene-manager.js';
import storyboard from './views/storyboard.js';
import script from './views/script.js';
import story from './views/story.js';
import characters from './views/characters.js';
import universe from './views/universe.js';
import locations from './views/locations.js';
import continuity from './views/continuity.js';
import imagePrompts from './views/image-prompts.js';
import animation from './views/animation.js';
import thumbnails from './views/thumbnails.js';
import audio from './views/audio.js';
import editing from './views/editing.js';
import publishing from './views/publishing.js';
import assets from './views/assets.js';
import prompts from './views/prompts.js';
import calendar from './views/calendar.js';
import autoEpisode from './views/auto-episode.js';
import quality from './views/quality.js';
import settings from './views/settings.js';



export const MODULES = [
  { group: 'Production', items: [
    { id: 'dashboard', label: 'Dashboard', icon: 'grid' },
    { id: 'projects', label: 'Projects', icon: 'layers' },
    { id: 'series', label: 'Series & Seasons', icon: 'tree' },
    { id: 'episodes', label: 'Episodes', icon: 'film' },
    { id: 'scene-manager', label: 'Scene Manager', icon: 'clapper' },
    { id: 'storyboard', label: 'Storyboard', icon: 'board2' },
    { id: 'script', label: 'Script Editor', icon: 'script' },
    { id: 'story', label: 'Story Generator', icon: 'sparkles' },
  ] },
  { group: 'World', items: [
    { id: 'characters', label: 'Character Studio', icon: 'users' },
    { id: 'universe', label: 'Universe Builder', icon: 'globe' },
    { id: 'locations', label: 'Location Studio', icon: 'pin' },
    { id: 'continuity', label: 'Continuity Manager', icon: 'shield' },
  ] },
  { group: 'Frames', items: [
    { id: 'image-prompts', label: 'Image Prompt Studio', icon: 'image' },
    { id: 'animation', label: 'Animation Studio', icon: 'motion' },
    { id: 'thumbnails', label: 'Thumbnail Studio', icon: 'star' },
  ] },
  { group: 'Sound & Edit', items: [
    { id: 'audio', label: 'Voice & Audio', icon: 'mic' },
    { id: 'editing', label: 'Editing & Assembly', icon: 'scissors' },
    { id: 'publishing', label: 'YouTube Publisher', icon: 'youtube' },
  ] },
  { group: 'Pipeline', items: [
    { id: 'auto-episode', label: 'Auto Episode', icon: 'wand' },
    { id: 'quality', label: 'Quality Control', icon: 'gauge' },
    { id: 'calendar', label: 'Production Calendar', icon: 'calendar' },
  ] },
  { group: 'Library', items: [
    { id: 'assets', label: 'Asset Library', icon: 'archive' },
    { id: 'prompts', label: 'Prompt Library', icon: 'terminal' },
    { id: 'settings', label: 'Settings', icon: 'settings' },
  ] },
];

export const ALL_MODULES = MODULES.flatMap((g) => g.items);

const views = new Map();
export function registerView(id, view) {
  views.set(id, view);
}

export function routeTo(name, params = {}, { replace = false } = {}) {
  const query = new URLSearchParams(params).toString();
  const hash = `#/${name}${query ? `?${query}` : ''}`;
  if (replace) history.replaceState(null, '', hash);
  else location.hash = hash;
}

export function parseHash() {
  const rawHash = location.hash.replace(/^#\/?/, '');
  if (!rawHash) return { name: 'dashboard', params: {} };
  const [name, query = ''] = rawHash.split('?');
  return { name: name || 'dashboard', params: Object.fromEntries(new URLSearchParams(query)) };
}

/* ------------------------------------------------------------------- shell --- */

export function renderSidebar() {
  const nav = document.getElementById('nav');
  const active = state.route.name;
  nav.innerHTML = MODULES.map((group) => `
    <div class="nav__group">
      <span class="nav__label">${esc(group.group)}</span>
      ${group.items.map((item) => `
        <a class="nav__link ${active === item.id ? 'is-active' : ''}" href="#/${item.id}" data-nav="${item.id}">
          ${icon(item.icon, 15)}
          <span>${esc(item.label)}</span>
        </a>`).join('')}
    </div>`).join('');

  const foot = document.getElementById('sidebar-foot');
  const p = project();
  if (!foot || !p) return;
  const stats = productionStats(p);
  foot.innerHTML = `
    <div class="sidebar__project" data-go="projects" title="Switch project">
      <span class="sidebar__dot"></span>
      <div>
        <b>${esc(p.name)}</b>
        <span>${stats.episodes} episodes · ${stats.scenes} scenes</span>
      </div>
      ${icon('chevronDown', 14)}
    </div>`;
}

export function renderTopbar() {
  const crumbs = document.getElementById('crumbs');
  if (!crumbs) return;
  const p = project();
  const parts = [];

  if (!p) {
    crumbs.innerHTML = '';
    return;
  }

  const route = state.route;
  const moduleLabel = (id) => ALL_MODULES.find((m) => m.id === id)?.label ?? 'Studio';

  parts.push({ label: p.name, href: '#/dashboard' });

  const { params } = route;
  if (['series', 'script', 'storyboard', 'scene-manager', 'image-prompts', 'animation', 'audio', 'editing', 'publishing', 'thumbnails', 'auto-episode'].includes(route.name)) {
    if (params.series) {
      const series = findSeries(p, params.series);
      if (series) parts.push({ label: series.name, href: `#/series?series=${series.id}` });
    }
    if (params.episode) {
      const found = findEpisode(p, params.episode);
      if (found) parts.push({ label: `EP${String(found.episode.number).padStart(2, '0')} ${found.episode.name}`, href: `#/episodes?episode=${found.episode.id}` });
    }
    if (params.scene) {
      const found = findScene(p, params.scene);
      if (found) parts.push({ label: found.scene.name, href: `#/scene-manager?scene=${found.scene.id}` });
    }
  }
  if (params.character) {
    const c = characterById(p, params.character);
    if (c) parts.push({ label: c.name, href: `#/characters?character=${c.id}` });
  }
  if (params.location) {
    const l = locationById(p, params.location);
    if (l) parts.push({ label: l.name, href: `#/locations?location=${l.id}` });
  }
  if (route.name !== 'dashboard') parts.push({ label: moduleLabel(route.name) });

  crumbs.innerHTML = parts.map((part, index) => {
    const last = index === parts.length - 1;
    return `${index ? `<span class="crumbs__sep">${icon('chevron', 12)}</span>` : ''}
      ${last ? `<span class="crumbs__here">${esc(part.label)}</span>` : `<a href="${esc(part.href)}">${esc(part.label)}</a>`}`;
  }).join('');
}

/* ------------------------------------------------------------------ search --- */

export function searchEverything(query) {
  const p = project();
  const q = query.trim().toLowerCase();
  if (!p || !q) return [];
  const results = [];
  const hit = (text) => String(text ?? '').toLowerCase().includes(q);
  const push = (type, label, sub, href, iconName) => results.push({ type, label, sub, href, iconName });

  // Modules first: they are always there, whatever the project contains.
  for (const module of ALL_MODULES) {
    if (hit(module.label) || hit(module.id)) {
      push('Module', module.label, 'Studio module', `#/${module.id}`, module.icon ?? 'grid');
    }
  }

  if (hit(p.name)) push('Project', p.name, 'Open project', '#/projects', 'layers');
  for (const series of p.series) {
    if (hit(series.name) || hit(series.description)) push('Series', series.name, 'Series & seasons', `#/series?series=${series.id}`, 'tree');
    for (const season of series.seasons) {
      for (const episode of season.episodes) {
        if (hit(episode.name) || hit(episode.description)) {
          push('Episode', `EP${String(episode.number).padStart(2, '0')} · ${episode.name}`, series.name, `#/episodes?episode=${episode.id}`, 'film');
        }
        for (const scene of episode.scenes ?? []) {
          if (hit(scene.name) || hit(scene.summary)) {
            push('Scene', scene.name, `${episode.name} · scene ${scene.number}`, `#/scene-manager?scene=${scene.id}`, 'clapper');
          }
          for (const shot of scene.shots ?? []) {
            if (hit(shot.description) || hit(shot.dialogue)) {
              push('Shot', `Shot ${shot.number} · ${shot.description.slice(0, 60)}`, scene.name, `#/storyboard?scene=${scene.id}`, 'board2');
            }
          }
        }
      }
    }
  }
  for (const c of p.characters) {
    if (hit(c.name) || hit(c.species) || hit(c.personality)) push('Character', c.name, c.species || 'Character', `#/characters?character=${c.id}`, 'users');
  }
  for (const l of p.locations) {
    if (hit(l.name) || hit(l.description)) push('Location', l.name, l.type, `#/locations?location=${l.id}`, 'pin');
  }
  for (const w of p.worldElements) {
    if (hit(w.name) || hit(w.description)) push('World', w.name, w.kind, '#/universe', 'globe');
  }
  for (const a of p.assets) {
    if (hit(a.name) || (a.tags ?? []).some(hit)) push('Asset', a.name, a.folder, '#/assets', 'archive');
  }
  for (const pr of p.prompts) {
    if (hit(pr.name) || hit(pr.template)) push('Prompt', pr.name, pr.category, '#/prompts', 'terminal');
  }
  for (const s of p.stories) {
    if (hit(s.title) || hit(s.logline)) push('Story', s.title, 'Story generator', '#/story', 'sparkles');
  }
  for (const t of p.tasks) {
    if (hit(t.title)) push('Task', t.title, `Due ${t.due || 'unscheduled'}`, '#/calendar', 'calendar');
  }
  return results.slice(0, 30);
}

function openSearchPalette(initial = '') {
  openModal({
    title: 'Search',
    size: 'md',
    render: () => `
      <label class="search search--modal">
        ${icon('search', 15)}
        <input id="palette-input" type="search" placeholder="Characters, scenes, shots, assets, prompts…" value="${esc(initial)}" autocomplete="off">
      </label>
      <div id="palette-results" class="palette-results"></div>`,
    onMount: (api, root) => {
      const input = root.querySelector('#palette-input');
      const results = root.querySelector('#palette-results');
      const draw = () => {
        const items = searchEverything(input.value);
        if (!input.value.trim()) {
          results.innerHTML = `<p class="muted" style="padding:14px 4px">Type to search the active project. Press <kbd>Esc</kbd> to close.</p>`;
          return;
        }
        results.innerHTML = items.length
          ? items.map((item) => `
            <a class="palette-item" href="${esc(item.href)}" data-close-palette>
              <span class="palette-item__icon">${icon(item.iconName, 15)}</span>
              <span>
                <b>${esc(item.label)}</b>
                <span>${esc(item.type)} · ${esc(item.sub)}</span>
              </span>
            </a>`).join('')
          : `<p class="muted" style="padding:14px 4px">No matches for “${esc(input.value)}”.</p>`;
        results.querySelectorAll('a').forEach((anchor) => anchor.addEventListener('click', () => api.close(null)));
      };
      input.addEventListener('input', debounce(draw, 80));
      draw();
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    },
  });
}

/* ------------------------------------------------------------------ router --- */

let currentCleanup = null;

export async function renderRoute() {
  const route = parseHash();
  state.route = route;
  renderSidebar();
  renderTopbar();
  document.getElementById('sidebar')?.classList.remove('is-open');
  document.querySelector('.nav-scrim')?.classList.remove('is-open');

  const page = document.getElementById('page');
  const view = views.get(route.name) ?? views.get('dashboard');
  // Let anything watching the DOM know a route is being painted, and which one.
  page.dataset.view = route.name;
  page.dataset.state = 'loading';
  if (typeof currentCleanup === 'function') { try { currentCleanup(); } catch { /* ignore */ } }
  currentCleanup = null;

  if (!state.ready) return;
  if (state.error) {
    page.innerHTML = `
      <div class="page-head"><div><h1>Storage unavailable</h1>
      <p class="page-head__sub">${esc(state.error)}</p></div></div>
      <div class="callout callout--danger">${icon('alert', 16)}<div>Projects are stored in this browser only. Without IndexedDB nothing can be saved. Try a normal (non-private) window, or allow site data for this page and reload.</div></div>`;
    page.dataset.state = 'ready';
    return;
  }

  const p = project();
  if (!p) {
    page.innerHTML = `<div class="empty"><h3>No project</h3><p>Create one to begin.</p></div>`;
    page.dataset.state = 'ready';
    return;
  }

  page.classList.remove('page--enter');
  currentCleanup = await view.render(page, { project: p, params: route.params, route });
  page.dataset.state = 'ready';
  void page.offsetWidth;
  page.classList.add('page--enter');
  page.scrollTop = 0;
  document.title = `${ALL_MODULES.find((m) => m.id === route.name)?.label ?? 'Studio'} · ${p.name}`;
}

/* -------------------------------------------------------------------- boot --- */

function wireShell() {
  document.querySelectorAll('[data-nav-open]').forEach((btn) => btn.addEventListener('click', () => {
    document.getElementById('sidebar')?.classList.add('is-open');
    document.querySelector('.nav-scrim')?.classList.add('is-open');
  }));
  document.querySelectorAll('[data-nav-close]').forEach((node) => node.addEventListener('click', () => {
    document.getElementById('sidebar')?.classList.remove('is-open');
    document.querySelector('.nav-scrim')?.classList.remove('is-open');
  }));

  document.getElementById('nav')?.addEventListener('click', (event) => {
    if (event.target.closest('[data-nav]')) {
      document.getElementById('sidebar')?.classList.remove('is-open');
      document.querySelector('.nav-scrim')?.classList.remove('is-open');
    }
  });

  document.getElementById('search-input'); // no-op guard
  const search = document.getElementById('global-search');
  search?.addEventListener('focus', () => {
    search.blur();
    openSearchPalette('');
  });
  search?.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') { event.preventDefault(); openSearchPalette(search.value); }
  });

  document.addEventListener('keydown', (event) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName ?? '');
    if (event.key === '/' && !typing && !document.body.classList.contains('modal-open')) {
      event.preventDefault();
      openSearchPalette('');
    }
    if ((event.key === 'k' || event.key === 'K') && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      openSearchPalette('');
    }
  });

  document.addEventListener('click', (event) => {
    const go = event.target.closest('[data-go]');
    if (go) { routeTo(go.dataset.go); }
  });

  document.addEventListener('studio:save', (event) => {
    const node = document.getElementById('save-state');
    if (!node) return;
    node.dataset.state = event.detail;
    node.querySelector('span').textContent = event.detail === 'saving' ? 'saving…' : event.detail === 'error' ? 'not saved' : 'saved';
  });

  window.addEventListener('hashchange', renderRoute);
}

export async function start() {
  wireShell();
  document.getElementById('notif-btn')?.addEventListener('click', () => {
    toast('No notifications. The studio has no backend and never phones home.', 'default', 2600);
  });
  await boot();
  if (!location.hash) location.replace('#/dashboard');
  await renderRoute();
  // Every mutation repaints the topbar. The route is repainted too, but only
  // when the hash did not change — a change is handled by renderRoute already.
  let lastHash = location.hash;
  subscribe(debounce(() => {
    renderTopbar();
    if (location.hash === lastHash) renderRoute();
    lastHash = location.hash;
  }, 60));
  window.addEventListener('beforeunload', () => flush());
}

/* ------------------------------------------------------------- view wiring --- */

/* ------------------------------------------------------------- view wiring --- */


for (const [id, view] of Object.entries({
  dashboard, projects, series, episodes,
  'scene-manager': sceneManager, storyboard, script, story,
  characters, universe, locations, continuity,
  'image-prompts': imagePrompts, animation, thumbnails,
  audio, editing, publishing,
  'auto-episode': autoEpisode, quality, calendar,
  assets, prompts, settings,
})) registerView(id, view);

export { makeProject, uid, findShot, copyText, raw, allEpisodes };

/* --------------------------------------------------------------- bootstrap --- */

// The shell boots as soon as this module is evaluated. Tests set the flag before
// importing, so they can drive the app step by step instead.
if (!window.__ANIMATION_STUDIO_NO_AUTOBOOT__) start();
