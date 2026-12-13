/**
 * Generates standalone assets (logos / headers / titles) as SVG + PNG:
 *  ../assets/svg/*.svg  and  ../assets/png/*.png (transparent or on brand bg)
 * Run: node assets_page.mjs
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import * as K from './lib/kit.mjs';
import * as SH from './lib/shapes.mjs';
import * as B from './lib/brand.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const outSvg = path.join(here, '../assets/svg');
const outPng = path.join(here, '../assets/png');
fs.mkdirSync(outSvg, { recursive: true });
fs.mkdirSync(outPng, { recursive: true });

const { defs } = K.baseDefs();
const jobs = [];

/* ---------------- lockup (transparent) ---------------- */
function lockupSvg(w, h, o = {}) {
  const lk = B.lockup({ cx: w / 2, y: h * 0.56, bigCap: h * 0.34, smallCap: h * 0.1, gap: h * 0.03, id: 'lk' + Math.random().toString(36).slice(2, 7), ruleGold: o.ruleGold ?? 0, bigFill: o.bigFill || 'url(#gHot)', smallFill: o.smallFill || 'url(#gCream)', shadow: 0, depth: o.depth || 0 });
  return { svg: K.S(w, h, defs + lk.defs, lk.svg), name: o.name };
}

jobs.push(() => lockupSvg(2400, 900, { name: 'fright-world-lockup-color' }));
jobs.push(() => lockupSvg(2400, 900, { name: 'fright-world-lockup-cream', bigFill: '#F5E7C8', smallFill: '#FF5A1F' }));
jobs.push(() => lockupSvg(2400, 900, { name: 'fright-world-lockup-dark', bigFill: '#0A0707', smallFill: '#7A0F2B' }));

/* ---------------- inline lockup ---------------- */
function inlineSvg(w, h, o = {}) {
  const bw = w * 0.52;
  const capF = K.capForWidth('anton', 'FRIGHT', bw, -0.015);
  const t1 = K.text('anton', { text: 'FRIGHT', cap: capF, tracking: -0.015, x: w * 0.06, y: h / 2 + capF / 2, fill: o.bigFill || 'url(#gCream)' });
  const capW = K.capForWidth('anton', 'WORLD', w * 0.3, 0.28);
  const t2 = K.text('anton', { text: 'WORLD', cap: capW, tracking: 0.28, x: w * 0.06 + t1.width + w * 0.024, y: h / 2 + capF / 2, fill: o.smallFill || '#FF5A1F' });
  return K.S(w, h, defs, t1.svg + t2.svg);
}
jobs.push(() => ({ svg: inlineSvg(2400, 480), name: 'fright-world-inline' }));
jobs.push(() => ({ svg: inlineSvg(2400, 480, { bigFill: '#0A0707', smallFill: '#C9974F' }), name: 'fright-world-inline-dark' }));

/* ---------------- vertical stack ---------------- */
function stackSvg(w, h, o = {}) {
  const capF = Math.min(w * 0.5, h * 0.26);
  const t1 = K.text('anton', { text: 'FRIGHT', cap: capF, tracking: -0.015, x: w / 2, y: h * 0.42, anchor: 'middle', fill: o.bigFill || 'url(#gHot)' });
  const capW = capF * 0.34;
  const t2 = K.text('anton', { text: 'WORLD', cap: capW, tracking: 0.3, x: w / 2, y: h * 0.42 + capW + capF * 0.1, anchor: 'middle', fill: o.smallFill || 'url(#gCream)' });
  return K.S(w, h, defs, t1.svg + t2.svg);
}
jobs.push(() => ({ svg: stackSvg(1600, 1600), name: 'fright-world-stack-square' }));

/* ---------------- W sigil ---------------- */
function sigilSvg(size, o = {}) {
  const c = size / 2;
  let s = '';
  if (o.ring) s += `<circle cx="${c}" cy="${c}" r="${size * 0.46}" fill="none" stroke="${o.ring}" stroke-width="${size * 0.012}" stroke-dasharray="${size * 0.01} ${size * 0.032}"/>`;
  s += K.text('anton', { text: 'W', cap: size * 0.62, x: c, y: c + size * 0.31, anchor: 'middle', fill: o.fill || 'url(#gHot)' }).svg;
  return K.S(size, size, defs, s);
}
jobs.push(() => ({ svg: sigilSvg(1600), name: 'fright-world-sigil-w' }));
jobs.push(() => ({ svg: sigilSvg(1600, { fill: '#F5E7C8', ring: '#C9974F' }), name: 'fright-world-sigil-w-cream' }));

/* ---------------- mascot ---------------- */
function mascotSvg(w, fill = 'url(#gHot)', eye = '#0A0707') {
  const h = Math.round(w * 1.5);
  const d = SH.dino(w * 0.06, h * 0.04, w * 0.88, { fill, eyeBg: eye });
  return K.S(w, h, defs + d.defs, d.svg);
}
jobs.push(() => ({ svg: mascotSvg(1200), name: 'fright-world-mascot-color' }));
jobs.push(() => ({ svg: mascotSvg(1200, '#F5E7C8'), name: 'fright-world-mascot-cream' }));
jobs.push(() => ({ svg: mascotSvg(1200, '#0A0707', '#2FD4E8'), name: 'fright-world-mascot-dark' }));

/* ---------------- headers (1920x1080 / 1080x1920 / 1080x1080) ---------------- */
function headerSvg(w, h, o = {}) {
  const kind = o.kind || 'title';
  let s = `<rect width="${w}" height="${h}" fill="url(#bgr)"/>`;
  s += K.glow(`<ellipse cx="${w / 2}" cy="${h * 0.6}" rx="${w * 0.44}" ry="${h * 0.26}" fill="#ff5a1f"/>`, 'soft', 0.4);
  if (kind === 'title') {
    const lk = B.lockup({ cx: w / 2, y: h * 0.52, bigCap: h * 0.2, smallCap: h * 0.058, gap: h * 0.018, id: 'h' + Math.random().toString(36).slice(2, 6), ruleGold: h * 0.05, shadow: 0.55 });
    s += lk.defs + lk.svg;
    s += K.text('barlowS', { text: 'ONE WORLD.   INFINITE STORIES.', size: h * 0.026, tracking: 0.42, x: w / 2, y: h * 0.52 + h * 0.135, anchor: 'middle', fill: '#9c8f83' }).svg;
  } else if (kind === 'intro') {
    s += `<rect width="${w}" height="${h}" fill="#08060d"/>`;
    s += K.glow(`<ellipse cx="${w * 0.26}" cy="${h * 0.3}" rx="${w * 0.3}" ry="${h * 0.36}" fill="#7B4BFF"/>`, 'soft', 0.42);
    s += K.glow(`<circle cx="${w * 0.2}" cy="${h * 0.34}" r="${h * 0.24}" fill="#7B4BFF"/>`, 'soft', 0.65);
    s += `<circle cx="${w * 0.2}" cy="${h * 0.34}" r="${h * 0.2}" fill="url(#moonG)"/>`;
    // skyline + fog for the INTRO builder
    let ax = 0;
    const gy = h * 0.78;
    [[0.09,0.14],[0.12,0.09],[0.07,0.2],[0.14,0.12],[0.08,0.24],[0.11,0.17],[0.09,0.1],[0.13,0.16],[0.1,0.22]].forEach(([ww,hh])=>{
      const bw = w * ww, bh = h * hh;
      s += `<rect x="${ax}" y="${gy - bh}" width="${bw}" height="${bh}" fill="#050308"/>`;
      ax += bw * 0.9;
    });
    s += `<rect x="0" y="${gy}" width="${w}" height="${h - gy}" fill="#050308"/>`;
    s += K.glow(`<ellipse cx="${w / 2}" cy="${gy}" rx="${w * 0.5}" ry="${h * 0.05}" fill="#7B4BFF"/>`, 'soft8', 0.55);
    s += K.text('anton', { text: 'FRIGHT', cap: h * 0.1, tracking: -0.012, x: w / 2, y: h * 0.55, anchor: 'middle', fill: 'url(#gCream)' }).svg;
    s += K.text('anton', { text: 'NIGHT', cap: h * 0.145, tracking: 0.16, x: w / 2, y: h * 0.55 + h * 0.145 + h * 0.012, anchor: 'middle', fill: '#7B4BFF' }).svg;
    s += K.text('barlowS', { text: 'SERIA 02  ·  NOWY ODCINEK', size: h * 0.024, tracking: 0.26, x: w / 2, y: h * 0.92, anchor: 'middle', fill: '#9c8f83' }).svg;
  } else if (kind === 'episode') {
    s += `<rect width="${w * 0.46}" height="${h}" fill="#140d09"/>`;
    const d = SH.dino(w * 0.08, h * 0.18, w * 0.24, { fill: 'url(#gHot)', eyeBg: '#140d09' });
    s += d.defs + d.svg;
    const tx = w * 0.52;
    s += K.text('mono', { text: 'ODCINEK 07 / SEZON 01', size: h * 0.028, tracking: 0.2, x: tx, y: h * 0.26, fill: '#ff5a1f' }).svg;
    s += K.text('anton', { text: 'NIE WRACAJ', cap: h * 0.1, tracking: 0.01, x: tx, y: h * 0.44, fill: '#f5e7c8' }).svg;
    s += K.text('anton', { text: 'PO ZMROKU', cap: h * 0.1, tracking: 0.01, x: tx, y: h * 0.56, fill: 'url(#gHot)' }).svg;
    s += K.text('barlow', { text: 'Nowy odcinek w każdy piątek / 21:00', size: h * 0.03, x: tx, y: h * 0.68, fill: '#9c8f83' }).svg;
  } else if (kind === 'endcard') {
    const lk = B.lockup({ cx: w / 2, y: h * 0.46, bigCap: h * 0.13, smallCap: h * 0.038, gap: h * 0.012, id: 'e' + Math.random().toString(36).slice(2, 6), shadow: 0.5 });
    s += lk.defs + lk.svg;
    s += K.text('barlowS', { text: 'NEXT EPISODE', size: h * 0.024, tracking: 0.4, x: w / 2, y: h * 0.6, anchor: 'middle', fill: '#9c8f83' }).svg;
    s += K.text('anton', { text: 'FRIDAY 21:00', cap: h * 0.06, tracking: 0.06, x: w / 2, y: h * 0.7, anchor: 'middle', fill: '#f5e7c8' }).svg;
    s += K.text('barlow', { text: 'SUBSCRIBE  ·  @FRIGHTWORLD', size: h * 0.024, tracking: 0.2, x: w / 2, y: h * 0.86, anchor: 'middle', fill: '#6b5c50' }).svg;
  }
  const moonDef = `<radialGradient id="moonG" cx="38%" cy="32%" r="72%"><stop offset="0" stop-color="#fff7e2"/><stop offset="0.72" stop-color="#efe2bf"/><stop offset="1" stop-color="#c9b48a"/></radialGradient>`;
  return K.S(w, h, defs + moonDef, s);
}
jobs.push(() => ({ svg: headerSvg(1920, 1080, { kind: 'title' }), name: 'header-16x9-title' }));
jobs.push(() => ({ svg: headerSvg(1080, 1920, { kind: 'title' }), name: 'header-9x16-title' }));
jobs.push(() => ({ svg: headerSvg(1080, 1080, { kind: 'title' }), name: 'header-1x1-title' }));
jobs.push(() => ({ svg: headerSvg(1920, 1080, { kind: 'intro' }), name: 'header-16x9-intro-night' }));
jobs.push(() => ({ svg: headerSvg(1920, 1080, { kind: 'episode' }), name: 'header-16x9-episode' }));
jobs.push(() => ({ svg: headerSvg(1920, 1080, { kind: 'endcard' }), name: 'header-16x9-endcard' }));
jobs.push(() => ({ svg: headerSvg(1080, 1920, { kind: 'intro' }), name: 'header-9x16-intro-night' }));
jobs.push(() => ({ svg: headerSvg(1080, 1920, { kind: 'episode' }), name: 'header-9x16-episode' }));

/* ---------------- write ---------------- */
const report = [];
for (const job of jobs) {
  const { svg, name } = job();
  const svgPath = path.join(outSvg, name + '.svg');
  fs.writeFileSync(svgPath, svg);
  const w = +svg.match(/width="(\d+)"/)[1];
  const h = +svg.match(/height="(\d+)"/)[1];
  // PNG: master size (max dimension 2400 for outputs, 4K kept in sheets)
  const scale = Math.min(1, 2400 / Math.max(w, h));
  const pngPath = path.join(outPng, name + '.png');
  K.renderPNG(svg, pngPath, Math.round(w * scale));
  report.push({ name, w, h, png: Math.round(w * scale) });
}
fs.writeFileSync(path.join(here, 'out/assets-report.json'), JSON.stringify(report, null, 2));
console.log(`✔ ${report.length} assets → ${path.relative(here, outSvg)} / ${path.relative(here, outPng)}`);
for (const r of report) console.log(`  ${r.name}  ${r.w}x${r.h} → png ${r.png}px`);
