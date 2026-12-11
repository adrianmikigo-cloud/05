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
  'public/media/live-01.jpg',
  'public/media/live-02.jpg',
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
];

const page = (body) => `<!doctype html>
<html><head><meta charset="utf-8"><style>${baseStyles()}</style></head>
<body>${body}</body></html>`;


const SOURCES = [
  'scripts/promos.mjs',
  'public/media/hero-real.jpg',
  'public/media/live-01.jpg',
  'public/media/live-02.jpg',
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
  p.lead { color:#8f8778; margin:0 0 40px; max-width:70ch; }
  .grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(300px,1fr)); gap:28px; }
  figure { margin:0; }
  figure img { width:100%; height:auto; display:block; border-radius:4px; background:#151310;
               box-shadow:0 18px 44px rgba(0,0,0,.55); }
  figcaption { margin-top:12px; font-size:12.5px; color:#cfc6b3; }
  figcaption b { display:block; color:#e8b931; letter-spacing:.12em; text-transform:uppercase;
                 font-size:10.5px; margin-bottom:4px; }
  figcaption span { color:#8f8778; }
</style></head>
<body>
  <h1>One Love Orchestra — grafiki promocyjne</h1>
  <p class="lead">Prawdziwe zdjęcia zespołu z galerii + logo, typografia i kolory strony.
     Żadnych obrazów generowanych przez AI. Każdy plik jest w podwójnej rozdzielczości (2×).</p>
  <div class="grid">
  ${PIECES.map(
    (p) => `<figure>
      <img src="${p.file}" alt="${p.file}" loading="lazy">
      <figcaption><b>${p.file}</b>${p.use}<br><span>${p.width} × ${p.height} px · @2x</span></figcaption>
    </figure>`,
  ).join('\n')}
  </div>
</body></html>`;
  await writeFile(join(outDir, 'index.html'), index);
  await writeFile(
    join(outDir, 'manifest.json'),
    `${JSON.stringify(PIECES.map(({ file, width, height, use }) => ({ file, width: width * 2, height: height * 2, use })), null, 2)}\n`,
  );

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
