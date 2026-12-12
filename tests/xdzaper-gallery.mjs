// Run with the XDZAPER gallery served at http://127.0.0.1:4192/.
// Browser dependencies: npm ci --prefix onelove-orchestra.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(new URL('../onelove-orchestra/package.json', import.meta.url));
const puppeteer = require('puppeteer-core');
const chromium = require('@sparticuz/chromium');
const browser = await puppeteer.launch({ args: chromium.args, executablePath: await chromium.executablePath(), headless: true });
try {
  const page = await browser.newPage();
  const errors=[];
  page.on('pageerror', e=>errors.push(e.message));
  page.on('response', response=>{ if (response.status()>=400) errors.push(`${response.status()} ${response.url()}`); });
  await page.setRequestInterception(true);
  page.on('request', r => new URL(r.url()).hostname === '127.0.0.1' ? r.continue() : r.abort());
  await page.setViewport({width:1440,height:900});
  await page.goto(process.env.XDZAPER_URL || 'http://127.0.0.1:4192/',{waitUntil:'networkidle0'});
  assert.equal(await page.$$eval('.card', el=>el.length),10);
  assert.equal(await page.$$eval('.card__download', el=>el.length),10);
  await page.click('[data-view]');
  assert.equal(await page.$eval('.viewer',e=>e.open),true);
  assert.equal(await page.$eval('#viewer-title',e=>e.textContent),'Kosmiczna arkada');
  await page.keyboard.press('ArrowLeft');
  assert.equal(await page.$eval('#viewer-title',e=>e.textContent),'Rytm i energia');
  assert.match(await page.$eval('.viewer__download',e=>e.href), /10-energetyczna-mandala-4k.jpg$/);
  await page.keyboard.press('Escape');
  assert.equal(await page.$eval('.viewer',e=>e.open),false);
  assert.equal(await page.evaluate(()=>document.activeElement.matches('[data-view]')),true);
  await page.setViewport({width:375,height:812,deviceScaleFactor:1});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
  await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
  await page.screenshot({path:'/tmp/xdzaper-gallery-mobile.png'});
  await page.setViewport({width:1440,height:900,deviceScaleFactor:1});
  await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
  await page.screenshot({path:'/tmp/xdzaper-gallery-desktop.png'});
  assert.ok(await page.$eval('.art img',e=>Math.abs(e.getBoundingClientRect().width/e.getBoundingClientRect().height-16/9)<0.02));
  assert.deepEqual(errors,[]);
  console.log('10 grafik, podgląd, nawigacja, pobieranie i układ mobilny OK');
} finally {await browser.close();}
