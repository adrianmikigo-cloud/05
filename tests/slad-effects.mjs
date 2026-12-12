// Start `python3 -m http.server 4190 -d slad-dzwieku`, then run with Node.
// Browser dependencies are installed with `npm ci --prefix onelove-orchestra`.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(new URL('../onelove-orchestra/package.json', import.meta.url));
const puppeteer = require('puppeteer-core');
const chromium = require('@sparticuz/chromium');
const browser = await puppeteer.launch({ args: chromium.args, executablePath: await chromium.executablePath(), headless: true });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('requestfailed', req => errors.push(`${req.url()}: ${req.failure()?.errorText}`));
  await page.setViewport({ width: 1280, height: 900 });
  await page.goto(process.env.SLAD_URL || 'http://127.0.0.1:4190/', { waitUntil: 'networkidle0' });
  assert.equal(await page.$$eval('[data-effect]', els => els.length), 59);
  assert.deepEqual(await page.$$eval('[data-count-effects]', els => els.map(e => e.textContent)), ['59', '59']);
  assert.deepEqual(await page.$$eval('.effect-pack h3', els => els.map(e => e.textContent)), ['Klasyczne', 'Kosmos', 'Neon i rytm', 'Żywioły', 'Wymiar 3D', 'Żywe struktury', 'Kosmiczne podróże', 'Głębokie 3D']);
  const results = await page.evaluate(async () => {
    const { EXTRA_EFFECTS } = await import('./js/visuals-extra.js?v=1');
    const { ADVANCED_EFFECTS } = await import('./js/visuals-advanced.js?v=1');
    const { SPATIAL_EFFECTS } = await import('./js/visuals-spatial.js?v=1');
    const output = [];
    for (const [key, effect] of Object.entries({ ...EXTRA_EFFECTS, ...ADVANCED_EFFECTS, ...SPATIAL_EFFECTS })) {
      const checks = [];
      for (const [w, h] of [[640, 360], [150, 100]]) {
        const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
        const pen = canvas.getContext('2d', { willReadFrequently: true });
        const frame = { pen, w, h, accent: '#e8b931', secondary: '#2f9e5b', third: '#d94a33', wave: new Uint8Array(2048).fill(128), spectrum: new Uint8Array(1024), dt: 1/60, phase: 0.3, punch: 0, playing: true, time: 1.2, bass: 0, mid: 0, high: 0 };
        const draw = (extra) => { pen.clearRect(0, 0, w, h); pen.save(); effect.draw({ ...frame, ...extra }); pen.restore(); return pen.getImageData(0, 0, w, h).data; };
        const quiet = draw({}), loud = draw({ bass: 0.9, mid: 0.8, high: 0.7, punch: 0.8, spectrum: new Uint8Array(1024).fill(190) });
        let visible = 0, transparent = 0, changed = 0;
        for (let i = 3; i < loud.length; i += 4) { if (loud[i]) visible++; else transparent++; if (loud[i] !== quiet[i]) changed++; }
        checks.push({ visible, transparent, changed });
      }
      output.push({ key, pack: effect.pack, checks });
    }
    return output;
  });
  assert.equal(results.length, 32);
  for (const { key, checks } of results) for (const check of checks) {
    assert.ok(check.visible > 20, `${key} draws visible shapes`);
    assert.ok(check.transparent > 20, `${key} keeps some transparent pixels`);
    assert.ok(check.changed > 20, `${key} responds to audio`);
  }
  // Start audio on the very first click: prewarming and play must not race.
  await page.click('[data-play]');
  await page.waitForFunction(() => window.slad.state.playing, { timeout: 10000 });
  assert.equal(await page.$eval('[data-play]', e => e.getAttribute('aria-label')), 'Wstrzymaj');
  for (const {key} of results) {
    await page.$eval(`[data-effect="${key}"]`, e => e.click());
    assert.equal(await page.evaluate(() => window.slad.state.effect), key);
    assert.equal(await page.$eval(`[data-effect="${key}"]`, e => e.getAttribute('aria-pressed')), 'true');
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  }
  await page.$eval('[data-play]', button => button.click());
  assert.equal(await page.evaluate(() => window.slad.state.playing), false);
  // A canvas click (away from the play control) must toggle once as well.
  await page.$eval('[data-stage]', e => e.scrollIntoView());
  const stage = await (await page.$('[data-stage]')).boundingBox();
  await page.mouse.click(stage.x + 35, stage.y + 100);
  await page.waitForFunction(() => window.slad.state.playing, { timeout: 10000 });
  await page.mouse.click(stage.x + 35, stage.y + 100);
  await page.waitForFunction(() => !window.slad.state.playing);
  // Keyboard navigation still crosses pack boundaries and deep links remain supported.
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.evaluate(() => window.slad.state.effect), 'trail');
  await page.goto((process.env.SLAD_URL || 'http://127.0.0.1:4190/') + '#galaxy', { waitUntil: 'networkidle0' });
  await page.reload({ waitUntil: 'networkidle0' });
  assert.equal(await page.evaluate(() => window.slad.state.effect), 'galaxy');
  await page.setViewport({ width: 375, height: 812 });
  assert.ok(await page.$eval('[data-effect="knot3d"]', e => e.getBoundingClientRect().width > 0));
  assert.deepEqual(errors, []);
  console.log('59 effects in eight packs; 32 additional effects render, react, preserve transparency and support selection/navigation.');
} finally { await browser.close(); }
