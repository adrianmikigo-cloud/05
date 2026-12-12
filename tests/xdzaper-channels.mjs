// Run with the gallery served at http://127.0.0.1:4198/.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(new URL('../onelove-orchestra/package.json', import.meta.url));
const puppeteer = require('puppeteer-core');
const chromium = require('@sparticuz/chromium');
const browser = await puppeteer.launch({ args: chromium.args, executablePath: await chromium.executablePath(), headless: true });
try {
  const page = await browser.newPage();
  const errors=[]; page.on('pageerror', e=>errors.push(e.message));
  await page.setRequestInterception(true);
  page.on('request', r => new URL(r.url()).hostname === '127.0.0.1' ? r.continue() : r.abort());
  await page.setViewport({width:1440,height:900});
  await page.goto('http://127.0.0.1:4198/', {waitUntil:'networkidle0'});
  assert.equal(await page.$$eval('iframe', frames=>frames.length),0);
  assert.equal(await page.$eval('.channel--youtube a',a=>a.href),'https://www.youtube.com/@PolishmapperTHEzaperXD');
  assert.equal(await page.$eval('.channel--twitch a',a=>a.href),'https://www.twitch.tv/xdzaper');
  await page.click('#twitch-play');
  const twitch = new URL(await page.$eval('#twitch-screen iframe',f=>f.src));
  assert.equal(twitch.origin,'https://player.twitch.tv');
  assert.equal(twitch.searchParams.get('channel'),'xdzaper');
  assert.equal(twitch.searchParams.get('parent'),'127.0.0.1');
  await page.type('#youtube-url','https://www.youtube.com/@PolishmapperTHEzaperXD');
  await page.click('#youtube-form button');
  assert.equal(await page.$eval('#youtube-url',x=>x.getAttribute('aria-invalid')),'true');
  assert.equal(await page.$('#youtube-screen iframe'),null);
  await page.$eval('#youtube-url',x=>x.value='https://youtu.be/abcDEF12_34?t=3');
  await page.click('#youtube-form button');
  assert.match(await page.$eval('#youtube-screen iframe',f=>f.src), /^https:\/\/www\.youtube-nocookie\.com\/embed\/abcDEF12_34\?/);
  await page.setViewport({width:375,height:812});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
  await page.screenshot({path:'/tmp/xdzaper-channels.png'});
  assert.deepEqual(errors,[]);
  console.log('Twitch, YouTube, walidacja adresów i wersja mobilna: OK');
} finally { await browser.close(); }
