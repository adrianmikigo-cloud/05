#!/usr/bin/env node
/**
 * Measure which PNG masters the site actually requests.
 *
 * Loads every route with full scroll (including the scrollable #view container
 * and any other tall panel), records each .png URL the browser asks for, and
 * writes the sorted list to /tmp/measured_png.txt.
 *
 * Usage:
 *   node tools/measure_pages_requests.mjs [baseUrl]
 *
 * Requires puppeteer-core plus a Chromium binary; in this sandbox:
 *   LD_LIBRARY_PATH=/tmp/chrome-libs/lib node tools/measure_pages_requests.mjs http://127.0.0.1:4321
 *
 * Then rebuild the allow-list from the measurement:
 *   python3 tools/build_pages_keep_list.py
 */
import fs from 'node:fs';

const base = (process.argv[2] || 'http://127.0.0.1:4321').replace(/\/$/, '');
const OUT = '/tmp/measured_png.txt';

const ROUTES = [
  '/', '/catalog.html', '/video.html', '/wallpaper.html', '/keyframes/',
  '/heroes/', '/book/', '/book02/', '/anim/demo/',
  '/ANIMATION_TEST/',
  '/ANIMATION_TEST/02-unmapped-bridge/',
  '/ANIMATION_TEST/03-stadion-druga-mapa/',
  '/ANIMATION_TEST/04-nocny-tramwaj-czworka/',
  '/ANIMATION_TEST/05-warszawa-w-swietle/',
  '/universal-website-modifier/',
  '/story-studio/',
  '/story-studio/#/script', '/story-studio/#/scenes', '/story-studio/#/scenes/scene-01',
  '/story-studio/#/characters', '/story-studio/#/storyboard', '/story-studio/#/media',
  '/story-studio/#/audio', '/story-studio/#/timeline', '/story-studio/#/prompts',
  '/story-studio/#/settings', '/story-studio/#/notes',
];

async function main() {
  const { default: puppeteer } = await import('/tmp/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js');
  const browser = await puppeteer.launch({
    executablePath: '/tmp/chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'],
    env: { ...process.env, LD_LIBRARY_PATH: '/tmp/chrome-libs/lib' },
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: 1000 });

  const pngs = new Set();
  page.on('request', (r) => {
    const u = r.url();
    if (/\.png(\?|$)/.test(u) && u.startsWith(base)) pngs.add(u.slice(base.length + 1));
  });

  for (const route of ROUTES) {
    await page.goto(base + route, { waitUntil: 'networkidle2', timeout: 25000 }).catch(() => {});
    await new Promise((r) => setTimeout(r, 1200));
    // scroll every tall, scrollable container — lazy images live in #view too
    const heights = await page.evaluate(() => {
      const out = [];
      document.querySelectorAll('*').forEach((el) => {
        if (el.scrollHeight > el.clientHeight + 80 && el.clientHeight > 200) out.push(el.scrollHeight);
      });
      out.push(document.body.scrollHeight);
      return out;
    });
    for (const h of heights) {
      for (let y = 0; y < h; y += 700) {
        await page.evaluate((v) => {
          const el = document.querySelector('#view');
          if (el) el.scrollTop = v;
          window.scrollTo(0, v);
        }, y);
        await new Promise((r) => setTimeout(r, 180));
      }
    }
    await new Promise((r) => setTimeout(r, 700));
  }

  fs.writeFileSync(OUT, [...pngs].sort().join('\n'));
  console.log(`${ROUTES.length} routes measured, ${pngs.size} PNG files requested`);
  console.log(`written to ${OUT}`);
  await browser.close();
}

main();
