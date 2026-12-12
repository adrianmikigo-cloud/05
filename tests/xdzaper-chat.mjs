// Two-tab test against a local protocol-compatible test double (not hack.chat).
// Serve XDZAPER-galeria on http://127.0.0.1:4198 first.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(new URL('../onelove-orchestra/package.json', import.meta.url));
const puppeteer = require('puppeteer-core');
const chromium = require('@sparticuz/chromium');
const { WebSocketServer, WebSocket } = require('ws');
const server = new WebSocketServer({ host: '127.0.0.1', port: 0 });
await new Promise(resolve => server.once('listening',resolve));
const port = server.address().port;
let lastUrl;
server.on('connection', ws => {
  ws.on('message', data => {
    const packet = JSON.parse(data);
    if (packet.cmd === 'session') ws.send(JSON.stringify({cmd:'session',restored:false}));
    if (packet.cmd === 'join') {
      if ([...server.clients].some(c=>c!==ws && c.nick===packet.nick)) {ws.send(JSON.stringify({cmd:'warn',text:'Nickname is already in use'}));return;}
      ws.nick=packet.nick; ws.channel=packet.channel;
      ws.send(JSON.stringify({cmd:'onlineSet', channel:packet.channel, users:[]}));
      // The server also sends a session packet after join; ensure no duplicate join is sent.
      ws.send(JSON.stringify({cmd:'session',restored:false,token:'test'}));
    }
    if (packet.cmd === 'chat') {
      for (const c of server.clients) if (c.readyState === WebSocket.OPEN && c.channel === packet.channel)
        c.send(JSON.stringify({cmd:'chat', channel:packet.channel, nick:ws.nick, text:packet.text}));
    }
  });
});
const browser = await puppeteer.launch({args:chromium.args, executablePath:await chromium.executablePath(), headless:true});
try {
  const createPage = async () => {
    const page=await browser.newPage();
    await page.evaluateOnNewDocument(port => {
      const create = URL.createObjectURL.bind(URL);
      URL.createObjectURL = blob => { window.exportedBlob = blob; return create(blob); };
      document.addEventListener('click', e => { if(e.target.matches('a[download]')) e.preventDefault(); }, true);
      const NativeWS=window.WebSocket;
      window.WebSocket = class extends NativeWS {
        constructor(url) { if (url !== 'wss://hack.chat/chat-ws') throw Error('unexpected gateway'); super(`ws://127.0.0.1:${port}`); }
      };
    },port);
    await page.setRequestInterception(true);
    page.on('request', r=>new URL(r.url()).hostname === '127.0.0.1' ? r.continue() : r.abort());
    await page.goto('http://127.0.0.1:4198/',{waitUntil:'domcontentloaded'});
    return page;
  };
  const [a,b]=await Promise.all([createPage(),createPage()]);
  await a.type('#chat-nick','Ala'); await a.click('#chat-join button');
  await a.waitForFunction(()=>document.querySelector('#chat-status').textContent.includes('Połączono jako Ala'));
  await b.type('#chat-nick','Bob'); await b.click('#chat-join button');
  await b.waitForFunction(()=>document.querySelector('#chat-status').textContent.includes('Połączono jako Bob'));
  assert.equal([...server.clients].filter(c=>c.channel==='xdzaper_gaming_community').length,2);
  await a.type('#chat-text','Czesc <img src=x onerror=alert(1)>'); await a.click('#chat-send [type=submit]');
  await b.waitForFunction(()=>document.querySelector('#chat-messages').textContent.includes('Czesc'));
  assert.equal(await b.$eval('.chat__message p',e=>e.textContent),'Czesc <img src=x onerror=alert(1)>');
  assert.equal(await b.$('.chat__message img'),null);
  assert.equal(await b.$eval('#chat-export',e=>e.disabled),false);
  await b.click('#chat-export');
  assert.match(await b.evaluate(()=>window.exportedBlob.text()),/Ala: Czesc <img src=x onerror=alert\(1\)>/);
  await b.type('#chat-text','Witaj!'); await b.click('#chat-send [type=submit]');
  await a.waitForFunction(()=>document.querySelector('#chat-messages').textContent.includes('Witaj!'));
  await a.type('#chat-text','/ban Bob'); await a.click('#chat-send [type=submit]');
  assert.match(await a.$eval('#chat-status',e=>e.textContent),/nie może zaczynać/);
  await a.click('#chat-leave');
  assert.equal(await a.$eval('#chat-messages',e=>e.querySelectorAll('.chat__message').length),0);
  assert.equal(await a.$eval('#chat-export',e=>e.disabled),true);
  await b.reload({waitUntil:'domcontentloaded'});
  assert.equal(await b.$eval('#chat-messages',e=>e.querySelectorAll('.chat__message').length),0);
  await b.setViewport({width:375,height:812});
  assert.equal(await b.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  console.log('Dwie karty, komunikacja, oczyszczanie, blokada komend i XSS: OK (lokalny serwer testowy)');
} finally {await browser.close(); await new Promise(resolve=>server.close(resolve));}
