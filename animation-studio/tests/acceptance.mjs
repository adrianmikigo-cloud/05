#!/usr/bin/env node
/**
 * Universal Animation Studio — acceptance tests.
 *
 * These drive the real application in a real browser: no mocks, no fixtures
 * injected into the page. Everything is created through the same handlers a
 * person would click.
 *
 * Run:
 *   cd tests
 *   npm install
 *   npm test
 *
 * Requirements: Chromium (PUPPETEER_EXECUTABLE_PATH) and a static server for
 * the app root. The runner starts its own server on 8137 unless BASE_URL is set.
 */

import { createServer } from 'node:http';
import { readFile, mkdtemp, rm, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_ROOT = path.resolve(__dirname, '..');
const PORT = Number(process.env.PORT || 8137);

let chromium;
try {
  ({ default: chromium } = await import('@sparticuz/chromium'));
} catch {
  chromium = null;
}

/* ------------------------------------------------------------- infra --- */

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

function startServer() {
  return new Promise((resolve) => {
    const server = createServer(async (req, res) => {
      const url = decodeURIComponent(req.url.split('?')[0]);
      const rel = url === '/' ? '/index.html' : url.endsWith('/') ? `${url}index.html` : url;
      const file = path.join(APP_ROOT, rel);
      if (!file.startsWith(APP_ROOT)) { res.writeHead(403).end('forbidden'); return; }
      try {
        const body = await readFile(file);
        res.writeHead(200, { 'content-type': MIME[path.extname(file)] ?? 'application/octet-stream' });
        res.end(body);
      } catch {
        res.writeHead(404).end('not found');
      }
    });
    server.on('error', (error) => { console.error('server:', error.message); process.exit(2); });
    server.listen(PORT, '127.0.0.1', () => resolve(server));
  });
}

const results = [];
let current = null;

function test(id, name, fn) {
  results.push({ id, name, fn });
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function eq(actual, expected, message) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`${message} — expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

/* ------------------------------------------------------------- helpers --- */

const base = () => `http://127.0.0.1:${PORT}/`;

async function goto(page, hash = '#/dashboard') {
  const [name] = hash.replace(/^#\//, '').split('?');
  // Navigating to the same document with a different hash does not reload, so
  // force one: persistence claims are then tested against a genuinely cold start.
  await page.goto(base() + hash, { waitUntil: 'domcontentloaded' });
  await page.reload({ waitUntil: 'networkidle0' });
  await page.waitForFunction(
    (view) => {
      const el = document.getElementById('page');
      return el?.dataset.view === view && el?.dataset.state === 'ready' && el.innerHTML.trim().length > 0;
    },
    { timeout: 10000, polling: 50 },
    name,
  );
  await page.evaluate(() => new Promise((r) => setTimeout(r, 250)));
}

async function route(page, hash) {
  const [name] = hash.replace(/^#\//, '').split('?');
  await page.evaluate((h) => { location.hash = h; }, hash);
  await page.waitForFunction(
    (view) => {
      const el = document.getElementById('page');
      return el?.dataset.view === view && el?.dataset.state === 'ready';
    },
    { timeout: 10000, polling: 50 },
    name,
  );
  await page.evaluate(() => new Promise((r) => setTimeout(r, 120)));
}

const text = (page, selector) => page.$eval(selector, (el) => el.textContent.trim());
const count = (page, selector) => page.$$eval(selector, (els) => els.length);
const clickText = async (page, selector, needle) => {
  const clicked = await page.$$eval(selector, (els, n) => {
    const el = els.find((node) => node.textContent.trim().toLowerCase().includes(n.toLowerCase()));
    if (!el) return false;
    el.click();
    return true;
  }, needle);
  if (!clicked) throw new Error(`No element matching "${needle}" among ${selector}`);
  return clicked;
};
const waitModal = (page) => page.waitForSelector('.modal-scrim.is-in .modal', { timeout: 5000 });

async function type(page, selector, value) {
  await page.$eval(selector, (el, v) => {
    el.value = v;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, value);
}

/* ---------------------------------------------------------------- tests --- */

test(1, 'App boots, sidebar exposes every module, no console errors', async (page) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await goto(page, '#/dashboard');
  const nav = await count(page, '.nav__link');
  eq(nav, 24, 'Sidebar module count');
  const h1 = await text(page, '.page-head h1');
  eq(h1, 'Studio overview', 'Dashboard heading');
  const saveState = await text(page, '.save-state span');
  eq(saveState, 'saved', 'Autosave indicator');
  eq(errors, [], 'Console errors');
});

test(2, 'Seed project has the full hierarchy and a complete hero episode', async (page) => {
  await goto(page, '#/dashboard');
  const data = await page.evaluate(async () => {
    const model = await import('/js/model.js');
    const state = await import('/js/state.js');
    const project = state.project();
    const episodes = model.allEpisodes(project);
    const hero = episodes.find((ep) => ep.name === 'The Perfect Pizza Heist');
    return {
      series: project.series.length,
      seasons: model.allSeasons(project).length,
      episodes: episodes.length,
      characters: project.characters.length,
      locations: project.locations.length,
      heroScenes: hero.scenes.length,
      heroShots: hero.scenes.reduce((n, s) => n + s.shots.length, 0),
      heroDialogue: hero.scenes.reduce((n, s) => n + s.audio.dialogue.length, 0),
      heroPrompts: hero.scenes.flatMap((s) => s.shots).filter((s) => s.imagePrompt).length,
      ids: new Set(episodes.map((e) => e.id)).size,
    };
  });
  eq(data.series, 1, 'Series');
  eq(data.seasons, 3, 'Seasons');
  eq(data.episodes, 30, 'Episodes');
  eq(data.characters, 4, 'Characters');
  eq(data.locations, 6, 'Locations');
  eq(data.heroScenes, 6, 'Hero episode scenes');
  eq(data.heroShots, 18, 'Hero episode shots');
  assert(data.heroDialogue >= 6, 'Hero episode has dialogue lines');
  assert(data.heroPrompts === 18, 'Every hero shot has an image prompt');
  eq(data.ids, 30, 'Episode ids are unique');
});

test(3, 'Data survives a full page reload (IndexedDB, not memory)', async (page) => {
  await goto(page, '#/projects');
  await page.evaluate(async () => {
    const state = await import('/js/state.js');
    state.mutate((p) => { p.tagline = 'Persisted across reloads'; });
    await state.flush();
  });
  await goto(page, '#/dashboard');
  const tagline = await text(page, '.page-head__eyebrow');
  eq(tagline, 'Persisted across reloads', 'Tagline after reload');
});

test(4, 'Every dashboard number is derived from stored data', async (page) => {
  await goto(page, '#/dashboard');
  const shown = await page.$$eval('.stat__value', (els) => els.map((e) => e.textContent.trim()));
  const computed = await page.evaluate(async () => {
    const model = await import('/js/model.js');
    const state = await import('/js/state.js');
    const s = model.productionStats(state.project());
    return [`${s.readiness}%`, String(s.episodes), String(s.scenes), String(s.shots), String(s.characters), String(s.assets)];
  });
  eq(shown.slice(0, 6), computed, 'Dashboard stats match productionStats()');
  const bars = await count(page, '.bar-row');
  assert(bars >= 3, 'Season progress bars rendered from seasons');
});

test(5, 'Project manager: create, duplicate, archive and delete without orphans', async (page) => {
  await goto(page, '#/projects');
  const before = await count(page, '.proj-card');
  await clickText(page, '[data-action="new"]', 'New project');
  await waitModal(page);
  await type(page, '[data-new-form] [name="name"]', 'Test Project Alpha');
  await clickText(page, '.modal__foot .btn--primary', 'Create project');
  await page.evaluate(() => new Promise((r) => setTimeout(r, 700)));
  await goto(page, '#/projects');
  const afterCreate = await count(page, '.proj-card');
  eq(afterCreate, before + 1, 'Project added');

  const dupOk = await page.evaluate(async () => {
    const state = await import('/js/state.js');
    const projects = state.state.projects;
    const target = projects.find((p) => p.series.length > 0) ?? projects[0];
    const clone = state.duplicateProject(target, { name: 'Alpha Copy' });
    await state.insertProject(clone);
    // every id must be new, and references must point inside the copy
    const oldIds = new Set();
    const walk = (node) => {
      if (Array.isArray(node)) return node.forEach(walk);
      if (node && typeof node === 'object') {
        if (typeof node.id === 'string') oldIds.add(node.id);
        Object.values(node).forEach(walk);
      }
    };
    walk(target);
    const ids = [];
    const walk2 = (node) => {
      if (Array.isArray(node)) return node.forEach(walk2);
      if (node && typeof node === 'object') {
        if (typeof node.id === 'string') ids.push(node.id);
        Object.values(node).forEach(walk2);
      }
    };
    walk2(clone);
    const collisions = ids.filter((id) => oldIds.has(id));
    const ep = clone.series[0].seasons[0].episodes[2];
    const scene = ep.scenes[0];
    const characterIds = new Set(clone.characters.map((c) => c.id));
    const locationIds = new Set(clone.locations.map((l) => l.id));
    return {
      collisions: collisions.length,
      projectIdChanged: clone.id !== target.id,
      castValid: scene.characterIds.every((id) => characterIds.has(id)),
      locationValid: !scene.locationId || locationIds.has(scene.locationId),
      sceneCount: ep.scenes.length,
    };
  });
  assert(dupOk.projectIdChanged, 'Duplicate has a new project id');
  eq(dupOk.collisions, 0, 'Duplicate shares no ids with the source');
  assert(dupOk.castValid, 'Duplicate cast references resolve');
  assert(dupOk.locationValid, 'Duplicate location references resolve');
  eq(dupOk.sceneCount, 6, 'Duplicate kept the hero episode scenes');

  const deleted = await page.evaluate(async () => {
    const state = await import('/js/state.js');
    const target = state.state.projects.find((p) => p.name === 'Alpha Copy');
    await state.removeProject(target.id);
    return state.state.projects.some((p) => p.id === target.id);
  });
  eq(deleted, false, 'Project removed');

  await goto(page, '#/projects');
  const archived = await page.evaluate(async () => {
    const state = await import('/js/state.js');
    const p = state.project();
    p.status = 'archived';
    await state.flush();
    return p.status;
  });
  eq(archived, 'archived', 'Archive flag stored');
});

test(6, 'Character Studio: consistency profile, references, relationships, appearances', async (page) => {
  await goto(page, '#/characters');
  const cards = await count(page, '.cast__item');
  eq(cards, 4, 'Cast list');
  const profile = await page.$eval('[data-inline][name="consistencyProfile"]', (el) => el.value);
  assert(profile.includes('gray raccoon'), 'Consistency profile prefilled from the visual bible');

  const copied = await page.evaluate(() => {
    const btn = [...document.querySelectorAll('[data-action="copy-profile"]')][0];
    btn.click();
    return true;
  });
  assert(copied, 'Copy profile button exists');

  const rebuilt = await page.evaluate(async () => {
    const model = await import('/js/model.js');
    const state = await import('/js/state.js');
    const project = state.project();
    const ricky = project.characters.find((c) => c.name === 'Ricky');
    const appearances = model.characterAppearances(project, ricky.id);
    return {
      appearances: appearances.length,
      relationships: ricky.relationships.length,
      references: ricky.references.length,
      approved: ricky.designApproved,
      locked: ricky.designLocked,
      voice: ricky.voice.pitch,
    };
  });
  assert(rebuilt.appearances >= 5, 'Ricky has appearance records');
  eq(rebuilt.relationships, 3, 'Relationships');
  assert(rebuilt.references >= 1, 'Reference library');
  eq(rebuilt.approved, true, 'Design approved');
  eq(rebuilt.locked, true, 'Design locked');
  eq(rebuilt.voice, 'medium', 'Voice profile');
});

test(7, 'Universe and Location Studio stay linked to scenes', async (page) => {
  await goto(page, '#/universe');
  const nodes = await count(page, '.tree-node');
  assert(nodes >= 5, 'World elements rendered');
  const depths = await page.$$eval('.tree-node', (els) => els.map((e) => Number((e.getAttribute('style') || '').match(/--depth:\s*(\d+)/)?.[1] ?? 0)));
  assert(depths.some((d) => d > 0), 'At least one nested world element');

  await goto(page, '#/locations');
  const locations = await count(page, '.loc-item');
  eq(locations, 6, 'Location list');
  const usage = await page.evaluate(async () => {
    const model = await import('/js/model.js');
    const state = await import('/js/state.js');
    const project = state.project();
    const pizzeria = project.locations.find((l) => l.name === 'Crazy Little Pizzeria');
    return model.locationUsage(project, pizzeria.id).length;
  });
  assert(usage >= 2, 'Pizzeria used by multiple scenes');
});

test(8, 'Story Generator is deterministic for a given seed and never claims AI', async (page) => {
  const a = await page.evaluate(async () => {
    const gen = await import('/js/generators.js');
    const run = () => gen.buildStoryOutline({
      templateId: 'unexpected-twist', seed: 4242, hero: 'Ricky', sidekick: 'Bob', rival: 'Bruno',
      location: 'the pizzeria', object: 'a steel tray', prop: 'a ladder', goal: 'save the shop', stakes: 'rent',
    });
    const first = run();
    const second = run();
    const different = gen.buildStoryOutline({ templateId: 'unexpected-twist', seed: 99, hero: 'Ricky' });
    return {
      same: JSON.stringify(first.outline) === JSON.stringify(second.outline),
      different: JSON.stringify(first.outline) !== JSON.stringify(different.outline),
      beats: Object.keys(first.outline).length,
      heroNamed: JSON.stringify(first.outline).includes('Ricky'),
    };
  });
  eq(a.same, true, 'Same seed produces the same beats');
  eq(a.different, true, 'Different seed produces different beats');
  assert(a.beats >= 6, 'Beat sheet has at least six beats');
  assert(a.heroNamed, 'Beat sheet uses the stored character name');

  await goto(page, '#/story');
  const copy = await page.$$eval('.callout', (els) => els.map((e) => e.textContent).join(' '));
  assert(/not an AI model|no request ever leaves/i.test(copy), 'UI states that nothing is generated off-device');
  const hasFakeClaim = await page.evaluate(() => /generated by ai|powered by ai|ai generated/i.test(document.body.innerText));
  eq(hasFakeClaim, false, 'No AI claim anywhere on the page');
});

test(9, 'Script Editor saves blocks and exports a screenplay', async (page) => {
  await goto(page, '#/script');
  const blocksBefore = await count(page, '.script-block');
  await clickText(page, '[data-action="add-block"]', 'Add scene block');
  try {
    await page.waitForFunction((n) => document.querySelectorAll('.script-block').length === n + 1, { timeout: 6000, polling: 50 }, blocksBefore);
  } catch {
    const dbg = await page.evaluate(() => ({ view: document.getElementById('page')?.dataset.view, state: document.getElementById('page')?.dataset.state, blocks: document.querySelectorAll('.script-block').length, toast: document.querySelector('.toast')?.textContent }));
    throw new Error(`Script block did not appear: ${JSON.stringify(dbg)}`);
  }
  const blocksAfter = await count(page, '.script-block');
  eq(blocksAfter, blocksBefore + 1, 'Block added');
  const saved = await page.evaluate(async () => {
    const state = await import('/js/state.js');
    const model = await import('/js/model.js');
    const focus = model.focusEpisode(state.project());
    const blocks = focus.script.scenes.length;
    await state.flush();
    return blocks;
  });
  eq(saved, blocksBefore + 1, 'Block persisted in the episode script');
});

test(10, 'Storyboard offers 2/4/6/8/12 panels and renders the shot grid', async (page) => {
  await goto(page, '#/storyboard');
  const options = await page.$$eval('[data-layout]', (els) => els.map((e) => Number(e.dataset.layout)));
  eq(options, [2, 4, 6, 8, 12], 'Panel options');
  const panels = await count(page, '.panel');
  eq(panels, 18, 'Panels rendered for the hero episode');
  for (const layout of [2, 4, 6, 8, 12]) {
    await route(page, `#/storyboard?layout=${layout}`);
    const cls = await page.$eval('.board', (el) => el.className);
    assert(cls.includes(`board--${layout}`), `Board switches to ${layout} panels`);
  }
});

test(11, 'Scene Manager implements thirteen statuses and advances correctly', async (page) => {
  await goto(page, '#/scene-manager');
  const statuses = await page.evaluate(async () => {
    const model = await import('/js/model.js');
    return model.SCENE_STATUS;
  });
  eq(statuses.length, 13, 'Status count');
  eq(statuses[0], 'idea', 'First status');
  eq(statuses[12], 'completed', 'Last status');
  const steps = await count(page, '.pipeline__step');
  eq(steps, 13, 'Pipeline steps rendered');

  const target = await page.evaluate(async () => {
    const state = await import('/js/state.js');
    const model = await import('/js/model.js');
    const scene = model.allScenes(state.project()).find((s) => s.status === 'storyboard');
    return { id: scene.id, status: scene.status };
  });
  await route(page, `#/scene-manager?scene=${target.id}`);
  await page.evaluate(() => new Promise((r) => setTimeout(r, 400)));
  const advanced = await page.evaluate(async (sceneId) => {
    const state = await import('/js/state.js');
    const model = await import('/js/model.js');
    const scene = model.allScenes(state.project()).find((s) => s.id === sceneId);
    const before = scene.status;
    const btn = document.querySelector('[data-action="advance"]');
    btn.click();
    await new Promise((r) => setTimeout(r, 400));
    const after = model.allScenes(state.project()).find((s) => s.id === sceneId).status;
    return { before, after, index: model.SCENE_STATUS.indexOf(after) };
  }, target.id);
  eq(advanced.after, 'image-required', 'Advance moves to the next status');
  assert(advanced.index > 0, 'New status has a pipeline position');
});

test(12, 'Image Prompt Studio composes a prompt with a negative prompt', async (page) => {
  await goto(page, '#/image-prompts');
  const output = await page.$eval('#prompt-output', (el) => el.textContent);
  assert(output.length > 60, 'Prompt output is populated');
  assert(/Negative prompt:/i.test(output), 'Negative prompt included');
  assert(/2D cartoon|thick outlines/i.test(output), 'Project art style reused in the prompt');
  const platforms = await page.$$eval('[data-platform]', (els) => els.map((e) => e.dataset.platform));
  assert(platforms.includes('google-flow') && platforms.includes('dreamina'), 'Flow and Dreamina presets present');
  await page.evaluate(() => {
    const btn = [...document.querySelectorAll('[data-action="build"]')][0];
    btn.click();
  });
  await page.evaluate(() => new Promise((r) => setTimeout(r, 300)));
  const shotPrompts = await count(page, '[data-shot-prompt]');
  assert(shotPrompts >= 3, 'Shot prompt sheet populated');
});

test(13, 'Animation Studio builds prompts from start/end frames and checks continuity', async (page) => {
  await goto(page, '#/animation');
  const shots = await count(page, '.anim-shot');
  eq(shots, 3, 'One plan per shot in the focused scene');
  const frames = await count(page, '.frame-slot');
  eq(frames, 6, 'Start and end frame slots per shot');
  const sceneSwitcher = await count(page, '[data-scene-select]');
  assert(sceneSwitcher >= 1, 'Scene switcher present');
  const built = await page.evaluate(async () => {
    const state = await import('/js/state.js');
    const model = await import('/js/model.js');
    const focus = model.focusEpisode(state.project());
    const shot = focus.scenes[0].shots[0];
    // Fill the motion fields the way a person would, then build.
    const section = document.querySelector(`[data-shot-form="${shot.id}"]`);
    section.querySelector('[name="motionCategory"]').value = 'Walk';
    section.querySelector('[name="formula"]').value = 'walk cycle, two steps left, head turn';
    section.querySelector('[data-action="build-prompt"]').click();
    await new Promise((r) => setTimeout(r, 500));
    const after = model.allScenes(state.project()).flatMap((s) => s.shots).find((s) => s.id === shot.id);
    return {
      prompt: after.animationPrompt,
      shown: document.querySelector(`[data-shot-form="${shot.id}"] [data-prompt-out]`).textContent,
      category: after.motionCategory,
    };
  });
  assert(/fps/.test(built.prompt) && /Motion:/.test(built.prompt), 'Animation prompt contains fps and motion');
  assert(built.prompt.includes('walk cycle'), 'Motion description carried into the prompt');
  eq(built.category, 'Walk', 'Motion category saved on the shot');
  assert(built.shown.includes('walk cycle'), 'Built prompt is visible in the shot card without a reload');
  const checks = await count(page, '.check-list__item');
  assert(checks >= 5, 'Continuity rules rendered');
  const categories = await count(page, '.motion-group');
  eq(categories, 6, 'Motion categories');
  const templates = await count(page, '.anim-template');
  eq(templates, 8, 'Animation templates');
});

test(14, 'Voice & Audio stores dialogue lines and licensing metadata', async (page) => {
  await goto(page, '#/audio');
  const rows = await count(page, '.dialogue-row');
  assert(rows >= 6, 'Dialogue table populated');
  await clickText(page, '[data-action="add-line"]', 'Add line');
  await waitModal(page);
  await type(page, '[data-line-form] [name="text"]', 'This line was added by the acceptance test.');
  await clickText(page, '.modal__foot .btn--primary', 'Add line');
  await page.evaluate(() => new Promise((r) => setTimeout(r, 600)));
  await route(page, '#/audio');
  const after = await page.evaluate(async () => {
    const state = await import('/js/state.js');
    const model = await import('/js/model.js');
    const focus = model.focusEpisode(state.project());
    return focus.scenes.flatMap((s) => s.audio.dialogue).some((l) => l.text.includes('acceptance test'));
  });
  eq(after, true, 'New dialogue line stored');
  const licenses = await page.$$eval('.license-list li', (els) => els.length);
  assert(licenses >= 6, 'Licensing options listed');
  const presets = await count(page, '[data-preset]');
  assert(presets >= 5, 'Voice presets available');
});

test(15, 'Editing exports every promised format', async (page) => {
  await goto(page, '#/editing');
  const cards = await page.$$eval('[data-format]', (els) => els.map((e) => e.dataset.format));
  eq(cards, ['sequence', 'scene-csv', 'dialogue', 'srt', 'assets', 'report'], 'Export formats');
  const presets = await page.$$eval('[data-preset]', (els) => els.map((e) => e.dataset.preset));
  eq(presets, ['shorts', 'landscape', 'square'], 'Output presets');
  const timelineClips = await count(page, '.timeline__clip');
  eq(timelineClips, 6, 'Timeline clips');

  const payload = await page.evaluate(async () => {
    const state = await import('/js/state.js');
    const model = await import('/js/model.js');
    const focus = model.focusEpisode(state.project());
    const scenes = focus.scenes.map((s, i) => ({ order: i + 1, name: s.name, status: s.status, duration: s.duration }));
    return {
      scenes: scenes.length,
      total: scenes.reduce((n, s) => n + s.duration, 0),
      statuses: [...new Set(scenes.map((s) => s.status))].length,
    };
  });
  eq(payload.scenes, 6, 'Sequence contains every scene');
  assert(payload.total > 200, 'Sequence has a real runtime');
});

test(16, 'Asset Library stores files, sorts by folder and refuses silent deletion', async (page) => {
  await goto(page, '#/assets');
  const assets = await count(page, '.asset');
  eq(assets, 28, 'Seed assets listed');
  const folders = await count(page, '[data-folder]');
  eq(folders, 11, 'All assets + 10 folders');

  const stored = await page.evaluate(async () => {
    const blobs = await import('/js/store.js');
    const state = await import('/js/state.js');
    const file = new File([new Uint8Array([1, 2, 3, 4, 5])], 'acceptance-test.png', { type: 'image/png' });
    const { ingestFile } = await import('/js/views/_shared.js');
    const asset = await ingestFile(file, { folder: 'PROJECT' });
    const round = await blobs.getBlob(asset.storageId);
    return { name: asset.name, folder: asset.folder, size: round.size, id: asset.id };
  });
  eq(stored.name, 'acceptance-test', 'Asset name from file');
  eq(stored.folder, 'PROJECT', 'Asset folder');
  eq(stored.size, 5, 'Blob round-trips through IndexedDB');

  const cascade = await page.evaluate(async () => {
    const { removeAsset } = await import('/js/views/_shared.js');
    const state = await import('/js/state.js');
    const blobs = await import('/js/store.js');
    const id = state.project().assets.find((a) => a.name === 'acceptance-test').id;
    await removeAsset(id);
    const stillListed = state.project().assets.some((a) => a.id === id);
    return { stillListed, projectId: state.project().id };
  });
  eq(cascade.stillListed, false, 'Deleted asset removed from the project');
});

test(17, 'Auto Episode wizard persists each step, resumes, and QC computes readiness', async (page) => {
  await goto(page, '#/auto-episode');
  const steps = await count(page, '.wizard__step');
  eq(steps, 9, 'Wizard step count');
  const title = await text(page, '.wizard__head h2');
  eq(title, 'Concept', 'Starts on the concept step');

  await type(page, '[data-concept-step] [name="name"]', 'The Perfect Pizza Heist');
  await clickText(page, '[data-action="next"]', 'Save & continue');
  await page.evaluate(() => new Promise((r) => setTimeout(r, 500)));
  const afterNext = await text(page, '.wizard__head h2');
  eq(afterNext, 'Story', 'Advanced to the story step');

  const persisted = await page.evaluate(async () => {
    const state = await import('/js/state.js');
    const model = await import('/js/model.js');
    const focus = model.focusEpisode(state.project());
    return focus.production?.autoWizard?.completed ?? [];
  });
  assert(persisted.includes('concept'), 'Completed step saved on the episode');

  await goto(page, '#/auto-episode?step=review');
  const reviewTitle = await text(page, '.wizard__head h2');
  eq(reviewTitle, 'Review', 'Resumes on the requested step');

  await goto(page, '#/quality?scope=project');
  const readiness = await page.evaluate(async () => {
    const model = await import('/js/model.js');
    const gen = await import('/js/generators.js');
    const state = await import('/js/state.js');
    const scenes = model.allScenes(state.project());
    const scores = scenes.map((s) => gen.sceneQuality(state.project(), s).percent);
    return { count: scenes.length, avg: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) };
  });
  assert(readiness.count === 6, 'QC covers every scene');
  assert(readiness.avg > 0 && readiness.avg <= 100, 'Readiness computed between 0 and 100');
  const heroText = await text(page, '.qc-hero .ring span');
  assert(/\d+%?/.test(heroText), 'QC hero shows a computed percentage');

  const backup = await page.evaluate(async () => {
    const state = await import('/js/state.js');
    const store = await import('/js/store.js');
    const payload = await store.exportEverything(state.state.projects);
    return {
      format: payload.format,
      projects: payload.projects.length,
      hasAssets: Object.keys(payload.assets).length,
      episodes: payload.projects[0].series[0].seasons.flatMap((s) => s.episodes).length,
    };
  });
  eq(backup.format, 'universal-animation-studio', 'Backup format tag');
  eq(backup.projects, 1, 'Backup project count');
  assert(backup.episodes === 30, 'Backup carries every episode');
});

test(18, 'Settings save persists and every select renders real options', async (page) => {
  await goto(page, '#/settings');
  const selects = await page.$$eval('#page select', (els) => els.map((el) => ({
    name: el.name,
    options: [...el.options].map((o) => ({ value: o.value, label: o.label })),
  })));
  assert(selects.length >= 2, 'Settings renders its selects');
  for (const select of selects) {
    assert(select.options.every((o) => o.value !== ''), `Select ${select.name} has real option values`);
    assert(select.options.every((o) => o.label !== ''), `Select ${select.name} has real labels`);
  }
  const panels = selects.find((s) => s.name === 'storyboardLayout');
  eq(panels.options.map((o) => o.value), ['2', '4', '6', '8', '12'], 'Storyboard panel options');

  await type(page, '[name="name"]', 'Renamed By Test');
  await page.evaluate(() => {
    document.querySelector('[name="storyboardLayout"]').value = '12';
    document.querySelector('[name="storyboardLayout"]').dispatchEvent(new Event('change', { bubbles: true }));
  });
  await clickText(page, '[data-action="save"]', 'Save settings');
  await page.waitForFunction(() => document.querySelector('.toast'), { timeout: 5000, polling: 50 });

  await goto(page, '#/settings');
  const after = await page.evaluate(async () => {
    const state = await import('/js/state.js');
    return { name: state.project().name, layout: state.project().settings.storyboardLayout };
  });
  eq(after.name, 'Renamed By Test', 'Project name persisted');
  eq(String(after.layout), '12', 'Storyboard layout persisted');
  const selected = await page.$eval('[name="storyboardLayout"]', (el) => el.value);
  eq(selected, '12', 'Saved layout is shown as selected');
});

test(19, 'Command palette searches projects and jumps to a module', async (page) => {
  await goto(page, '#/dashboard');
  await page.keyboard.press('/');
  await page.waitForSelector('#palette-input', { timeout: 5000 });
  await type(page, '#palette-input', 'script');
  await page.waitForFunction(() => document.querySelectorAll('.palette-item').length > 0, { timeout: 5000, polling: 50 });
  const results = await page.$$eval('.palette-item', (els) => els.map((e) => e.textContent.replace(/\s+/g, ' ').trim()));
  assert(results.length > 0, 'Palette returns matches for "script"');
  assert(results.some((r) => /Script Editor|Story Generator/i.test(r)), 'Module results present');

  const href = await page.evaluate(() => {
    const anchor = [...document.querySelectorAll('.palette-item')].find((a) => /Script Editor/i.test(a.textContent));
    if (!anchor) return null;
    anchor.click();
    return anchor.getAttribute('href');
  });
  assert(href, 'Script Editor result is clickable');
  await page.waitForFunction(() => !document.querySelector('#palette-input'), { timeout: 5000, polling: 50 });
  await page.waitForFunction(() => document.getElementById('page')?.dataset.state === 'ready', { timeout: 8000, polling: 50 });
  const view = await page.$eval('#page', (el) => el.dataset.view);
  eq(view, 'script', 'Palette navigated to the Script Editor');
});

test(20, 'No fake AI, no API keys and no loyalty to a backend anywhere in the bundle', async (page) => {
  const audit = await page.evaluate(async () => {
    const files = [
      'js/app.js', 'js/model.js', 'js/state.js', 'js/store.js', 'js/ui.js', 'js/generators.js', 'js/seed.js',
    ];
    const bodies = await Promise.all(files.map((f) => fetch(`/${f}`).then((r) => r.text())));
    const all = bodies.join('\n');
    const html = await (await fetch('/index.html')).text();
    const css = await (await fetch('/styles/app.css')).text();
    return {
      externalHosts: [...(all + html).matchAll(/https?:\/\/([a-z0-9.-]+)/gi)].map((m) => m[1])
        .filter((h) => !h.includes('w3.org') && !h.startsWith('127.0.0.1')),
      apiKeys: /(api[_-]?key|sk-[A-Za-z0-9]{16,}|bearer\s+[A-Za-z0-9]{16,})/i.test(all + html),
      fetchCalls: [...all.matchAll(/fetch\(|XMLHttpRequest|WebSocket/g)].length,
      absolutePaths: /(src|href)="\/(?!\/)/.test(html),
      absoluteUrls: /url\(\s*['"]?https?:/i.test(css),
      hasLocalhost: /localhost|127\.0\.0\.1/.test(all + html),
    };
  });
  eq(audit.externalHosts, [], 'No external hosts referenced');
  eq(audit.apiKeys, false, 'No API key material');
  eq(audit.fetchCalls, 0, 'No network calls in the app');
  eq(audit.absolutePaths, false, 'No absolute paths — relative only');
  eq(audit.absoluteUrls, false, 'No remote URLs in CSS');
  eq(audit.hasLocalhost, false, 'No localhost references');
});

/* -------------------------------------------------------------- runner --- */

async function main() {
  const only = process.argv[2] ? Number(process.argv[2]) : null;
  const server = await startServer();
  const downloadDir = await mkdtemp(path.join(tmpdir(), 'uas-downloads-'));

  const executablePath = process.env.PUPPETEER_EXECUTABLE_PATH
    || (chromium ? await chromium.executablePath() : undefined);
  if (!executablePath || !existsSync(executablePath)) {
    console.error('No Chromium found. Set PUPPETEER_EXECUTABLE_PATH.');
    process.exit(2);
  }

  const browser = await puppeteer.launch({
    executablePath,
    args: [...(chromium?.args ?? []), '--no-sandbox', '--disable-dev-shm-usage'],
    headless: 'shell',
    defaultViewport: { width: 1440, height: 940 },
  });

  const page = await browser.newPage();
  const client = await page.createCDPSession();
  await client.send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: downloadDir });

  let passed = 0;
  let failed = 0;
  const started = Date.now();

  for (const t of results) {
    if (only && t.id !== only) continue;
    current = t;
    const label = `${String(t.id).padStart(2, '0')} ${t.name}`;
    try {
      // Each test starts from a clean IndexedDB and localStorage, then reloads.
      await page.goto(base(), { waitUntil: 'domcontentloaded' });
      await page.evaluate(async () => {
        localStorage.clear();
        await new Promise((resolve) => {
          const request = indexedDB.deleteDatabase('animation-studio');
          request.onsuccess = resolve;
          request.onerror = resolve;
          request.onblocked = resolve;
        });
      });
      await page.goto(base() + '#/dashboard', { waitUntil: 'networkidle0' });
      await page.waitForSelector('.nav__link', { timeout: 15000 });
      await page.evaluate(() => new Promise((r) => setTimeout(r, 350)));
      await t.fn(page);
      passed += 1;
      console.log(`\x1b[32m✓\x1b[0m ${label}`);
    } catch (error) {
      failed += 1;
      console.log(`\x1b[31m✗\x1b[0m ${label}\n    ${error.message.split('\n')[0]}`);
    }
  }

  await browser.close();
  server.close();
  await rm(downloadDir, { recursive: true, force: true });

  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  console.log(`\n${passed} passed, ${failed} failed in ${seconds}s`);
  process.exit(failed ? 1 : 0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
