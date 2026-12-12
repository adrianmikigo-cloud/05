// Browser integration: start `python3 -m http.server 4190 -d slad-dzwieku`,
// run with Node after `npm ci --prefix onelove-orchestra`; set SLAD_VIDEO to a local video.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const require = createRequire(new URL('../onelove-orchestra/package.json', import.meta.url));
const puppeteer = require('puppeteer-core');
const chromium = require('@sparticuz/chromium');
const dir = await mkdtemp(join(tmpdir(), 'slad-background-'));
const browser = await puppeteer.launch({ args: chromium.args, executablePath: await chromium.executablePath(), headless: true });
try {
  const page = await browser.newPage();
  page.on('console', message => console.log('Browser:', message.text()));
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.evaluateOnNewDocument(() => {
    const originalDraw = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function(source, ...args) {
      if (source instanceof HTMLVideoElement && this.canvas.matches('[data-canvas]')) window.backgroundDraws = (window.backgroundDraws || 0) + 1;
      return originalDraw.call(this, source, ...args);
    };
    const create = document.createElement.bind(document);
    document.createElement = (...args) => {
      const el = create(...args);
      if (args[0] === 'video') window.testVideos = [...(window.testVideos || []), el];
      return el;
    };
    const revoke = URL.revokeObjectURL.bind(URL);
    URL.revokeObjectURL = (url) => { (window.revoked ||= []).push(url); revoke(url); };
  });
  await page.goto(process.env.SLAD_URL || 'http://127.0.0.1:4190/', { waitUntil: 'networkidle0' });
  const video = process.env.SLAD_VIDEO;
  assert.ok(video, 'Set SLAD_VIDEO to a local video supported by Chromium');
  const invalid = join(dir, 'bad.webm'); await writeFile(invalid, 'not a video');
  console.log('Wczytywanie');
  await (await page.$('[data-background-video-file]')).uploadFile(video);
  await page.waitForFunction(() => window.slad.state.background === 'video' && window.testVideos[0].currentTime > 0.15, { timeout: 15000 });
  assert.deepEqual(await page.evaluate(() => ({ muted: testVideos[0].muted, loop: testVideos[0].loop, active: document.querySelector('[data-background="video"]').getAttribute('aria-pressed') })), { muted: true, loop: true, active: 'true' });
  console.log('Film załadowany');
  // Advanced effects must retain the same real video background.
  await page.$eval('[data-effect="jellyfish"]', button => button.click());
  assert.equal(await page.evaluate(() => window.slad.state.effect), 'jellyfish');
  const draws = await page.evaluate(() => window.backgroundDraws || 0);
  await page.waitForFunction(n => window.backgroundDraws > n, {}, draws);
  await page.evaluate(() => { testVideos[0].currentTime = Math.max(0, testVideos[0].duration - 0.2); });
  await page.waitForFunction(() => testVideos[0].currentTime < 1 && !testVideos[0].paused, { timeout: 7000 });
  console.log('Przełączanie pętli');
  await page.click('[data-background-loop]');
  await page.evaluate(() => { testVideos[0].currentTime = Math.max(0, testVideos[0].duration - 0.15); });
  await page.waitForFunction(() => testVideos[0].ended, { timeout: 7000 });
  assert.equal(await page.evaluate(() => testVideos[0].loop), false);
  await page.click('[data-background-loop]');
  await page.waitForFunction(() => !testVideos[0].ended && !testVideos[0].paused);
  console.log('Obsługa błędów');
  // Bad files do not destroy the current background.
  await (await page.$('[data-background-video-file]')).uploadFile(invalid);
  await page.waitForFunction(() => document.querySelector('[data-status]').textContent.includes('Nie udało się wczytać'));
  assert.equal(await page.evaluate(() => window.slad.state.background), 'video');
  // Export captures this canvas; check that it exposes a live video track.
  assert.equal(await page.$eval('[data-canvas]', c => {
    const stream = c.captureStream(15), track = stream.getVideoTracks()[0];
    const live = track?.readyState === 'live'; stream.getTracks().forEach(t => t.stop()); return live;
  }), true);
  console.log('Sprawdzanie obrazu i czyszczenia');
  await (await page.$('[data-background-file]')).uploadFile('onelove-orchestra/public/media/live-02.jpg');
  await page.waitForFunction(() => window.slad.state.background === 'image');
  assert.equal(await page.evaluate(() => testVideos[0].paused), true);
  await page.click('[data-background-clear]');
  assert.equal(await page.evaluate(() => window.slad.state.background), 'transparent');
  assert.ok(await page.evaluate(() => revoked.length >= 3));
  assert.deepEqual(errors, []);
  await page.setViewport({ width: 375, height: 812, deviceScaleFactor: 1 });
  assert.ok(await page.$eval('[data-background-video-pick]', e => e.getBoundingClientRect().width > 0));
  console.log('Ślad dźwięku: real video, looping, errors, image, cleanup and canvas capture OK');
} finally {
  await browser.close(); await rm(dir, { recursive: true, force: true });
}
