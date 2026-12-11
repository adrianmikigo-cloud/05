#!/usr/bin/env node
// Renders the One Love Orchestra promo graphics.
//
// Every graphic is a real composition — the band's own photographs from the
// gallery, cut together with the site's logo, type and colours. Nothing here is
// AI-generated imagery.
//
//   node scripts/promos.mjs           # render everything to promos/
//   node scripts/promos.mjs --serve   # also keep a preview server on :8099
//
// Chromium comes from @sparticuz/chromium (dev dependency), the same pair the
// QA scripts use.

import { mkdir, writeFile, readFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outArg = process.argv.indexOf('--out');
const outDir = outArg > -1 ? resolve(root, process.argv[outArg + 1]) : join(root, 'promos');
const asset = (p) => join(root, p);
const font = async (p) => (await readFile(asset(p))).toString('base64');

/** Photographs are inlined so the rendered page has no file:// dependencies. */
const rawPhoto = async (p) => `data:image/jpeg;base64,${(await readFile(asset(p))).toString('base64')}`;
const PHOTOS = {};
for (const name of [
  'public/media/hero-real.jpg',
  'public/media/og-real.jpg',
  'public/media/live-01.jpg',
  'public/media/live-02.jpg',
  'public/media/live-03.jpg',
  'public/media/real/live-green-room.jpg',
  'public/media/real/live-lineup.jpg',
  'public/media/real/live-spotlight.jpg',
  'public/media/real/live-crowd.jpg',
]) {
  PHOTOS[name] = await rawPhoto(name);
}
const pic = (name) => PHOTOS[name];

/* ------------------------------------------------------------------ logo ---
   The badge is the site's own mark: a circle with a four-point "one love"
   cross. The wordmark is Anton + wide-tracked gold caps, like the header. */

const badge = (size, color = 'var(--gold)') => `
<svg viewBox="0 0 32 32" width="${size}" height="${size}" aria-hidden="true">
  <g transform="translate(16 16) rotate(45) translate(-16 -16)">
    <circle cx="16" cy="16" r="11.6" fill="none" stroke="${color}" stroke-width="1.5" />
    <path d="M16 4.6c1.6 3.9 1.6 7.4 0 11.4M16 27.4c-1.6-3.9-1.6-7.4 0-11.4M4.6 16c3.9-1.6 7.4-1.6 11.4 0M27.4 16c-3.9 1.6-7.4 1.6-11.4 0"
          stroke="${color}" stroke-width="1.7" stroke-linecap="round" fill="none" />
    <path d="M16 5.2 20.6 9.6 16 14 11.4 9.6ZM16 26.8 20.6 22.4 16 18 11.4 22.4Z" fill="${color}" opacity=".9" />
    <path d="M5.2 16 9.6 11.4 14 16 9.6 20.6ZM26.8 16 22.4 11.4 18 16 22.4 20.6Z" fill="${color}" opacity=".55" />
  </g>
</svg>`;

const wordmark = (scale = 1) => `
<div class="wordmark" style="--s:${scale}">
  <span class="wordmark__badge">${badge(26 * scale)}</span>
  <span class="wordmark__text">
    <strong>ONE LOVE</strong>
    <span>ORCHESTRA</span>
  </span>
</div>`;

const BAND = {
  city: 'London',
  founded: 2010,
  tagline: 'Bob Marley & The Wailers tribute',
  email: 'soundflower@hotmail.co.uk',
  show: { date: '26 JUN 2027', title: 'Rum & Reggae Fest', place: 'Colwick Park · Nottingham' },
};

const baseStyles = () => `
@font-face { font-family: 'Anton'; src: url(data:font/woff2;base64,${FONTS.anton}) format('woff2'); font-weight: 400; }
@font-face { font-family: 'Archivo'; src: url(data:font/woff2;base64,${FONTS.archivo400}) format('woff2'); font-weight: 400; }
@font-face { font-family: 'Archivo'; src: url(data:font/woff2;base64,${FONTS.archivo600}) format('woff2'); font-weight: 600; }
@font-face { font-family: 'Fraunces'; src: url(data:font/woff2;base64,${FONTS.fraunces}) format('woff2'); font-style: italic; font-weight: 100 900; }

:root {
  --ink: #0b0a08;
  --ink-2: #12110d;
  --bone: #efe7d6;
  --gold: #e8b931;
  --gold-soft: #f6d77a;
  --green: #2f9e5b;
  --red: #d94a33;
  --display: 'Anton', 'Arial Narrow', sans-serif;
  --ui: 'Archivo', Arial, sans-serif;
  --serif: 'Fraunces', Georgia, serif;
}

* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { background: var(--ink); }
body { margin: 0; -webkit-font-smoothing: antialiased; color: var(--bone); }
.frame { position: relative; overflow: hidden; background: var(--ink); }
.photo { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }

/* reggae spine — the same 7px tricolour stripe the site uses */
.spine { position: absolute; left: 0; top: 0; bottom: 0; width: 10px; display: flex; flex-direction: column; z-index: 6; }
.spine i { flex: 1; }
.spine i:nth-child(1) { background: var(--red); }
.spine i:nth-child(2) { background: var(--gold); }
.spine i:nth-child(3) { background: var(--green); }

.wordmark { display: flex; align-items: center; gap: calc(12px * var(--s)); }
.wordmark__badge { display: grid; place-items: center; }
.wordmark__text { display: flex; flex-direction: column; line-height: 1; }
.wordmark__text strong {
  font-family: var(--display); font-weight: 400;
  font-size: calc(21px * var(--s)); letter-spacing: 0.04em; color: var(--bone);
}
.wordmark__text span {
  font-family: var(--ui); font-size: calc(9.5px * var(--s)); letter-spacing: 0.46em;
  color: var(--gold); margin-top: calc(4px * var(--s)); padding-left: 1px;
}

.kicker {
  font-family: var(--ui); font-size: 13px; letter-spacing: 0.32em; text-transform: uppercase;
  color: var(--gold); display: flex; align-items: center; gap: 12px;
}
.kicker::before { content: ''; width: 7px; height: 7px; border-radius: 50%; background: var(--green); box-shadow: 0 0 0 4px rgba(47,158,91,.18); }

.display { font-family: var(--display); font-weight: 400; text-transform: uppercase; line-height: 0.86; letter-spacing: 0.005em; }
.serif { font-family: var(--serif); font-style: italic; font-weight: 500; }
.mono { font-family: var(--ui); letter-spacing: 0.24em; text-transform: uppercase; }

.contact { font-family: var(--ui); font-size: 15px; letter-spacing: 0.06em; color: rgba(239,231,214,.82); }
.contact b { color: var(--gold); font-weight: 600; }
`;

/* -------------------------------------------------------------- 01 · poster
   1080 × 1350 — portrait feed. Full-bleed real photo, headline over it. */

const poster = () => `
<div class="frame" style="width:1080px;height:1350px">
  <img class="photo" src="${pic('public/media/real/live-green-room.jpg')}" style="object-position: 52% 38%">
  <div style="position:absolute;inset:0;background:
      linear-gradient(180deg, rgba(11,10,8,.92) 0%, rgba(11,10,8,.25) 26%, rgba(11,10,8,.1) 48%, rgba(11,10,8,.86) 78%, rgba(11,10,8,.97) 100%),
      linear-gradient(92deg, rgba(11,10,8,.78) 0%, rgba(11,10,8,.06) 62%)"></div>
  <div class="spine"><i></i><i></i><i></i></div>

  <div style="position:absolute;left:64px;top:56px">${wordmark(1.5)}</div>
  <div class="mono" style="position:absolute;right:64px;top:74px;font-size:13px;color:rgba(239,231,214,.62);text-align:right;line-height:2">
    London · est. 2010<br>roots · rock · reggae
  </div>

  <div style="position:absolute;left:64px;right:64px;bottom:74px">
    <div class="kicker" style="margin-bottom:26px">${BAND.tagline}</div>
    <h1 class="display" style="font-size:186px;letter-spacing:-0.005em">
      <span style="display:block">ONE</span>
      <span style="display:block;color:var(--gold)">LOVE</span>
    </h1>
    <div class="serif" style="font-size:58px;line-height:1;margin:6px 0 34px;color:var(--bone)">orchestra</div>

    <div style="display:flex;gap:14px;margin-bottom:44px">
      <span class="mono" style="font-size:12px;color:var(--bone);border:1px solid rgba(239,231,214,.28);border-radius:999px;padding:11px 18px">11-piece band</span>
      <span class="mono" style="font-size:12px;color:var(--bone);border:1px solid rgba(239,231,214,.28);border-radius:999px;padding:11px 18px">136 songs</span>
      <span class="mono" style="font-size:12px;color:var(--ink);background:var(--gold);border-radius:999px;padding:11px 18px">Booking 2027</span>
    </div>

    <div style="height:1px;background:rgba(239,231,214,.2);margin-bottom:22px"></div>
    <div style="display:flex;justify-content:space-between;align-items:flex-end">
      <div class="contact"><b>${BAND.email}</b><br>+44 757 058 9781</div>
      <div class="contact" style="text-align:right">onedrop · one heartbeat<br>London · UK · Europe</div>
    </div>
  </div>
</div>`;

/* --------------------------------------------------------------- 02 · next
   1080 × 1350 — next show card. Big date, tight type, photo behind. */

const nextShow = () => `
<div class="frame" style="width:1080px;height:1350px;background:#0e0d0a">
  <img class="photo" src="${pic('public/media/hero-real.jpg')}" style="object-position: 60% 45%">
  <div style="position:absolute;inset:0;background:
      linear-gradient(180deg, rgba(11,10,8,.9) 0%, rgba(11,10,8,.3) 30%, rgba(11,10,8,.35) 46%, rgba(11,10,8,.94) 72%, #0b0a08 100%)"></div>
  <div class="spine"><i></i><i></i><i></i></div>

  <div style="position:absolute;left:64px;top:56px">${wordmark(1.4)}</div>
  <div class="kicker" style="position:absolute;left:64px;top:210px">Next show</div>

  <div style="position:absolute;left:64px;right:64px;bottom:96px">
    <div style="display:flex;align-items:flex-end;gap:26px;margin-bottom:26px">
      <div class="display" style="font-size:250px;color:var(--gold);line-height:.78">26</div>
      <div style="padding-bottom:10px">
        <div class="display" style="font-size:76px;color:var(--bone)">JUN</div>
        <div class="display" style="font-size:76px;color:rgba(239,231,214,.5)">2027</div>
      </div>
    </div>
    <h2 class="display" style="font-size:92px;letter-spacing:0;margin-bottom:16px">Rum &amp; Reggae<br>Fest</h2>
    <div class="serif" style="font-size:40px;color:var(--gold-soft);margin-bottom:38px">Colwick Park · Nottingham</div>
    <div style="display:flex;gap:12px;flex-wrap:wrap">
      <span class="mono" style="font-size:12px;padding:12px 18px;border-radius:999px;background:var(--gold);color:var(--ink)">Tickets on Bandsintown</span>
      <span class="mono" style="font-size:12px;padding:12px 18px;border-radius:999px;border:1px solid rgba(239,231,214,.3)">Two stages · big vibes</span>
    </div>
  </div>
</div>`;

/* --------------------------------------------------------- 03 · square tile
   1080 × 1080 — the "faces, horns & gold light" tile. */

const square = () => `
<div class="frame" style="width:1080px;height:1080px">
  <img class="photo" src="${pic('public/media/real/live-lineup.jpg')}" style="object-position: 55% 40%">
  <div style="position:absolute;inset:0;background:
      linear-gradient(180deg, rgba(11,10,8,.85) 0%, rgba(11,10,8,.12) 34%, rgba(11,10,8,.18) 52%, rgba(11,10,8,.92) 88%)"></div>
  <div class="spine"><i></i><i></i><i></i></div>

  <div style="position:absolute;left:56px;top:48px">${wordmark(1.25)}</div>
  <div style="position:absolute;right:56px;top:56px" class="mono" style="font-size:12px;color:rgba(239,231,214,.6)">19 · live</div>

  <div style="position:absolute;left:56px;right:56px;bottom:62px">
    <h2 class="display" style="font-size:118px;line-height:.85">
      Faces, horns<br>&amp; <span style="font-family:var(--serif);font-style:italic;text-transform:none;font-size:104px;color:var(--gold)">gold light</span>
    </h2>
    <div class="contact" style="margin-top:26px;font-size:14px">A look that showcases diversity. A sound that echoes unifying cultures.</div>
  </div>
</div>`;

/* ---------------------------------------------------------- 04 · story/OG
   1200 × 630 — link preview / wide banner. */

const banner = () => `
<div class="frame" style="width:1200px;height:630px;background:#0e0d0a">
  <div style="position:absolute;inset:0;display:flex">
    <div style="position:relative;width:52%;overflow:hidden">
      <img class="photo" src="${pic('public/media/real/live-spotlight.jpg')}" style="object-position: 45% 40%">
      <div style="position:absolute;inset:0;background:linear-gradient(90deg, rgba(11,10,8,.35) 0%, rgba(11,10,8,0) 45%, #0e0d0a 100%)"></div>
    </div>
    <div style="position:relative;width:48%;background:
        radial-gradient(120% 90% at 100% 0%, rgba(232,185,49,.16) 0%, rgba(14,13,10,0) 62%),
        radial-gradient(90% 80% at 0% 100%, rgba(47,158,91,.14) 0%, rgba(14,13,10,0) 60%)"></div>
  </div>
  <div class="spine"><i></i><i></i><i></i></div>

  <div style="position:absolute;left:52px;bottom:44px">${wordmark(1.15)}</div>
  <div style="position:absolute;right:56px;top:96px;width:505px">
    <div class="kicker" style="font-size:11px;margin-bottom:18px">${BAND.tagline}</div>
    <h2 class="display" style="font-size:96px;line-height:.84">
      <span style="display:block">ONE LOVE</span>
      <span style="display:block;font-family:var(--serif);font-style:italic;text-transform:none;font-size:74px;color:var(--gold)">orchestra</span>
    </h2>
    <div class="contact" style="font-size:14px;margin-top:22px;line-height:1.6">
      Four voices, two horns, one heartbeat.<br>
      <b>${BAND.email}</b>
    </div>
  </div>
</div>`;

/* ----------------------------------------------------- 05 · story vertical
   1080 × 1920 — Instagram/Facebook story with a clear safe area. */

const story = () => `
<div class="frame" style="width:1080px;height:1920px">
  <img class="photo" src="${pic('public/media/real/live-crowd.jpg')}" style="object-position: 50% 42%">
  <div style="position:absolute;inset:0;background:
      linear-gradient(180deg, rgba(11,10,8,.9) 0%, rgba(11,10,8,.22) 22%, rgba(11,10,8,.12) 46%, rgba(11,10,8,.7) 62%, rgba(11,10,8,.97) 78%, #0b0a08 100%)"></div>
  <div class="spine"><i></i><i></i><i></i></div>

  <div style="position:absolute;left:72px;top:120px">${wordmark(1.6)}</div>
  <div class="kicker" style="position:absolute;left:72px;top:270px;font-size:14px">London · est. 2010</div>

  <div style="position:absolute;left:96px;right:72px;bottom:300px;z-index:7">
    <h2 class="display" style="font-size:150px;line-height:.84">
      <span style="display:block">ONE</span>
      <span style="display:block;color:var(--gold)">LOVE</span>
      <span style="display:block;-webkit-text-stroke:2px rgba(239,231,214,.55);color:transparent">LIVE</span>
    </h2>
    <div class="serif" style="font-size:44px;color:var(--gold-soft);margin-top:30px">the Marley songbook, played not mimed</div>
    <div class="contact" style="margin-top:34px;font-size:17px">Full 11-piece · 136 songs · UK &amp; Europe<br><b>${BAND.email}</b></div>
  </div>
</div>`;

/* -------------------------------------------------------------- 06 · gigs
   1080 × 1350 — announcement of the 2026/27 dates. */

const gigs = () => `
<div class="frame" style="width:1080px;height:1350px;background:#0b0a08">
  <div style="position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;padding:0 0 0 0">
    <img class="photo" src="${pic('public/media/live-01.jpg')}" style="object-position: 50% 35%;opacity:.5">
  </div>
  <div style="position:absolute;inset:0;background:
      linear-gradient(180deg, rgba(11,10,8,.94) 0%, rgba(11,10,8,.62) 42%, rgba(11,10,8,.9) 100%)"></div>
  <div class="spine"><i></i><i></i><i></i></div>

  <div style="position:absolute;left:64px;top:56px">${wordmark(1.45)}</div>
  <div class="kicker" style="position:absolute;left:64px;top:206px">On the road</div>

  <div style="position:absolute;left:0;right:0;top:290px">
    ${[
      ['26 JUN 2027', 'Rum & Reggae Fest', 'Nottingham'],
      ['18 JUL 2026', 'Prospect Building', 'Bristol'],
      ['25 JUL 2026', 'Project House', 'Leeds'],
      ['07 NOV 2026', 'Soul Mama Stratford', 'London'],
    ]
      .map(
        ([d, t, c], i) => `
      <div style="display:flex;align-items:baseline;gap:22px;padding:26px 64px;border-top:${i === 0 ? '1px solid rgba(239,231,214,.18)' : '1px solid rgba(239,231,214,.08)'};${i === 0 ? 'background:linear-gradient(90deg, rgba(232,185,49,.12), rgba(232,185,49,0))' : ''}">
        <span class="mono" style="font-size:12px;color:${i === 0 ? 'var(--ink)' : 'var(--gold)'};${i === 0 ? 'background:var(--gold);padding:7px 10px;border-radius:2px' : ''}">${d}</span>
        <span class="display" style="font-size:38px;text-transform:uppercase;flex:1">${t}</span>
        <span class="contact" style="font-size:14px">${c}</span>
      </div>`,
      )
      .join('')}
  </div>

  <div style="position:absolute;left:64px;right:64px;bottom:64px;display:flex;justify-content:space-between;align-items:flex-end">
    <div class="contact"><b>${BAND.email}</b><br>+44 757 058 9781</div>
    <div class="mono" style="font-size:11px;color:rgba(239,231,214,.55);text-align:right">Confirm dates with<br>the venue before travel</div>
  </div>
</div>`;

/* ---------------------------------------------------------- 07 · quote tile
   1080 × 1080 — press quote over a real photo. */

const quote = () => `
<div class="frame" style="width:1080px;height:1080px">
  <img class="photo" src="${pic('public/media/live-02.jpg')}" style="object-position: 50% 45%;filter:saturate(1.05)">
  <div style="position:absolute;inset:0;background:linear-gradient(160deg, rgba(11,10,8,.9) 0%, rgba(11,10,8,.55) 48%, rgba(11,10,8,.94) 100%)"></div>
  <div class="spine"><i></i><i></i><i></i></div>

  <div style="position:absolute;left:56px;top:48px">${wordmark(1.2)}</div>

  <div style="position:absolute;left:56px;right:56px;top:300px">
    <div style="font-family:var(--serif);font-style:italic;font-size:170px;line-height:.6;color:var(--gold);opacity:.5;height:90px">“</div>
    <p class="serif" style="font-size:62px;line-height:1.12;color:var(--bone)">Their music creates an atmosphere that evokes an electric yet spiritual vibe.</p>
    <div class="mono" style="font-size:12px;color:var(--gold);margin-top:34px">— about the band</div>
  </div>

  <div style="position:absolute;left:56px;right:56px;bottom:56px;height:1px;background:rgba(239,231,214,.22)"></div>
  <div style="position:absolute;left:56px;bottom:24px" class="contact">One Love Orchestra · London</div>
  <div style="position:absolute;right:56px;bottom:24px" class="mono" style="font-size:11px;color:rgba(239,231,214,.55)">11 pieces · 4 voices · 2 horns</div>
</div>`;

/* ------------------------------------------------------------- 08 · logo
   1080 × 1080 — clean lockup on the brand ink, for print + profile use. */

const lockup = () => `
<div class="frame" style="width:1080px;height:1080px;background:radial-gradient(120% 110% at 50% 0%, #17150f 0%, #0b0a08 62%)">
  <div style="position:absolute;inset:34px;border:1px solid rgba(239,231,214,.12)"></div>
  <div class="spine"><i></i><i></i><i></i></div>
  <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px">
    ${badge(96)}
    <div style="text-align:center">
      <div class="display" style="font-size:158px;line-height:.9">ONE LOVE</div>
      <div class="mono" style="font-size:34px;letter-spacing:.52em;color:var(--gold);margin-top:22px;padding-left:18px">ORCHESTRA</div>
    </div>
    <div class="serif" style="font-size:40px;color:rgba(239,231,214,.72)">Bob Marley &amp; The Wailers tribute</div>
    <div class="mono" style="font-size:13px;letter-spacing:.3em;color:rgba(239,231,214,.45)">LONDON · EST. 2010 · UK &amp; EUROPE</div>
  </div>
</div>`;

/* ------------------------------------------------------- 09 · poster / live
   1080 × 1350 — the "tour poster" cut: hard type, poster grid, real faces. */

const livePoster = () => `
<div class="frame" style="width:1080px;height:1350px">
  <img class="photo" src="${pic('public/media/hero-real.jpg')}" style="object-position: 62% 34%">
  <div style="position:absolute;inset:0;background:
      linear-gradient(180deg, rgba(11,10,8,.95) 0%, rgba(11,10,8,.12) 30%, rgba(11,10,8,.22) 50%, rgba(11,10,8,.95) 82%),
      radial-gradient(70% 60% at 80% 10%, rgba(232,185,49,.22), rgba(11,10,8,0) 70%)"></div>
  <div class="spine"><i></i><i></i><i></i></div>

  <div class="mono" style="position:absolute;left:64px;top:60px;font-size:11px;letter-spacing:.42em;color:rgba(239,231,214,.6)">
    London · 2010 — 2026
  </div>
  <div style="position:absolute;right:64px;top:46px">${badge(52)}</div>

  <div style="position:absolute;left:64px;right:64px;top:250px">
    <h1 class="display" style="font-size:212px;line-height:.8;letter-spacing:-.006em">
      <span style="display:block">LIVE</span>
      <span style="display:block;-webkit-text-stroke:2px rgba(239,231,214,.62);color:transparent">ROOTS</span>
      <span style="display:block;color:var(--gold)">REGGAE</span>
    </h1>
  </div>

  <div style="position:absolute;left:64px;right:64px;bottom:64px">
    <div style="display:flex;align-items:flex-end;justify-content:space-between;gap:24px;border-bottom:1px solid rgba(239,231,214,.22);padding-bottom:22px;margin-bottom:22px">
      <div class="serif" style="font-size:52px;line-height:1.05;max-width:600px">the Marley songbook, played not mimed</div>
      <div class="display" style="font-size:96px;color:var(--gold);line-height:.8">’26</div>
    </div>
    <div style="display:flex;justify-content:space-between;align-items:flex-end">
      <div class="contact"><b>${BAND.email}</b><br>+44 757 058 9781</div>
      <div class="mono" style="font-size:11px;color:rgba(239,231,214,.6);text-align:right;letter-spacing:.2em">11-piece · 136 songs<br>UK · Europe</div>
    </div>
  </div>
</div>`;

/* --------------------------------------------------------- 10 · line-up card
   1080 × 1350 — who is on stage. Names in a poster grid. */

const lineup = () => `
<div class="frame" style="width:1080px;height:1350px;background:#0b0a08">
  <img class="photo" src="${pic('public/media/real/live-lineup.jpg')}" style="object-position: 50% 30%;opacity:.42">
  <div style="position:absolute;inset:0;background:
      linear-gradient(180deg, rgba(11,10,8,.92) 0%, rgba(11,10,8,.72) 34%, rgba(11,10,8,.86) 68%, #0b0a08 100%)"></div>
  <div class="spine"><i></i><i></i><i></i></div>

  <div style="position:absolute;left:64px;top:56px">${wordmark(1.4)}</div>
  <div class="kicker" style="position:absolute;left:64px;top:212px">On stage</div>
  <h2 class="display" style="position:absolute;left:64px;top:252px;font-size:118px;line-height:.82">
    eleven<br><span style="color:var(--gold)">pieces</span>
  </h2>

  <div style="position:absolute;left:64px;right:64px;top:560px;display:grid;grid-template-columns:1fr 1fr;gap:0 28px">
    ${[
      ['Lead vocal', 'Tanni Browne'],
      ['Lead vocal', 'Oli Greety'],
      ['Founder · Lead guitar', 'Marcin Bobkowski'],
      ['Bass', 'Errol Dunn'],
      ['Drums', 'Gabbi Dan Souljah'],
      ['Keys', 'Anders Grys'],
      ['Keys', 'Roberto Vianello'],
      ['Backing vocals', 'Nana Genesis'],
      ['Backing vocals', 'Mitsy June'],
      ['Backing vocals', 'Audrey Litchmore'],
      ['Trumpet', 'Gareth John'],
      ['Saxophone', 'Richard Harding'],
    ]
      .map(
        ([role, name], i) => `
      <div style="display:flex;flex-direction:column;gap:3px;padding:13px 0;border-top:1px solid rgba(239,231,214,${i < 2 ? '.2' : '.09'})">
        <span class="mono" style="font-size:9.5px;color:var(--gold);letter-spacing:.24em">${role}</span>
        <span style="font-family:var(--ui);font-weight:600;font-size:19px;letter-spacing:-.005em">${name}</span>
      </div>`,
      )
      .join('')}
  </div>

  <div style="position:absolute;left:64px;right:64px;top:1080px;display:flex;align-items:baseline;justify-content:space-between;gap:20px;border-top:1px solid rgba(239,231,214,.2);padding-top:22px">
    <div class="serif" style="font-size:38px;line-height:1.1;color:var(--bone)">
      Four voices, two horns,<br><span style="color:var(--gold)">one heartbeat.</span>
    </div>
    <div class="mono" style="font-size:10px;color:rgba(239,231,214,.5);letter-spacing:.22em;text-align:right;line-height:1.9">
      9-piece without brass<br>also available
    </div>
  </div>
  <div style="position:absolute;left:64px;right:64px;bottom:42px;display:flex;justify-content:space-between;align-items:flex-end">
    <div class="contact"><b>${BAND.email}</b> · +44 757 058 9781</div>
    <div class="mono" style="font-size:10px;color:rgba(239,231,214,.45);letter-spacing:.22em">oneloveorchestra.com</div>
  </div>
</div>`;

/* ------------------------------------------------------ 11 · setlist poster
   1080 × 1350 — a wall of titles from the 136-song repertoire. */

const SETLIST_PICK = [
  'One Love',
  'Buffalo Soldier',
  'Could You Be Loved',
  'No Woman No Cry',
  'Redemption Song',
  'Stir It Up',
  'Three Little Birds',
  'Is This Love',
  'Jamming',
  'Get Up, Stand Up',
  'Exodus',
  'Simmer Down',
  'Waiting In Vain',
  'Positive Vibration',
  'Roots, Rock, Reggae',
  'The Heathen',
  'Sun Is Shining',
  'Small Axe',
  'Lively Up Yourself',
  'Natty Dread',
  'Iron Lion Zion',
  'Kaya',
  'Soul Rebel',
  'Punky Reggae Party',
];

const setlist = () => `
<div class="frame" style="width:1080px;height:1350px;background:
    radial-gradient(90% 70% at 12% 0%, rgba(217,74,51,.18) 0%, rgba(11,10,8,0) 58%),
    radial-gradient(90% 80% at 100% 100%, rgba(47,158,91,.16) 0%, rgba(11,10,8,0) 60%),
    #0b0a08">
  <img class="photo" src="${pic('public/media/real/live-green-room.jpg')}" style="object-position:50% 45%;opacity:.16">
  <div class="spine"><i></i><i></i><i></i></div>

  <div style="position:absolute;left:64px;top:56px">${wordmark(1.35)}</div>
  <div class="kicker" style="position:absolute;left:64px;top:206px">The repertoire</div>

  <div style="position:absolute;left:64px;right:64px;top:250px;display:flex;align-items:flex-end;gap:26px">
    <h2 class="display" style="font-size:170px;line-height:.8">136</h2>
    <div style="padding-bottom:14px">
      <div class="display" style="font-size:52px;line-height:.9">songs</div>
      <div class="serif" style="font-size:30px;color:var(--gold-soft)">from Simmer Down to Redemption Song</div>
    </div>
  </div>

  <div style="position:absolute;left:64px;right:64px;top:520px;display:flex;flex-wrap:wrap;gap:9px 10px;align-content:flex-start">
    ${SETLIST_PICK.map(
      (title, i) => `<span class="mono" style="font-size:${i < 6 ? '13px' : '11.5px'};letter-spacing:.16em;padding:${i < 6 ? '10px 15px' : '8px 12px'};border-radius:999px;border:1px solid rgba(239,231,214,${i < 6 ? '.34' : '.16'});${i < 6 ? 'background:rgba(232,185,49,.1);color:var(--gold-soft)' : 'color:rgba(239,231,214,.8)'}">${title}</span>`,
    ).join('')}
    <span class="mono" style="font-size:12px;letter-spacing:.16em;padding:8px 12px;color:var(--gold)">+ 112 more</span>
  </div>

  <div style="position:absolute;left:64px;right:64px;bottom:52px;display:flex;justify-content:space-between;align-items:flex-end;border-top:1px solid rgba(239,231,214,.18);padding-top:20px">
    <div class="contact">Two 45’ sets or one 90’<br><b>${BAND.email}</b></div>
    <div class="mono" style="font-size:10px;color:rgba(239,231,214,.5);letter-spacing:.22em;text-align:right">Bob Marley &amp; The Wailers<br>tribute · London</div>
  </div>
</div>`;

/* ----------------------------------------------------- 12 · wide photo banner
   1600 × 640 — site header / e-mail banner, the full frontline. */

const wideBanner = () => `
<div class="frame" style="width:1600px;height:640px;background:#0b0a08">
  <img class="photo" src="${pic('public/media/real/live-green-room.jpg')}" style="object-position: 50% 30%">
  <div style="position:absolute;inset:0;background:
      linear-gradient(90deg, rgba(11,10,8,.96) 0%, rgba(11,10,8,.84) 34%, rgba(11,10,8,.22) 58%, rgba(11,10,8,.72) 88%, rgba(11,10,8,.9) 100%),
      linear-gradient(0deg, rgba(11,10,8,.8) 0%, rgba(11,10,8,0) 42%)"></div>
  <div class="spine"><i></i><i></i><i></i></div>

  <div style="position:absolute;left:64px;top:56px">${wordmark(1.3)}</div>

  <div style="position:absolute;left:64px;bottom:60px;width:830px">
    <div class="kicker" style="margin-bottom:20px;font-size:12px">${BAND.tagline}</div>
    <h2 class="display" style="font-size:132px;line-height:.8">
      <span style="display:block">ONE LOVE</span>
      <span style="display:block;font-family:var(--serif);font-style:italic;text-transform:none;font-size:96px;color:var(--gold)">orchestra</span>
    </h2>
  </div>

  <div style="position:absolute;right:56px;top:58px;text-align:right">
    <div class="contact" style="font-size:15px"><b>${BAND.email}</b><br>+44 757 058 9781</div>
    <div class="mono" style="font-size:10.5px;color:rgba(239,231,214,.6);letter-spacing:.24em;margin-top:12px">
      LONDON · EST. 2010 · UK &amp; EUROPE
    </div>
  </div>
</div>`;

/* ------------------------------------------------------------------ fonts */

const FONTS = {
  anton: await font('node_modules/@fontsource/anton/files/anton-latin-400-normal.woff2'),
  archivo400: await font('node_modules/@fontsource/archivo/files/archivo-latin-400-normal.woff2'),
  archivo600: await font('node_modules/@fontsource/archivo/files/archivo-latin-600-normal.woff2'),
  fraunces: await font('node_modules/@fontsource-variable/fraunces/files/fraunces-latin-wght-italic.woff2'),
};

const PIECES = [
  { file: '01-poster-feed.jpg', width: 1080, height: 1350, use: 'Post do feedu (4:5) — ogłoszenie zespołu', html: poster() },
  { file: '02-next-show.jpg', width: 1080, height: 1350, use: 'Najbliższy koncert — Rum & Reggae Fest 2027', html: nextShow() },
  { file: '03-hero-square.jpg', width: 1080, height: 1080, use: 'Kwadrat na feed / profil — „faces, horns & gold light”', html: square() },
  { file: '04-banner-wide.jpg', width: 1200, height: 630, use: 'Baner 1200×630 — link preview / nagłówek strony', html: banner() },
  { file: '05-story.jpg', width: 1080, height: 1920, use: 'Story (9:16) — relacja / rolka', html: story() },
  { file: '06-gigs.jpg', width: 1080, height: 1350, use: 'Trasa — lista koncertów 2026/27', html: gigs() },
  { file: '07-quote-square.jpg', width: 1080, height: 1080, use: 'Cytat / opinia o zespole — kwadrat', html: quote() },
  { file: '08-logo-lockup.png', width: 1080, height: 1080, flat: true, use: 'Logo — czysty lockup na awatar / druk', html: lockup() },
  { file: '09-live-poster.jpg', width: 1080, height: 1350, use: 'Plakat koncertowy (4:5) — LIVE / ROOTS / REGGAE', html: livePoster() },
  { file: '10-lineup.jpg', width: 1080, height: 1350, use: 'Skład zespołu — 11 osób na scenie', html: lineup() },
  { file: '11-setlist.jpg', width: 1080, height: 1350, use: 'Repertuar — 136 piosenek', html: setlist() },
  { file: '12-wide-banner.jpg', width: 1600, height: 640, use: 'Baner 1600×640 — nagłówek strony / e-mail', html: wideBanner() },
];

const page = (body) => `<!doctype html>
<html><head><meta charset="utf-8"><style>${baseStyles()}</style></head>
<body>${body}</body></html>`;


const SOURCES = [
  'scripts/promos.mjs',
  'public/media/hero-real.jpg',
  'public/media/live-01.jpg',
  'public/media/live-02.jpg',
  'public/media/live-03.jpg',
  'public/media/real/live-green-room.jpg',
  'public/media/real/live-lineup.jpg',
  'public/media/real/live-spotlight.jpg',
  'public/media/real/live-crowd.jpg',
];

/** Skip the render when every graphic is newer than every source file. */
async function upToDate() {
  if (process.argv.includes('--force')) return false;
  try {
    const newest = Math.max(...(await Promise.all(SOURCES.map(async (f) => (await stat(join(root, f))).mtimeMs))));
    for (const piece of PIECES) {
      const info = await stat(join(outDir, piece.file));
      if (info.mtimeMs < newest) return false;
    }
    return true;
  } catch {
    return false;
  }
}

async function main() {
  const serve = process.argv.includes('--serve');
  if (!serve && (await upToDate())) {
    console.log('promos: graphics are up to date, skipping render');
    return;
  }
  await mkdir(outDir, { recursive: true });

  const browser = await puppeteer.launch({
    args: [...chromium.args, '--no-sandbox', '--disable-gpu'],
    executablePath: await chromium.executablePath(),
    headless: 'shell',
    defaultViewport: { width: 1400, height: 1000, deviceScaleFactor: 1 },
  });

  try {
    for (const piece of PIECES) {
      const tab = await browser.newPage();
      await tab.setViewport({ width: piece.width, height: piece.height, deviceScaleFactor: 2 });
      await tab.setContent(page(piece.html), { waitUntil: 'networkidle0' });
      await tab.evaluate(() => document.fonts.ready);
      const shot = join(outDir, piece.flat ? piece.file : `${piece.file}.png`);
      await tab.screenshot({
        path: shot,
        clip: { x: 0, y: 0, width: piece.width, height: piece.height },
      });
      if (!piece.flat) {
        const sharp = (await import('sharp')).default;
        const target = join(outDir, piece.file);
        await sharp(shot).jpeg({ quality: 92, progressive: true, chromaSubsampling: '4:4:4' }).toFile(target);
        const { unlink } = await import('node:fs/promises');
        await unlink(shot);
      }
      const { size } = await stat(join(outDir, piece.file));
      console.log(`rendered ${piece.file}  ${piece.width}×${piece.height} @2x · ${(size / 1024).toFixed(0)} KB`);
      await tab.close();
    }
  } finally {
    await browser.close();
  }

  // Index of the set — one page listing every graphic with its intended use.
  // Clicking a piece opens it full-screen; in that viewer you can move through
  // the whole set with the arrow keys or the buttons.
  const index = `<!doctype html>
<html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>One Love Orchestra — grafiki promocyjne</title>
<style>
  body { margin:0; padding:48px; background:#0b0a08; color:#efe7d6;
         font:15px/1.55 -apple-system, 'Segoe UI', Roboto, Arial, sans-serif; }
  @media (max-width:700px) {
    body { padding:24px 18px 40px; }
    h1 { font-size:21px; }
    .grid { grid-template-columns:1fr; gap:32px; }
  }
  h1 { font-size:26px; letter-spacing:.02em; margin:0 0 6px; }
  p.lead { color:#8f8778; margin:0 0 14px; max-width:70ch; }
  p.hint { color:#8f8778; margin:0 0 40px; font-size:12.5px; letter-spacing:.06em; }
  p.hint kbd { font:inherit; border:1px solid rgba(239,231,214,.22); border-radius:3px; padding:1px 6px; }
  .grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(300px,1fr)); gap:28px; }
  figure { margin:0; }
  figure img { width:100%; height:auto; display:block; border-radius:4px; background:#151310;
               box-shadow:0 18px 44px rgba(0,0,0,.55); cursor:zoom-in;
               transition:transform .5s cubic-bezier(.22,1,.36,1), box-shadow .5s; }
  figure:hover img { transform:translateY(-4px) scale(1.012); box-shadow:0 28px 60px rgba(0,0,0,.7); }
  figcaption { margin-top:12px; font-size:12.5px; color:#cfc6b3; }
  figcaption b { display:block; color:#e8b931; letter-spacing:.12em; text-transform:uppercase;
                 font-size:10.5px; margin-bottom:4px; }
  figcaption span { color:#8f8778; }

  /* ------------------------------------------------------------------ viewer */
  .viewer { position:fixed; inset:0; z-index:10; display:none; flex-direction:column;
            align-items:center; justify-content:center; gap:12px;
            background:rgba(6,5,4,.93); backdrop-filter:blur(14px); padding:52px 20px 60px; }
  .viewer.is-open { display:flex; animation:fade .28s ease both; }
  @keyframes fade { from { opacity:0; } }
  .viewer img { max-width:100%; max-height:calc(100vh - 172px); width:auto; height:auto; border-radius:4px;
                box-shadow:0 40px 90px rgba(0,0,0,.7);
                animation:pop .45s cubic-bezier(.22,1,.36,1) both; }
  @keyframes pop { from { transform:scale(.94); opacity:0; } }
  .viewer__bar { display:flex; align-items:center; justify-content:space-between; gap:16px;
                 width:100%; max-width:1100px; color:#cfc6b3;
                 font-size:12px; letter-spacing:.1em; text-transform:uppercase; }
  .viewer__bar b { color:#e8b931; font-weight:600; }
  .viewer__close { position:absolute; top:14px; right:16px; width:40px; height:40px; border-radius:50%;
                   border:1px solid rgba(239,231,214,.25); background:rgba(11,10,8,.5); color:#efe7d6;
                   font-size:20px; line-height:1; cursor:pointer; display:grid; place-items:center; }
  .viewer__nav { position:absolute; top:50%; transform:translateY(-50%); width:44px; height:44px;
                 border-radius:50%; border:1px solid rgba(239,231,214,.25); background:rgba(11,10,8,.5);
                 color:#efe7d6; font-size:18px; cursor:pointer; display:grid; place-items:center; }
  .viewer__nav:hover, .viewer__close:hover { background:#e8b931; border-color:#e8b931; color:#0b0a08; }
  .viewer__nav--prev { left:16px; }
  .viewer__nav--next { right:16px; }
  @media (max-width:700px) {
    .viewer { padding:52px 10px 20px; }
    .viewer img { max-height:calc(100vh - 140px); }
    .viewer__nav { display:none; }
    .viewer__bar { font-size:10.5px; }
  }
</style></head>
<body>
  <h1>One Love Orchestra — grafiki promocyjne</h1>
  <p class="lead">Prawdziwe zdjęcia zespołu z galerii + logo, typografia i kolory strony.
     Żadnych obrazów generowanych przez AI. Każdy plik jest w podwójnej rozdzielczości (2×).</p>
  <p class="hint">Kliknij grafikę, żeby otworzyć ją na pełnym ekranie — <kbd>←</kbd> <kbd>→</kbd>
     przechodzą po całym zestawie, <kbd>Esc</kbd> zamyka.</p>
  <div class="grid">
  ${PIECES.map(
    (p, i) => `<figure data-index="${i}">
      <img src="${p.file}" alt="${p.file}" loading="lazy">
      <figcaption><b>${p.file}</b>${p.use}<br><span>${p.width} × ${p.height} px · @2x</span></figcaption>
    </figure>`,
  ).join('\n')}
  </div>

  <div class="viewer" id="viewer" role="dialog" aria-modal="true" aria-label="Podgląd grafiki">
    <button class="viewer__close" aria-label="Zamknij">×</button>
    <button class="viewer__nav viewer__nav--prev" aria-label="Poprzednia">‹</button>
    <img id="viewer-img" alt="">
    <button class="viewer__nav viewer__nav--next" aria-label="Następna">›</button>
    <div class="viewer__bar"><span id="viewer-name"></span><span id="viewer-count"></span></div>
  </div>

<script>
  const files = ${JSON.stringify(PIECES.map((p) => ({ file: p.file, use: p.use })))};
  const viewer = document.getElementById('viewer');
  const img = document.getElementById('viewer-img');
  const name = document.getElementById('viewer-name');
  const count = document.getElementById('viewer-count');
  let at = 0;

  function show(i) {
    at = (i + files.length) % files.length;
    img.src = files[at].file;
    img.alt = files[at].file;
    name.textContent = files[at].file + ' — ' + files[at].use;
    count.textContent = (at + 1) + ' / ' + files.length;
    // restart the pop animation
    img.style.animation = 'none';
    void img.offsetWidth;
    img.style.animation = '';
  }
  function open(i) {
    show(i);
    viewer.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }
  function close() {
    viewer.classList.remove('is-open');
    document.body.style.overflow = '';
  }

  document.querySelectorAll('.grid figure').forEach((fig) => {
    fig.addEventListener('click', () => open(Number(fig.dataset.index)));
  });
  viewer.querySelector('.viewer__close').addEventListener('click', close);
  viewer.querySelector('.viewer__nav--prev').addEventListener('click', (e) => { e.stopPropagation(); show(at - 1); });
  viewer.querySelector('.viewer__nav--next').addEventListener('click', (e) => { e.stopPropagation(); show(at + 1); });
  viewer.addEventListener('click', (e) => { if (e.target === viewer) close(); });
  document.addEventListener('keydown', (e) => {
    if (!viewer.classList.contains('is-open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowRight') show(at + 1);
    if (e.key === 'ArrowLeft') show(at - 1);
  });
</script>
</body></html>`;
  await writeFile(join(outDir, 'index.html'), index);
  if (serve) {
    const { createServer } = await import('node:http');
    const server = createServer(async (req, res) => {
      if (req.url?.startsWith('/promos/')) {
        const name = req.url.replace('/promos/', '').split('?')[0];
        const path = join(outDir, name);
        if (existsSync(path)) {
          res.writeHead(200, { 'Content-Type': mime[name.slice(name.lastIndexOf('.'))] ?? 'application/octet-stream' });
          res.end(await readFile(path));
          return;
        }
      }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(index);
    });
    server.listen(8099, '0.0.0.0', () => console.log('preview → http://0.0.0.0:8099'));
  }

  console.log(`\n${PIECES.length} graphics in ${outDir}`);
}

await main();
