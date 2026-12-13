/**
 * P24–P34 — ALTERNATYWY 10 KIERUNKÓW (odważniejsze, filmowe)
 *
 * Do każdego z dziesięciu kierunków A–J (P14–P23) powstaje druga, ostrzejsza
 * interpretacja znaku. Wspólny układ planszy jest ten sam co w P14–P23, żeby
 * dało się porównywać 1:1 — ale każda alternatywa ma własny, mocniejszy zabieg:
 *
 *   A′ DRIP       — krew ścieka z całego słowa, wielkie krople, mokry połysk
 *   B′ GOTHIC     — krzyż i łuk ostry, rycina, złocona bordiura
 *   C′ RETRO      — horyzont grid 3D, chrom, poświata
 *   D′ SPRAY      — naklejka zdzierana, tusz, chaos
 *   E′ BLOCK      — potrójne cięcie i offset, kinowy blok
 *   F′ TECH       — celownik, współrzędne, skanline
 *   G′ EDITORIAL  — inicjał w ramce, kolumna tekstu, spis
 *   H′ ARCADE     — insert coin, HUD, pikselowe serce
 *   I′ MONOLITH   — pionowy słup z akcentem, cień rzucany
 *   J′ BADGE      — lakowa pieczęć, ząbki, numer
 */
import * as K from '../lib/kit.mjs';
import * as L from '../lib/layout.mjs';
import { measure, capHeight, capForWidth } from '../lib/fonts.mjs';
import { board } from './p14-propozycje-10.mjs';

const TOTAL = 34;

function capFit(font, str, width, tracking = 0) {
  return (width / measure(font, str, 1, tracking)) * capHeight(font);
}

/* ---------- helpers lokalne ---------- */

/** pierścień ząbków (pieczęć) */
function teethRing(cx, cy, r, count, inner, color, op = 0.5, w = 3) {
  let s = '';
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    s += `<line x1="${cx + Math.cos(a) * r}" y1="${cy + Math.sin(a) * r}" x2="${cx + Math.cos(a) * (r + inner)}" y2="${cy + Math.sin(a) * (r + inner)}" stroke="${color}" stroke-opacity="${op}" stroke-width="${w}"/>`;
  }
  return s;
}

/** tekst po łuku */
function arcText(font, text, cx, cy, r, size, color, startAngle = -Math.PI / 2, tracking = 0.2) {
  let s = '';
  const step = (Math.PI * 2) / text.length;
  [...text].forEach((ch, i) => {
    const a = startAngle + i * step * 0.98;
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    s += K.text(font, { text: ch, size, x, y, anchor: 'middle', fill: color, rotate: (a * 180) / Math.PI + 90, tracking }).svg;
  });
  return s;
}

/* ---------- A′ — DRIP: mokra krew, duże krople ---------- */
function altDrip(font, cx, y, width, accent, stageH = 720) {
  const cap = capFit(font, 'FRIGHT', width * 0.8, 0.0);
  const wPx = measure(font, 'FRIGHT', cap / capHeight(font), 0);
  const x0 = cx - wPx / 2;
  const raw = K.rawPath(font, 'FRIGHT', 0);
  const scale = cap / (capHeight(font) * raw.upm);
  let s = '';
  // wet shadow behind
  s += `<path d="${raw.d}" transform="translate(${x0 + 6} ${y + 10}) scale(${scale} ${-scale})" fill="#3d0410" opacity="0.55"/>`;
  // gradient fill clipped by glyphs
  s += `<defs><linearGradient id="altDripG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ff9a5c"/><stop offset="0.22" stop-color="#ff6a35"/>
      <stop offset="0.5" stop-color="#e22a1c"/><stop offset="0.74" stop-color="#a31524"/><stop offset="1" stop-color="#570a18"/>
    </linearGradient>
    <clipPath id="altDripC"><path d="${raw.d}" transform="translate(${x0} ${y}) scale(${scale} ${-scale})"/></clipPath>
  </defs>`;
  s += `<g clip-path="url(#altDripC)"><rect x="${x0}" y="${y - cap * 1.1}" width="${wPx}" height="${cap * 1.4}" fill="url(#altDripG)"/>
    <rect x="${x0}" y="${y - cap * 0.14}" width="${wPx}" height="${cap * 0.14}" fill="#4a0714" opacity="0.35"/></g>`;
  // long drips from the baseline, varied lengths
  const drips = [0.06, 0.14, 0.23, 0.33, 0.41, 0.52, 0.6, 0.71, 0.79, 0.88, 0.95];
  drips.forEach((t, i) => {
    const dx = x0 + wPx * t;
    const len = cap * (0.16 + ((i * 37) % 11) / 22);
    const wdt = cap * (0.018 + ((i * 13) % 7) / 220);
    s += `<rect x="${dx}" y="${y - 4}" width="${wdt}" height="${len}" rx="${wdt / 2}" fill="#c4182b" opacity="0.92"/>`;
    s += `<circle cx="${dx + wdt / 2}" cy="${y + len}" r="${wdt * 0.95}" fill="#c4182b" opacity="0.92"/>`;
  });
  // specular highlights on stems
  s += `<g clip-path="url(#altDripC)"><rect x="${x0}" y="${y - cap * 0.92}" width="${wPx}" height="${cap * 0.1}" fill="#ffd2b0" opacity="0.18"/></g>`;
  s += K.text(font, { text: 'WORLD', cap: cap * 0.3, tracking: 0.24, x: cx, y: y + cap * 0.66, anchor: 'middle', fill: '#f5e7c8' }).svg;
  s += `<rect x="${cx - wPx * 0.16}" y="${y + cap * 0.74}" width="${wPx * 0.32}" height="2" fill="#c4182b" opacity="0.6"/>`;
  return { svg: s, defs: '' };
}

/* ---------- B′ — GOTHIC: rycina, krzyż, bordiura ---------- */
function altGothic(font, cx, y, width, accent) {
  const cap = capFit(font, 'FRIGHT', width * 0.7, 0.02);
  const wPx = measure(font, 'FRIGHT', cap / capHeight(font), 0.02);
  const top = y - cap;
  let s = '';
  // engraved frame
  const fw2 = wPx * 1.56, fh2 = cap * 2.02, fyy = y - cap * 1.5;
  s += `<rect x="${cx - fw2 / 2}" y="${fyy}" width="${fw2}" height="${fh2}" fill="none" stroke="${accent}" stroke-opacity="0.42"/>`;
  s += `<rect x="${cx - fw2 / 2 + 8}" y="${fyy + 8}" width="${fw2 - 16}" height="${fh2 - 16}" fill="none" stroke="${accent}" stroke-opacity="0.16"/>`;
  // corner ornaments
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => {
    const px = cx + sx * (fw2 / 2 + 14), py = fyy + (sy < 0 ? 0 : fh2);
    s += `<path d="M${px} ${py} l${-sx * 22} 0 M${px} ${py} l0 ${-sy * 22}" stroke="${accent}" stroke-opacity="0.65" stroke-width="2"/>`;
  });
  // cross above the frame
  s += `<g opacity="0.8"><rect x="${cx - 2}" y="${fyy - cap * 0.34}" width="4" height="${cap * 0.26}" fill="${accent}"/>
       <rect x="${cx - cap * 0.075}" y="${fyy - cap * 0.26}" width="${cap * 0.15}" height="4" fill="${accent}"/></g>`;
  // letters: bone fill + gold outline + engraved hatch clipped to glyphs
  const rawB = K.rawPath(font, 'FRIGHT', 0.02);
  const scB = cap / (capHeight(font) * rawB.upm);
  const wB = rawB.widthUnits * scB;
  const xB = cx - wB / 2;
  const trB = `translate(${xB} ${y}) scale(${scB} ${-scB})`;
  s += `<defs><clipPath id="altGothC"><path d="${rawB.d}" transform="${trB}"/></clipPath></defs>`;
  s += `<path d="${rawB.d}" transform="${trB}" fill="#e8dcc6"/>`;
  s += `<g clip-path="url(#altGothC)">${Array.from({ length: 26 }, (_, i) => `<line x1="${xB}" y1="${y - cap + i * (cap / 25)}" x2="${xB + wB}" y2="${y - cap * 1.6 + i * (cap / 25)}" stroke="#7a4a22" stroke-opacity="0.22" stroke-width="1.4"/>`).join('')}</g>`;
  s += `<path d="${rawB.d}" transform="${trB}" fill="none" stroke="${accent}" stroke-width="2.6"/>`;
  // rule + small caps below
  s += `<line x1="${cx - wPx * 0.3}" y1="${y + cap * 0.3}" x2="${cx + wPx * 0.3}" y2="${y + cap * 0.3}" stroke="${accent}" stroke-opacity="0.55"/>`;
  s += `<circle cx="${cx}" cy="${y + cap * 0.3}" r="3.5" fill="${accent}" opacity="0.8"/>`;
  s += K.text(font, { text: 'WORLD', cap: cap * 0.2, tracking: 0.44, x: cx, y: y + cap * 0.56, anchor: 'middle', fill: '#e8dcc6' }).svg;
  return { svg: s, defs: '' };
}

/* ---------- C′ — RETRO: horyzont 3D + chrom ---------- */
function altRetro(font, cx, y, width, accent, stageH = 720) {
  const cap = capFit(font, 'FRIGHT', width * 0.8, 0.04);
  const hz = y + cap * 0.46;
  let s = '';
  // sun
  s += `<defs><linearGradient id="altRetroSun" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffd166"/><stop offset="0.55" stop-color="#ff5a1f"/><stop offset="1" stop-color="#7b1650"/>
    </linearGradient>
    <linearGradient id="altRetroChrome" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffffff"/><stop offset="0.32" stop-color="#9fe9ff"/>
      <stop offset="0.5" stop-color="#f5e7c8"/><stop offset="0.62" stop-color="#ff9be0"/><stop offset="1" stop-color="#ff6ad5"/>
    </linearGradient>
    <clipPath id="altRetroSunC"><circle cx="${cx}" cy="${hz - cap * 1.06}" r="${cap * 0.66}"/></clipPath>
  </defs>`;
  s += `<g clip-path="url(#altRetroSunC)" opacity="0.9"><rect x="${cx - cap}" y="${hz - cap * 1.8}" width="${cap * 2}" height="${cap * 1.5}" fill="url(#altRetroSun)"/>
    ${Array.from({ length: 5 }, (_, i) => `<rect x="${cx - cap}" y="${hz - cap * 1.52 + i * cap * 0.16}" width="${cap * 2}" height="${cap * 0.03}" fill="#0a0707" opacity="0.8"/>`).join('')}
  </g>`;
  // perspective grid
  s += `<g opacity="0.5">`;
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const xa = cx - width * 0.62 + (width * 1.24) * t;
    s += `<line x1="${cx}" y1="${hz}" x2="${xa}" y2="${hz + cap * 0.72}" stroke="${accent}" stroke-opacity="0.55" stroke-width="1.6"/>`;
  }
  for (let i = 1; i <= 5; i++) {
    const yy = hz + cap * 0.72 * (i / 5) ** 2;
    s += `<line x1="${cx - width * 0.62}" y1="${yy}" x2="${cx + width * 0.62}" y2="${yy}" stroke="${accent}" stroke-opacity="0.4" stroke-width="1.4"/>`;
  }
  s += `</g>`;
  // chrome wordmark
  s += K.text(font, { text: 'FRIGHT', cap, tracking: 0.04, x: cx, y, anchor: 'middle', fill: 'url(#altRetroChrome)', stroke: '#2a0f2e', strokeWidth: 6 }).svg;
  s += K.text(font, { text: 'FRIGHT', cap, tracking: 0.04, x: cx, y, anchor: 'middle', fill: 'url(#altRetroChrome)', stroke: '#fff', strokeWidth: 1.2 }).svg;
  // magenta outline glow
  s += K.text(font, { text: 'WORLD', cap: cap * 0.28, tracking: 0.5, x: cx, y: y + cap * 0.5, anchor: 'middle', fill: accent, stroke: '#ff6ad5', strokeWidth: 0.8 }).svg;
  return { svg: s, defs: '' };
}

/* ---------- D′ — SPRAY: zdzierana naklejka ---------- */
function altSpray(font, cx, y, width, accent) {
  const cap = capFit(font, 'FRIGHT', width * 0.7, 0);
  const wPx = measure(font, 'FRIGHT', cap / capHeight(font), 0);
  const hh = cap * 1.62;
  let s = '';
  // sticker body tilted
  s += `<g transform="rotate(-3 ${cx} ${y - cap * 0.3})">`;
  s += `<rect x="${cx - wPx * 0.6}" y="${y - cap * 1.2}" width="${wPx * 1.2}" height="${hh}" rx="${cap * 0.06}" fill="#f5e7c8"/>`;
  s += `<rect x="${cx - wPx * 0.6}" y="${y - cap * 1.2}" width="${wPx * 1.2}" height="${hh}" rx="${cap * 0.06}" fill="none" stroke="#0a0707" stroke-width="7"/>`;
  s += K.text(font, { text: 'FRIGHT', cap, x: cx, y: y - cap * 0.18, anchor: 'middle', fill: '#0a0707' }).svg;
  s += K.text(font, { text: 'WORLD', cap: cap * 0.24, tracking: 0.32, x: cx, y: y + cap * 0.44, anchor: 'middle', fill: '#7a0f2b' }).svg;
  s += `</g>`;
  // torn edge strips
  const tears = [0.18, 0.5, 0.78];
  tears.forEach((t, i) => {
    const tx = cx - wPx * 0.6 + wPx * 1.2 * t;
    s += `<path d="M${tx} ${y - cap * 1.2} l${8 + i * 5} ${-cap * 0.16} l${-14 - i * 4} ${-cap * 0.1} l${6} ${cap * 0.26}" fill="#f5e7c8" stroke="#0a0707" stroke-width="3"/>`;
  });
  // ink splats around
  s += K.splatter(cx - wPx * 0.72, y - cap * 0.4, wPx * 0.24, '#0a0707', 22, 3, 0.55, 1.6);
  s += K.splatter(cx + wPx * 0.7, y - cap * 0.15, wPx * 0.2, accent, 18, 9, 0.5, 1.5);
  // drips off the sticker
  for (let i = 0; i < 5; i++) {
    const dx = cx - wPx * 0.42 + (wPx * 0.84 * i) / 4;
    s += `<rect x="${dx}" y="${y + cap * 0.16}" width="4" height="${cap * (0.12 + (i % 3) * 0.09)}" fill="#0a0707" opacity="0.8"/>`;
  }
  return { svg: s, defs: '' };
}

/* ---------- E′ — BLOCK: potrójne cięcie + offset ---------- */
function altBlock(font, cx, y, width, accent) {
  const cap = capFit(font, 'FRIGHT', width * 0.84, -0.02);
  const cuts = [0.34, 0.68];
  let s = '';
  s += `<defs><mask id="altBlockM">
    <rect x="0" y="0" width="100%" height="100%" fill="#fff"/>
    ${cuts.map((t) => `<rect x="0" y="${y - cap + cap * t}" width="100%" height="${cap * 0.05}" fill="#000"/>`).join('')}
  </mask></defs>`;
  // offset ghost
  s += `<g transform="translate(22 22)" opacity="0.85">${K.text(font, { text: 'FRIGHT', cap, tracking: -0.02, x: cx, y, anchor: 'middle', fill: '#8c1224' }).svg}</g>`;
  s += `<g mask="url(#altBlockM)">${K.text(font, { text: 'FRIGHT', cap, tracking: -0.02, x: cx, y, anchor: 'middle', fill: '#f5e7c8' }).svg}</g>`;
  // accent bars inside the cuts
  cuts.forEach((t, i) => {
    const yy = y - cap + cap * t;
    s += `<rect x="${cx - width * 0.44}" y="${yy}" width="${width * 0.88}" height="${cap * 0.05}" fill="${i === 1 ? accent : '#4a241c'}"/>`;
  });
  s += K.text(font, { text: 'WORLD', cap: cap * 0.24, tracking: 0.44, x: cx, y: y + cap * 0.36, anchor: 'middle', fill: '#f5e7c8' }).svg;
  return { svg: s, defs: '' };
}

/* ---------- F′ — TECH: celownik + współrzędne ---------- */
function altTech(font, cx, y, width, accent) {
  const cap = capFit(font, 'FRIGHT', width * 0.66, 0.12);
  const r = width * 0.36;
  let s = '';
  // target rings
  s += `<circle cx="${cx}" cy="${y - cap * 0.45}" r="${r}" fill="none" stroke="${accent}" stroke-opacity="0.22" stroke-width="1.5" stroke-dasharray="3 9"/>`;
  s += `<circle cx="${cx}" cy="${y - cap * 0.45}" r="${r * 0.72}" fill="none" stroke="${accent}" stroke-opacity="0.16"/>`;
  // crosshair
  s += `<g stroke="${accent}" stroke-opacity="0.55" stroke-width="1.6">
    <line x1="${cx - r}" y1="${y - cap * 0.45}" x2="${cx - r * 0.72}" y2="${y - cap * 0.45}"/>
    <line x1="${cx + r * 0.72}" y1="${y - cap * 0.45}" x2="${cx + r}" y2="${y - cap * 0.45}"/>
    <line x1="${cx}" y1="${y - cap * 0.45 - r}" x2="${cx}" y2="${y - cap * 0.45 - r * 0.74}"/>
    <line x1="${cx}" y1="${y - cap * 0.45 + r * 0.74}" x2="${cx}" y2="${y - cap * 0.45 + r}"/>
  </g>`;
  // corner brackets tight to text
  const bx = cx - width * 0.36, by = y - cap * 1.12, bw = width * 0.72, bh = cap * 1.3;
  const L2 = 26;
  [[bx, by, 1, 1], [bx + bw, by, -1, 1], [bx, by + bh, 1, -1], [bx + bw, by + bh, -1, -1]].forEach(([px, py, sx, sy]) => {
    s += `<path d="M${px} ${py + sy * L2} L${px} ${py} L${px + sx * L2} ${py}" stroke="${accent}" stroke-width="3" fill="none" opacity="0.8"/>`;
  });
  s += K.text(font, { text: 'FRIGHT', cap, tracking: 0.12, x: cx, y, anchor: 'middle', fill: '#f5e7c8' }).svg;
  s += K.text(font, { text: 'WORLD', cap: cap * 0.2, tracking: 0.62, x: cx, y: y + cap * 0.28, anchor: 'middle', fill: accent }).svg;
  // coordinate ticks
  s += K.text('mono', { text: '53.5511° N · 9.9937° E', size: 13, tracking: 0.2, x: bx, y: by - 16, fill: '#6f6258' }).svg;
  s += K.text('mono', { text: 'SIG 0x2F / v2', size: 13, tracking: 0.2, x: bx + bw, y: by - 16, anchor: 'end', fill: '#6f6258' }).svg;
  return { svg: s, defs: '' };
}

/* ---------- G′ — EDITORIAL: inicjał w ramce, kolumna ---------- */
function altEditorial(font, cx, y, width, accent) {
  const cap = capFit(font, 'FRIGHT', width * 0.68, 0.04);
  const iw = cap * 1.45;
  let s = '';
  // drop-cap frame on the left
  const fx = cx - width * 0.46, fy = y - cap * 0.9;
  s += `<rect x="${fx}" y="${fy}" width="${iw}" height="${iw}" fill="none" stroke="${accent}" stroke-opacity="0.5"/>`;
  s += K.text(font, { text: 'F', cap: iw * 0.78, x: fx + iw / 2, y: fy + iw * 0.92, anchor: 'middle', fill: accent }).svg;
  // wordmark aligned on a baseline
  s += K.text(font, { text: 'FRIGHT', cap, tracking: 0.03, x: fx + iw + 34, y, fill: '#f5e7c8' }).svg;
  s += K.text(font, { text: 'WORLD', cap: cap * 0.2, tracking: 0.5, x: fx + iw + 38, y: y + cap * 0.24, fill: '#c9974f' }).svg;
  s += `<line x1="${fx}" y1="${y + cap * 0.34}" x2="${fx + width * 0.88}" y2="${y + cap * 0.34}" stroke="#f5e7c8" stroke-opacity="0.28"/>`;
  // rule of text under
  s += `<g opacity="0.32">`;
  for (let i = 0; i < 4; i++) {
    const wl = width * (0.7 - i * 0.09);
    s += `<rect x="${fx + iw + 34}" y="${y + cap * 0.5 + i * 15}" width="${wl}" height="5" fill="#e8dcc6"/>`;
  }
  s += `</g>`;
  // page number
  s += K.text('mono', { text: 'F·W / MMXXVI', size: 12, tracking: 0.24, x: fx, y: fy - 14, fill: '#6f6258' }).svg;
  return { svg: s, defs: '' };
}

/* ---------- H′ — ARCADE: insert coin + HUD ---------- */
function altArcade(font, cx, y, width, accent) {
  const cap = capFit(font, 'FRIGHT', width * 0.72, 0);
  const wPx = measure(font, 'FRIGHT', cap / capHeight(font), 0);
  let s = '';
  // pixel heart glow
  const hx = cx + wPx * 0.52, hy = y - cap * 0.94;
  const px = cap * 0.055;
  const heart = [[1, 0], [2, 0], [4, 0], [5, 0], [0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [0, 2], [1, 2], [2, 2], [3, 2], [4, 2], [5, 2], [6, 2], [1, 3], [2, 3], [3, 3], [4, 3], [5, 3], [2, 4], [3, 4], [4, 4], [3, 5]];
  s += `<g>${heart.map(([a, b]) => `<rect x="${hx + a * px}" y="${hy + b * px}" width="${px * 0.92}" height="${px * 0.92}" fill="#ff2f6d"/>`).join('')}</g>`;
  // stepped shadow then cream face
  const raw = K.rawPath(font, 'FRIGHT', 0);
  const sc = cap / (capHeight(font) * raw.upm);
  const x0 = cx - (raw.widthUnits * sc) / 2;
  const tr = `translate(${x0} ${y}) scale(${sc} ${-sc})`;
  for (let i = 8; i >= 1; i--) s += `<path d="${raw.d}" transform="translate(${i * 5} ${i * 5}) ${tr}" fill="${i > 4 ? '#2b0b3f' : '#451670'}"/>`;
  s += `<path d="${raw.d}" transform="${tr}" fill="#f5e7c8"/>`;
  // scanline overlay on the face only
  s += `<defs><clipPath id="altArcadeC"><path d="${raw.d}" transform="${tr}"/></clipPath></defs>`;
  s += `<g clip-path="url(#altArcadeC)">${Array.from({ length: 14 }, (_, i) => `<rect x="${x0}" y="${y - cap + i * (cap / 13)}" width="${raw.widthUnits * sc}" height="${cap / 40}" fill="#0a0707" opacity="0.22"/>`).join('')}</g>`;
  // HUD
  s += K.text('monoB', { text: 'INSERT COIN', size: 15, tracking: 0.3, x: cx - wPx * 0.62, y: y + cap * 0.28, fill: accent }).svg;
  s += K.text('mono', { text: '1UP  000000', size: 13, tracking: 0.2, x: cx + wPx * 0.62, y: y + cap * 0.28, anchor: 'end', fill: '#6f6258' }).svg;
  s += `<g opacity="0.7">${Array.from({ length: 22 }, (_, i) => `<rect x="${cx - wPx * 0.62 + i * (wPx * 1.24 / 21)}" y="${y + cap * 0.34}" width="${wPx * 1.24 / 42}" height="8" fill="${i % 3 === 0 ? accent : '#3a2540'}"/>`).join('')}</g>`;
  return { svg: s, defs: '' };
}

/* ---------- I′ — MONOLITH: pionowy słup z akcentem ---------- */
function altMonolith(font, cx, y, width, accent, stageH = 720) {
  const letters = [...'FRIGHT'];
  const hMax = stageH * 0.86;
  const cap = Math.min(width * 0.42, hMax / 7.1);
  const step = cap * 1.02;
  const blockH = step * 5 + cap;
  const y0 = y - blockH / 2 + cap;
  let s = '';
  // column slab behind
  const sw = cap * 1.5;
  s += `<rect x="${cx - sw / 2}" y="${y0 - cap * 0.34}" width="${sw}" height="${blockH + cap * 0.1}" fill="#0e1a10"/>`;
  s += `<rect x="${cx - sw / 2}" y="${y0 - cap * 0.34}" width="${sw}" height="${blockH + cap * 0.1}" fill="none" stroke="${accent}" stroke-opacity="0.2"/>`;
  // long shadow to the right
  s += `<g opacity="0.35">${letters.map((ch, i) => K.text(font, { text: ch, cap, x: cx + cap * 0.34, y: y0 + i * step, anchor: 'middle', fill: accent }).svg).join('')}</g>`;
  s += letters.map((ch, i) => K.text(font, { text: ch, cap, x: cx, y: y0 + i * step, anchor: 'middle', fill: i === 0 ? '#f5e7c8' : '#e8dcc6' }).svg).join('');
  // accent rail
  s += `<rect x="${cx + sw / 2 + 14}" y="${y0 - cap * 0.34}" width="4" height="${blockH + cap * 0.1}" fill="${accent}"/>`;
  // side caption
  s += K.text('mono', { text: 'WORLD · PION 9:16', size: 12, tracking: 0.3, x: cx + sw / 2 + 34, y: y0 + blockH * 0.5, fill: '#6f6258', rotate: 90, anchor: 'middle' }).svg;
  return { svg: s, defs: '' };
}

/* ---------- J′ — BADGE: laka, ząbki, numer ---------- */
function altBadge(font, cx, y, width, accent, stageH = 720) {
  const R = Math.min(width * 0.235, stageH * 0.28);
  const cy = y - R * 0.5;
  let s = '';
  // lacquer seal: irregular blob + rings
  s += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="#3d0618"/>`;
  s += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#ff3a3a" stroke-opacity="0.5" stroke-width="3"/>`;
  s += `<circle cx="${cx}" cy="${cy}" r="${R * 0.9}" fill="none" stroke="#ffb3a7" stroke-opacity="0.18"/>`;
  s += teethRing(cx, cy, R * 0.9, 48, R * 0.05, '#ff8f7a', 0.28, 2);
  s += arcText('mono', 'FRIGHT WORLD', cx, cy, R * 0.82, Math.max(11, R * 0.075), '#ffcdbf', -Math.PI * 0.82, 0);
  s += arcText('mono', 'STUDIO · 2026', cx, cy, R * 0.82, Math.max(10, R * 0.065), '#ff9c86', Math.PI * 0.18, 0);
  // monogram
  s += K.text(font, { text: 'F', cap: R * 0.86, x: cx, y: cy + R * 0.32, anchor: 'middle', fill: '#ffe9df' }).svg;
  s += K.text('mono', { text: 'No. 07', size: Math.max(10, R * 0.06), tracking: 0.24, x: cx, y: cy + R * 0.56, anchor: 'middle', fill: '#ffb3a1' }).svg;
  // wax drip from the seal
  s += `<path d="M${cx - R * 0.2} ${cy + R * 0.92} q ${R * 0.05} ${R * 0.24} ${R * 0.16} ${R * 0.3} q ${R * 0.1} ${-R * 0.02} ${R * 0.12} ${-R * 0.28} z" fill="#3d0618"/>`;
  return { svg: s, defs: '' };
}

/* ---------- kierunki ---------- */

export const ALT = [
  { num: 25, id: "A′", slug: 'drip-alt', name: 'DRIP — RANA', tag: 'FILMOWY / MOKRY', accent: '#ff3b2f', font: 'anton', fontName: 'Anton · 400', render: altDrip,
    idea: 'Ta sama krew, ale mokra: gradient, połysk i długie krople z linii bazowej.',
    traits: [['ZABIEG', 'gradient + kropie z maską'], ['BARWA', 'czerwień #C4182B + EMBER'], ['NAJLEPSZE', 'kinowy plakat, trailer']] },
  { num: 26, id: "B′", slug: 'gothic-alt', name: 'GOTHIC — RYCINA', tag: 'GOTYCKI / RYCINA', accent: '#c9974f', font: 'cinzelDecBk', fontName: 'Cinzel Decorative · Black', render: altGothic,
    idea: 'Gotycka rycina: kontur liter, bordiura, krzyż i ornament narożny.',
    traits: [['ZABIEG', 'kontur + bordiura + krzyż'], ['BARWA', 'BONE na ABYSS'], ['NAJLEPSZE', 'okładka książki, event']] },
  { num: 27, id: "C′", slug: 'retro-alt', name: 'RETRO — CHROM', tag: 'SYNTH / CHROM', accent: '#2fd4e8', font: 'bebas', fontName: 'Bebas Neue · 400', render: altRetro,
    idea: 'Chrom, zachodzące słońce i siatka perspektywiczna — okładka kasety VHS.',
    traits: [['ZABIEG', 'chrom + horyzont 3D'], ['BARWA', 'cyjan + magenta + pomarańcz'], ['NAJLEPSZE', 'serie retro, muzyka, merch']] },
  { num: 28, id: "D′", slug: 'spray-alt', name: 'SPRAY — NAKLEJKA', tag: 'STREET / STICKER', accent: '#8dff5a', font: 'bangers', fontName: 'Bangers · 400', render: altSpray,
    idea: 'Zdzierana naklejka na ścianie: tusz, rozdarcia i krople pod spodem.',
    traits: [['ZABIEG', 'naklejka + rozdarcia + tusz'], ['BARWA', 'CREAM + TOXIC + czerń'], ['NAJLEPSZE', 'merch, streetwear, shorts']] },
  { num: 29, id: "E′", slug: 'block-alt', name: 'BLOCK — CIĘCIA', tag: 'KINOWY / MASYWNY', accent: '#e2401f', font: 'archivoBlack', fontName: 'Archivo Black · 400', render: altBlock,
    idea: 'Potrójne cięcie i offset — znak jak napis z czołówki thrillera.',
    traits: [['ZABIEG', '3 cięcia + offset + maska'], ['BARWA', 'CREAM + EMBER + BLOOD'], ['NAJLEPSZE', 'miniatury, billboard, czołówka']] },
  { num: 30, id: "F′", slug: 'tech-alt', name: 'TECH — CELOWNIK', tag: 'HUD / TARGET', accent: '#2fd4e8', font: 'rajdhani', fontName: 'Rajdhani · Bold', render: altTech,
    idea: 'Celownik, klamry i współrzędne — znak jak namierzenie celu w grze.',
    traits: [['ZABIEG', 'celownik + klamry + dane'], ['BARWA', 'CYAN + CREAM'], ['NAJLEPSZE', 'esport, HUD, aplikacja']] },
  { num: 31, id: "G′", slug: 'editorial-alt', name: 'EDITORIAL — INICJAŁ', tag: 'REDAKCYJNY / KSIĄŻKA', accent: '#c9974f', font: 'ebgaramond', fontName: 'EB Garamond · SemiBold', render: altEditorial,
    idea: 'Inicjał w ramce, kolumna tekstu i numeracja — strona tytułowa antologii.',
    traits: [['ZABIEG', 'inicjał + ramka + kolumna'], ['BARWA', 'BONE + CREAM'], ['NAJLEPSZE', 'książki, raporty, press kit']] },
  { num: 32, id: "H′", slug: 'arcade-alt', name: 'ARCADE — 1UP', tag: 'GAMING / HUD', accent: '#7b4bff', font: 'blackops', fontName: 'Black Ops One · 400', render: altArcade,
    idea: 'Pikselowe serce, schodkowy cień i pasek „1UP” — ekran gry bez konsoli.',
    traits: [['ZABIEG', 'piksel + cień + HUD'], ['BARWA', 'VIOLET + magenta + CREAM'], ['NAJLEPSZE', 'gry, esport, eventy']] },
  { num: 33, id: "I′", slug: 'monolith-alt', name: 'MONOLITH — SŁUP', tag: 'PION / CIEŃ', accent: '#8dff5a', font: 'teko', fontName: 'Teko · SemiBold', render: altMonolith,
    idea: 'Pionowy słup z rzucanym cieniem i szyną akcentu — architektura grozy.',
    traits: [['ZABIEG', 'pion + długi cień + szyna'], ['BARWA', 'CREAM + TOXIC'], ['NAJLEPSZE', 'okładki 9:16, reels, plakaty']] },
  { num: 34, id: "J′", slug: 'badge-alt', name: 'BADGE — LAKA', tag: 'PIECZĘĆ / LAKA', accent: '#ff5a1f', font: 'uncial', fontName: 'Uncial Antiqua · 400', render: altBadge,
    idea: 'Lakowa pieczęć z ząbkami, napisem po łuku i kroplą wosku.',
    traits: [['ZABIEG', 'laka + ząbki + łuk'], ['BARWA', 'BLOOD + EMBER + CREAM'], ['NAJLEPSZE', 'awatary, certyfikaty, merch']] },
];

export const pages = ALT.map((d) => ({
  meta: { id: `p${d.num}`, num: d.num, slug: `propozycja-${d.slug}`, note: `Alternatywa ${d.id} — ${d.name}` },
  build: () => board(d, TOTAL),
  grade: { bloom: 0.3, grain: 4.2, vignette: 0.3, q: 93 },
}));
