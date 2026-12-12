// Serve XDZAPER-galeria/ at http://127.0.0.1:4202 first.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(new URL('../onelove-orchestra/package.json', import.meta.url));
const puppeteer = require('puppeteer-core');
const chromium = require('@sparticuz/chromium');
const browser = await puppeteer.launch({args:chromium.args,executablePath:await chromium.executablePath(),headless:true});
try {
  const page = await browser.newPage(); const errors=[];
  page.on('pageerror', e=>errors.push(e.message));
  await page.evaluateOnNewDocument(()=>{ Math.random=()=>0; });
  await page.setRequestInterception(true);
  page.on('request', r => new URL(r.url()).hostname === '127.0.0.1' ? r.continue() : r.abort());
  await page.setViewport({width:1440,height:900});
  await page.goto('http://127.0.0.1:4202/gry.html',{waitUntil:'networkidle0'});
  assert.equal(await page.$$eval('.game-menu__item',e=>e.length),4);
  assert.equal(await page.$$eval('#memory-grid button',e=>e.length),12);
  assert.equal(await page.$('#angry-container iframe'),null);
  // The deterministic shuffle can be reconstructed without peeking at the app's cards.
  const icons=['★','◆','●','♣','▲','♫'];
  const shuffled=[...icons,...icons];
  for(let i=shuffled.length-1;i>0;i--) [shuffled[i],shuffled[0]]=[shuffled[0],shuffled[i]];
  // Verify mismatched cards flip back and reset cancels any pending flip.
  const different=shuffled.findIndex(x=>x!==shuffled[0]);
  await page.click('#memory-grid button:nth-child(1)');
  await page.click(`#memory-grid button:nth-child(${different+1})`);
  assert.equal(await page.$eval('#memory-moves',e=>e.textContent),'1');
  await page.click('#memory-reset');
  assert.equal(await page.$eval('#memory-moves',e=>e.textContent),'0');
  for(const icon of icons){
    const positions=shuffled.flatMap((x,i)=>x===icon?[i+1]:[]);
    await page.click(`#memory-grid button:nth-child(${positions[0]})`);
    await page.click(`#memory-grid button:nth-child(${positions[1]})`);
  }
  assert.equal(await page.$eval('#memory-pairs',e=>e.textContent),'6 / 6');
  assert.equal(await page.$eval('#memory-moves',e=>e.textContent),'6');
  assert.match(await page.$eval('#memory-status',e=>e.textContent),/Brawo/);
  await page.click('[data-game=kolko]');
  assert.equal(await page.$eval('#game-memory',e=>e.hidden),true);
  for(let i=0;i<5;i++){
    const available=await page.$$('#xo-grid button:not(:disabled)');
    if(!available.length) break;
    await available[0].click();
    await new Promise(resolve=>setTimeout(resolve,450));
    const text=await page.$eval('#xo-status',e=>e.textContent);
    if(/wygrywa|wygrywasz|Remis/.test(text)) break;
  }
  assert.match(await page.$eval('#xo-status',e=>e.textContent),/wygrywa|wygrywasz|Remis/);
  await page.click('#xo-reset');
  assert.equal(await page.$$eval('#xo-grid button:not(:disabled)',x=>x.length),9);
  await page.click('[data-game=refleks]');
  await page.click('#reflex-start'); await page.click('#reflex-target'); await page.click('#reflex-target');
  assert.equal(await page.$eval('#reflex-score',e=>e.textContent),'2');
  await page.click('[data-game=angry]');
  assert.equal(await page.$eval('#reflex-target',e=>e.hidden),true);
  assert.equal(await page.$eval('#angry-container iframe',e=>e.src),'https://www.madkidgames.com/full/angry-birds-2');
  assert.equal(await page.$eval('#game-angry a',e=>e.href),'https://www.madkidgames.com/game/angry-birds-2');
  await page.click('[data-game=memory]');
  assert.equal(await page.$('#angry-container iframe'),null);
  await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
  await page.screenshot({path:'/tmp/xdzaper-games-desktop.png'});
  await page.setViewport({width:375,height:812});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.screenshot({path:'/tmp/xdzaper-games-mobile.png'});
  assert.deepEqual(errors,[]);
  console.log('Menu, memory (pełna gra), kółko i krzyżyk, refleks, embed i mobilny: OK');
} finally {await browser.close();}
