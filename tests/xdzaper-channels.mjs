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
  // Remote players are not available in the test sandbox; validate their URLs, not playback.
  page.on('request', r => new URL(r.url()).hostname === '127.0.0.1' ? r.continue() : r.abort());
  await page.setViewport({width:1440,height:900});
  await page.goto('http://127.0.0.1:4198/', {waitUntil:'networkidle0'});
  assert.equal(await page.$eval('.channel--youtube .channel__top a',a=>a.href),'https://www.youtube.com/@PolishmapperTHEzaperXD');
  assert.equal(await page.$eval('.channel--twitch .channel__top a',a=>a.href),'https://www.twitch.tv/xdzaper');
  const twitch = new URL(await page.$eval('#twitch-screen iframe',f=>f.src));
  assert.equal(twitch.origin,'https://player.twitch.tv');
  assert.equal(twitch.searchParams.get('video'),'v2949949479');
  assert.equal(twitch.searchParams.get('parent'),'127.0.0.1');
  assert.equal(twitch.searchParams.get('autoplay'),'true');
  assert.equal(twitch.searchParams.get('muted'),'true');
  const youtube = new URL(await page.$eval('#youtube-screen iframe',f=>f.src));
  assert.equal(youtube.origin,'https://www.youtube-nocookie.com');
  assert.equal(youtube.pathname,'/embed/qNr_QFSV6SY');
  assert.equal(youtube.searchParams.get('autoplay'),'1');
  assert.equal(youtube.searchParams.get('mute'),'1');
  assert.equal(await page.$eval('.public-chat__frame iframe', f=>f.src), 'https://embed.tlk.io/xdzaper-gaming-community?theme=theme--night');
  assert.equal(await page.$eval('.public-chat__top a', a=>a.href), 'https://tlk.io/xdzaper-gaming-community');
  assert.match(await page.$eval('.public-chat__warning', e=>e.textContent),/publiczny/);
  await page.$eval('#kanaly',e=>e.scrollIntoView());
  await page.screenshot({path:'/tmp/xdzaper-channels-desktop.png'});
  await page.setViewport({width:375,height:812});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
  await page.$eval('#czat',e=>e.scrollIntoView());
  await page.screenshot({path:'/tmp/xdzaper-chat-mobile.png'});
  assert.deepEqual(errors,[]);
  console.log('Adresy filmów, osadzenie publicznego czatu i widok mobilny: OK (bez odtwarzania z sieci)');
} finally { await browser.close(); }
