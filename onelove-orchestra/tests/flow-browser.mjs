// Browser smoke test against a built site served on FLOW_TEST_URL.
// Example: FLOW_TEST_URL=http://127.0.0.1:4173/flow/ node tests/flow-browser.mjs
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
const browser=await puppeteer.launch({args:chromium.args,executablePath:process.env.CHROMIUM_PATH || await chromium.executablePath(),headless:true});
try {
 const page=await browser.newPage(); const errors=[]; page.on('pageerror',e=>errors.push(e.message));
 await page.setViewport({width:1440,height:1000});
 await page.goto(process.env.FLOW_TEST_URL || 'http://127.0.0.1:4173/flow/',{waitUntil:'networkidle0'});
 await page.waitForFunction(()=>Number(document.querySelector('#total-count').textContent)>0);
 const initial=Number(await page.$eval('#total-count',el=>el.textContent));
 await page.click('[data-type="audio"]'); assert.equal(await page.$eval('#empty',el=>el.hidden),false);
 // Generate a valid WAV and WebM locally, add them through the file input.
 const generated=await page.evaluate(async()=>{
  const rate=8000, count=Math.floor(rate/3), buf=new ArrayBuffer(44+count*2),v=new DataView(buf);
  const s=(o,t)=>[...t].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0)));
  s(0,'RIFF');v.setUint32(4,36+count*2,true);s(8,'WAVE');s(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);s(36,'data');v.setUint32(40,count*2,true);
  for(let i=0;i<count;i++)v.setInt16(44+i*2,Math.sin(i*2*Math.PI*440/rate)*3000,true);
  const canvas=document.createElement('canvas');canvas.width=160;canvas.height=120;const ctx=canvas.getContext('2d');ctx.fillStyle='red';ctx.fillRect(0,0,160,120);
  const stream=canvas.captureStream(10), recorder=new MediaRecorder(stream,{mimeType:'video/webm'}),chunks=[];
  recorder.ondataavailable=e=>chunks.push(e.data);recorder.start();await new Promise(r=>setTimeout(r,400));recorder.stop();await new Promise(r=>recorder.onstop=r);stream.getTracks().forEach(t=>t.stop());
  const files=new DataTransfer();files.items.add(new File([buf],'test-dzwiek.wav',{type:'audio/wav'}));files.items.add(new File(chunks,'test-film.webm',{type:'video/webm'}));
  const input=document.querySelector('#file-input');input.files=files.files;input.dispatchEvent(new Event('change',{bubbles:true}));return {video:chunks.reduce((sum,b)=>sum+b.size,0)};
 });
 assert.ok(generated.video>0);assert.equal(Number(await page.$eval('#total-count',el=>el.textContent)),initial+2);
 await page.click('[data-type="audio"]');await page.click('.media-thumb');await page.waitForSelector('#viewer-stage audio');
 await page.waitForFunction(()=>document.querySelector('#viewer-stage audio')?.readyState>=1);assert.equal(await page.$eval('#viewer-title',el=>el.textContent),'test-dzwiek.wav');
 await page.click('#viewer-close');await page.click('[data-type="video"]');await page.click('.media-thumb');await page.waitForSelector('#viewer-stage video');
 await page.waitForFunction(()=>document.querySelector('#viewer-stage video')?.readyState>=1);assert.equal(await page.$eval('#viewer-title',el=>el.textContent),'test-film.webm');
 await page.click('#viewer-close');await page.click('#clear-local');assert.equal(Number(await page.$eval('#total-count',el=>el.textContent)),initial);
 await page.click('[data-type="image"]');await page.click('.media-thumb');const first=await page.$eval('#viewer-title',el=>el.textContent);await page.click('#viewer-next');assert.notEqual(await page.$eval('#viewer-title',el=>el.textContent),first);await page.keyboard.press('Escape');
 await page.setViewport({width:390,height:844,isMobile:true,hasTouch:true});await page.reload({waitUntil:'networkidle0'});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);await page.click('[data-mobile-type="image"]');await page.click('.media-thumb');assert.equal(await page.$eval('#viewer',el=>el.open),true);
 assert.deepEqual(errors,[]);console.log('flow browser: real WAV/WebM loading, controls, filters, viewer, local removal, mobile OK');
} finally {await browser.close();}
