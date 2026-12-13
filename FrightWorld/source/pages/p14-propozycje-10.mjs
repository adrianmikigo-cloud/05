/**
 * P14–P23 — DZIESIĘĆ NOWYCH PROPOZYCJI LOGO (po jednej planszy 4K na kierunek)
 *
 * Każdy kierunek to własny kroj + własny zabieg graficzny (glow, ornament,
 * neon, outline, blok, siatka, linie, pixel, pion, pieczęć) — a nie sam kroj.
 * Wspólna struktura planszy pozwala porównywać propozycje 1:1:
 *   A  znak na ciemnym tle (zabieg kierunku)
 *   B  trzy warianty: jeden wiersz / stos / sygnet
 *   C  wersja na jasnym tle
 *   D  wersja jedno-kolorowa + specyfikacja
 */
import * as K from '../lib/kit.mjs';
import * as L from '../lib/layout.mjs';
import { measure, capHeight, capForWidth } from '../lib/fonts.mjs';

function capFit(font, str, width, tracking = 0) {
  return (width / measure(font, str, 1, tracking)) * capHeight(font);
}

/** FRIGHT + WORLD w jednym wierszu, opcjonalnie z odstępem i małą literą B */
function oneLine(font, x, y, width, o = {}) {
  const { bigFill = '#f5e7c8', smallFill = '#ff5a1f', gapRatio = 0.05, trackB = 0.14,
    smallScale = 0.74, anchor = 'start', dx = 0 } = o;
  const gap = width * gapRatio;
  const a = measure(font, 'FRIGHT', 1, 0);
  const b = measure(font, 'WORLD', 1, trackB) * smallScale;
  const size = (width - gap) / (a + b);
  const capA = size * capHeight(font);
  const capB = capA * smallScale;
  const wA = measure(font, 'FRIGHT', size, 0);
  const wB = measure(font, 'WORLD', size * smallScale, trackB);
  const total = wA + gap + wB;
  const x0 = anchor === 'middle' ? x - total / 2 : anchor === 'end' ? x - total : x;
  const base = y + (capA - capB) / 2;
  let s = K.text(font, { text: 'FRIGHT', cap: capA, tracking: 0, x: x0, y: base, fill: bigFill }).svg;
  s += K.text(font, { text: 'WORLD', cap: capB, tracking: trackB, x: x0 + wA + gap + dx, y: base, fill: smallFill }).svg;
  return { svg: s, width: total, cap: capA, wA, wB };
}

function stacked(font, cx, y, width, o = {}) {
  const { bigFill = '#f5e7c8', smallFill = '#ff5a1f', smallTrack = 0.34, gapRatio = 0.42,
    smallScale = 0.3, rule = null } = o;
  const capA = capFit(font, 'FRIGHT', width, 0);
  let s = K.text(font, { text: 'FRIGHT', cap: capA, tracking: 0, x: cx, y, anchor: 'middle', fill: bigFill }).svg;
  const sy = y + capA * gapRatio + capA * smallScale;
  s += K.text(font, { text: 'WORLD', cap: capA * smallScale, tracking: smallTrack, x: cx, y: sy, anchor: 'middle', fill: smallFill }).svg;
  if (rule) s += `<line x1="${cx - width * rule.w}" y1="${sy + capA * 0.18}" x2="${cx + width * rule.w}" y2="${sy + capA * 0.18}" stroke="${rule.color}" stroke-width="${rule.t || 2}" stroke-opacity="${rule.op || 0.8}"/>`;
  return { svg: s, cap: capA, bottom: sy + capA * 0.2 };
}

/** text path with a stroke, optionally doubled for neon */
function stroked(font, text, cap, x, y, fill, stroke, sw, o = {}) {
  return K.text(font, { text, cap, x, y, anchor: o.anchor || 'start', fill, stroke, strokeWidth: sw, tracking: o.tracking || 0 }).svg;
}

/* ---------- per-direction renderers ---------- */

/** A — DRIP: krew kapie z liter (maskowane do glifów) */
function drip(font, cx, y, width, accent) {
  // build the word as one path then mask slivers to it
  const cap = capFit(font, 'FRIGHT', width * 0.82, 0);
  const raw = K.rawPath(font, 'FRIGHT', 0);
  const scale = cap / (capHeight(font) * raw.upm);
  const wPx = raw.widthUnits * scale;
  const x0 = cx - wPx / 2;
  let sl = '';
  let seed = 9973;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 22; i++) {
    const u = rnd();
    const px = -raw.upm * 0.02 + u * (raw.widthUnits + raw.upm * 0.04);
    const w = raw.upm * (0.014 + rnd() * 0.04);
    const len = raw.upm * (0.1 + rnd() * 0.5);
    sl += `<rect x="${px.toFixed(0)}" y="${(-len).toFixed(0)}" width="${w.toFixed(0)}" height="${(len + raw.upm * 0.08).toFixed(0)}" rx="${(w / 2).toFixed(0)}" fill="#fff"/>`;
  }
  const defs = `<clipPath id="dripClipA"><path d="${raw.d}"/></clipPath><mask id="dripMaskA" maskUnits="userSpaceOnUse"><rect x="${-raw.upm * 0.2}" y="${-raw.upm * 2}" width="${raw.widthUnits + raw.upm * 0.4}" height="${raw.upm * 4}" fill="#fff"/><g clip-path="url(#dripClipA)">${sl}</g></mask>`;
  const tr = `translate(${x0} ${y}) scale(${scale} ${-scale})`;
  let s = `<g mask="url(#dripMaskA)"><path d="${raw.d}" transform="${tr}" fill="url(#gHot)"/></g>`;
  s += K.text(font, { text: 'WORLD', cap: cap * 0.22, tracking: 0.46, x: cx, y: y + cap * 0.62, anchor: 'middle', fill: 'url(#gCream)' }).svg;
  return { svg: s, defs };
}

/** B — GOTHIC: ornament nad i pod, cienkie linie */
function gothic(font, cx, y, width, accent) {
  const cap = capFit(font, 'FRIGHT', width * 0.8, 0.02);
  let s = '';
  const top = y - cap;
  // ornament: small diamonds + rule
  const orn = (yy, op) => {
    const w = width * 0.34;
    return `<line x1="${cx - w}" y1="${yy}" x2="${cx - 22}" y2="${yy}" stroke="${accent}" stroke-width="1.4" stroke-opacity="${op}"/>` +
      `<line x1="${cx + 22}" y1="${yy}" x2="${cx + w}" y2="${yy}" stroke="${accent}" stroke-width="1.4" stroke-opacity="${op}"/>` +
      `<path d="M${cx} ${yy - 8} L${cx + 8} ${yy} L${cx} ${yy + 8} L${cx - 8} ${yy} Z" fill="none" stroke="${accent}" stroke-width="1.4" stroke-opacity="${op}"/>`;
  };
  s += orn(top - 40, 0.55);
  s += stacked(font, cx, y, width * 0.78, { bigFill: 'url(#gGold)', smallFill: '#f5e7c8', smallScale: 0.28, smallTrack: 0.42, gapRatio: 0.34 }).svg;
  s += orn(y + cap * 0.52, 0.4);
  return { svg: s, defs: '' };
}

/** C — RETRO 80: neonowa obwódka, cyan/magenta, skanline */
function retro(font, cx, y, width, accent) {
  const cap = capFit(font, 'FRIGHT', width * 0.84, 0.03);
  let s = '';
  // scanlines
  for (let i = 0; i < 26; i++) {
    s += `<rect x="${cx - width / 2}" y="${y - cap + i * 12}" width="${width}" height="1" fill="#2fd4e8" opacity="0.05"/>`;
  }
  // magenta ghost offset + cyan core + white hot center
  s += stroked(font, 'FRIGHT', cap, cx, y + 3, 'none', '#ff2fa8', 7, { anchor: 'middle', tracking: 0.03 });
  s += stroked(font, 'FRIGHT', cap, cx, y, 'none', '#2fd4e8', 4, { anchor: 'middle', tracking: 0.03 });
  s += K.text(font, { text: 'FRIGHT', cap, tracking: 0.03, x: cx, y, anchor: 'middle', fill: '#f7f2e6' }).svg;
  s += K.text(font, { text: 'WORLD', cap: cap * 0.26, tracking: 0.62, x: cx, y: y + cap * 0.52, anchor: 'middle', fill: '#2fd4e8' }).svg;
  s += `<rect x="${cx - width * 0.28}" y="${y + cap * 0.66}" width="${width * 0.56}" height="3" fill="url(#gHot)" opacity="0.75"/>`;
  return { svg: s, defs: '' };
}

/** D — SPRAY: graffiti, obrys + spray + maska pozytywu */
function spray(font, cx, y, width, accent) {
  const cap = capFit(font, 'FRIGHT', width * 0.72, 0.005);
  let s = '';
  s += K.splatter(cx - width * 0.32, y - cap * 0.3, width * 0.3, '#8dff5a', 26, 7, 0.5, 1.5);
  s += K.splatter(cx + width * 0.36, y - cap * 0.55, width * 0.22, '#ff5a1f', 18, 11, 0.45, 1.4);
  // thick dark outline then fill
  s += stroked(font, 'FRIGHT', cap, cx, y, '#0a0707', '#0a0707', 16, { anchor: 'middle', tracking: 0.005 });
  s += stroked(font, 'FRIGHT', cap, cx, y, '#8dff5a', '#0a0707', 4, { anchor: 'middle', tracking: 0.005 });
  // sticker highlight strip
  s += K.text(font, { text: 'FRIGHT', cap, tracking: 0.005, x: cx, y: y - cap * 0.42, anchor: 'middle', fill: '#ffffff', fillOpacity: 0.22 }).svg;
  s += K.text(font, { text: 'WORLD', cap: cap * 0.34, tracking: 0.16, x: cx, y: y + cap * 0.48, anchor: 'middle', fill: '#f5e7c8' }).svg;
  return { svg: s, defs: '' };
}

/** E — BLOCK: masywny blok z wyciętym pasem (inline) */
function block(font, cx, y, width, accent) {
  const cap = capFit(font, 'FRIGHT', width * 0.86, -0.02);
  const raw = K.rawPath(font, 'FRIGHT', -0.02);
  const scale = cap / (capHeight(font) * raw.upm);
  const wPx = raw.widthUnits * scale;
  const x0 = cx - wPx / 2;
  const tr = `translate(${x0} ${y}) scale(${scale} ${-scale})`;
  const cut = y - cap * 0.52; // waist line in px
  let s = '';
  s += `<defs><mask id="blkMaskA" maskUnits="userSpaceOnUse"><rect x="${cx - width}" y="${y - cap * 1.4}" width="${width * 2}" height="${cap * 2}" fill="#fff"/><rect x="${cx - width}" y="${cut}" width="${width * 2}" height="${cap * 0.055}" fill="#000"/></mask></defs>`;
  s += `<g mask="url(#blkMaskA)"><path d="${raw.d}" transform="${tr}" fill="url(#gCream)"/></g>`;
  s += K.text(font, { text: 'WORLD', cap: cap * 0.2, tracking: 0.5, x: cx, y: y + cap * 0.46, anchor: 'middle', fill: accent }).svg;
  return { svg: s, defs: '' };
}

/** F — TECH: modułowa siatka narożna, podział na komórki */
function tech(font, cx, y, width, accent) {
  const cap = capFit(font, 'FRIGHT', width * 0.78, 0.1);
  let s = '';
  const gx = cx - width / 2, gw = width, gy = y - cap * 1.15, gh = cap * 1.9;
  s += K.grid(gx, gy, gw, gh, 48, accent, 0.11);
  // corner brackets
  const br = (bx, by, sx, sy) => `<path d="M${bx} ${by + sy * 82} V${by} H${bx + sx * 82}" fill="none" stroke="${accent}" stroke-width="3" stroke-opacity="0.8"/>`;
  s += br(gx, gy, 1, 1) + br(gx + gw, gy, -1, 1) + br(gx, gy + gh, 1, -1) + br(gx + gw, gy + gh, -1, -1);
  s += K.text(font, { text: 'FRIGHT', cap, tracking: 0.1, x: cx, y, anchor: 'middle', fill: '#f2ece0' }).svg;
  s += K.text('mono', { text: 'W O R L D', size: cap * 0.2, x: cx, y: y + cap * 0.5, anchor: 'middle', fill: accent }).svg;
  s += K.text('mono', { text: 'FW—2026 / v1.0', size: 14, tracking: 0.18, x: cx, y: y - cap * 1.32, anchor: 'middle', fill: '#4d433c' }).svg;
  return { svg: s, defs: '' };
}

/** G — EDITORIAL: linie bazowe, inicjał, szeryfowa powaga */
function editorial(font, cx, y, width, accent) {
  const cap = capFit(font, 'FRIGHT', width * 0.7, 0.06);
  let s = '';
  // baseline grid lines behind
  for (let i = 0; i < 7; i++) {
    const yy = y - cap + i * (cap / 6);
    s += `<line x1="${cx - width * 0.52}" y1="${yy}" x2="${cx + width * 0.52}" y2="${yy}" stroke="#c9974f" stroke-width="1" stroke-opacity="0.1"/>`;
  }
  s += K.text(font, { text: 'F', cap: cap * 2.5, x: cx - width * 0.46, y: y + cap * 0.42, fill: '#c9974f', fillOpacity: 0.16 }).svg;
  s += K.text(font, { text: 'FRIGHT', cap, tracking: 0.06, x: cx + width * 0.03, y, anchor: 'middle', fill: '#f5e7c8' }).svg;
  s += `<line x1="${cx - width * 0.3}" y1="${y + cap * 0.26}" x2="${cx + width * 0.36}" y2="${y + cap * 0.26}" stroke="#c9974f" stroke-width="1.6" stroke-opacity="0.8"/>`;
  s += K.text(font, { text: 'WORLD', cap: cap * 0.34, tracking: 0.5, x: cx + width * 0.03, y: y + cap * 0.62, anchor: 'middle', fill: '#c9974f' }).svg;
  return { svg: s, defs: '' };
}

/** H — ARCADE: pixelowe schodki i blokowy cień */
function arcade(font, cx, y, width, accent) {
  const cap = capFit(font, 'FRIGHT', width * 0.82, 0.0);
  let s = '';
  // stepped shadow: same path repeated at growing offsets (pixel drop)
  const raw = K.rawPath(font, 'FRIGHT', 0);
  const scale = cap / (capHeight(font) * raw.upm);
  const wPx = raw.widthUnits * scale;
  const x0 = cx - wPx / 2;
  const tr = `translate(${x0} ${y}) scale(${scale} ${-scale})`;
  for (let i = 7; i >= 1; i--) {
    const o = i * 6;
    s += `<path d="${raw.d}" transform="translate(${o} ${o}) ${tr}" fill="#241640"/>`;
  }
  s += K.text(font, { text: 'FRIGHT', cap, tracking: 0, x: cx, y, anchor: 'middle', fill: '#f5e7c8' }).svg;
  s += K.text(font, { text: 'WORLD', cap: cap * 0.3, tracking: 0.36, x: cx, y: y + cap * 0.5, anchor: 'middle', fill: '#7b4bff' }).svg;
  s += K.text('mono', { text: 'INSERT COIN', size: 15, tracking: 0.34, x: cx, y: y - cap * 0.42, anchor: 'middle', fill: '#8dff5a', fillOpacity: 0.8 }).svg;
  return { svg: s, defs: '' };
}

/** I — MONOLITH: wordmark obrócony 90° — pionowy, „9:16”, plakatowy */
function monolith(font, cx, y, width, accent, stageH = 720) {
  // build horizontally, then rotate so the wordmark runs top→bottom
  const gw = Math.min(stageH * 0.8, width * 0.62);
  const r = oneLine(font, 0, 0, gw, { bigFill: '#f0e6d6', smallFill: accent, anchor: 'start', smallScale: 0.66, trackB: 0.18 });
  // bounding box of the horizontal wordmark, centred on the rotation origin
  const cap = r.cap;
  const tw = r.width;
  let s = `<g transform="translate(${cx} ${y}) rotate(90)">`;
  s += `<g transform="translate(${-tw / 2} ${cap / 2})">`;
  s += r.svg;
  s += `</g></g>`;
  // hairline frame + vertical caption
  const fw = cap * 0.66, fh = tw + cap * 0.9;
  s += `<rect x="${cx - fw / 2}" y="${y - fh / 2}" width="${fw}" height="${fh}" fill="none" stroke="${accent}" stroke-opacity="0.28"/>`;
  s += K.text('mono', { text: 'FW · 9:16', size: Math.max(10, cap * 0.095), tracking: 0.22, x: cx + cap * 1.05, y: y + cap * 0.06, anchor: 'middle', fill: '#6f6258', rotate: 90 }).svg;
  return { svg: s, defs: '' };
}

/** J — BADGE: pieczęć z monogramem F i napisem wokół */
function badge(font, cx, y, width, accent) {
  const r = width * 0.17;
  const cy = y - r * 0.15;
  let s = '';
  s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${accent}" stroke-width="3" stroke-opacity="0.75"/>`;
  s += `<circle cx="${cx}" cy="${cy}" r="${r - 16}" fill="none" stroke="${accent}" stroke-width="1.2" stroke-opacity="0.5"/>`;
  // ticking ring
  const n = 64;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const r1 = r - 4, r2 = r + (i % 4 === 0 ? 16 : 8);
    s += `<line x1="${(cx + Math.cos(a) * r1).toFixed(1)}" y1="${(cy + Math.sin(a) * r1).toFixed(1)}" x2="${(cx + Math.cos(a) * r2).toFixed(1)}" y2="${(cy + Math.sin(a) * r2).toFixed(1)}" stroke="${accent}" stroke-width="${i % 4 === 0 ? 2.4 : 1.4}" stroke-opacity="0.7"/>`;
  }
  s += K.text(font, { text: 'F', cap: r * 1.05, x: cx, y: cy + r * 0.42, anchor: 'middle', fill: '#f5e7c8' }).svg;
  s += K.text('mono', { text: 'FRIGHT WORLD', size: r * 0.11, tracking: 0.34, x: cx, y: cy + r * 0.92, anchor: 'middle', fill: accent }).svg;
  s += K.text('mono', { text: 'STUDIO · 2026', size: r * 0.09, tracking: 0.3, x: cx, y: cy - r * 0.72, anchor: 'middle', fill: '#6b5c50' }).svg;
  return { svg: s, defs: '' };
}

/* ---------- direction table ---------- */

export const DIRECTIONS = [
  { num: 14, id: 'A', slug: 'drip', name: 'DRIP', tag: 'HORROR FILMOWY', accent: '#ff5a1f', font: 'anton', fontName: 'Anton · 400', render: drip,
    idea: 'Krew kapie z liter — klasyka horroru, natychmiast czytelna.',
    traits: [['ZABIEG', 'glify maskowane kroplami'], ['BARWA', 'gradient EMBER → BLOOD'], ['NAJLEPSZE', 'plakaty, intro serialu']] },
  { num: 15, id: 'B', slug: 'gothic', name: 'GOTHIC', tag: 'GOTYCKI', accent: '#c9974f', font: 'cinzelDecBk', fontName: 'Cinzel Decorative · Black', render: gothic,
    idea: 'Gotycki ornament i złoto. Ton powieści grozy i muzeum osobliwości.',
    traits: [['ZABIEG', 'ornament liniowy nad i pod'], ['BARWA', 'BONE #C9974F + CREAM'], ['NAJLEPSE', 'książki, eventy premium']] },
  { num: 16, id: 'C', slug: 'retro', name: 'RETRO 80', tag: 'NEON / SYNTH', accent: '#2fd4e8', font: 'bebas', fontName: 'Bebas Neue · 400', render: retro,
    idea: 'Neonowa obwódka, magenta/cyan i skanline. Duch VHS i synthwave.',
    traits: [['ZABIEG', 'potrójny neon + scanlines'], ['BARWA', 'CYAN #2FD4E8 + magenta'], ['NAJLEPSZE', 'serie retro, muzyka']] },
  { num: 17, id: 'D', slug: 'spray', name: 'SPRAY', tag: 'URBAN / STREET', accent: '#8dff5a', font: 'bangers', fontName: 'Bangers · 400', render: spray,
    idea: 'Graffiti: gruby kontur, spray wokół, komiksowy błysk.',
    traits: [['ZABIEG', 'kontur 4× + splatter'], ['BARWA', 'TOXIC #8DFF5A'], ['NAJLEPSZE', 'shorts, merch, streetwear']] },
  { num: 18, id: 'E', slug: 'block', name: 'BLOCK', tag: 'MASYWNY / INLINE', accent: '#e2401f', font: 'archivoBlack', fontName: 'Archivo Black · 400', render: block,
    idea: 'Masywny blok przecięty pasem — mocna, neutralna bryła.',
    traits: [['ZABIEG', 'inline cięcie w połowie'], ['BARWA', 'CREAM + EMBER'], ['NAJLEPSZE', 'miniatury YT, billboardy']] },
  { num: 19, id: 'F', slug: 'tech', name: 'TECH', tag: 'MODUŁOWY / UI', accent: '#2fd4e8', font: 'rajdhani', fontName: 'Rajdhani · Bold', render: tech,
    idea: 'Siatka, narożne klamry i wersjonowanie — znak jak panel systemu.',
    traits: [['ZABIEG', 'siatka + narożne klamry'], ['BARWA', 'CYAN + CREAM'], ['NAJLEPSZE', 'dashboard, HUD, dane']] },
  { num: 20, id: 'G', slug: 'editorial', name: 'EDITORIAL', tag: 'REDAKCYJNY', accent: '#c9974f', font: 'ebgaramond', fontName: 'EB Garamond · SemiBold', render: editorial,
    idea: 'Szeryf na linii bazowej z inicjałem w tle. Powaga i warsztat.',
    traits: [['ZABIEG', 'linie bazowe + inicjał F'], ['BARWA', 'BONE + CREAM'], ['NAJLEPSZE', 'książki, raporty, press kit']] },
  { num: 21, id: 'H', slug: 'arcade', name: 'ARCADE', tag: 'GAMING / PIXEL', accent: '#7b4bff', font: 'blackops', fontName: 'Black Ops One · 400', render: arcade,
    idea: 'Pixelowy cień i „INSERT COIN”. Kod gry bez rysowania konsoli.',
    traits: [['ZABIEG', 'schodkowy cień 6×'], ['BARWA', 'VIOLET #7B4BFF + TOXIC'], ['NAJLEPSZE', 'gry, esport, eventy']] },
  { num: 22, id: 'I', slug: 'monolith', name: 'MONOLITH', tag: 'PION / 9:16', accent: '#8dff5a', font: 'teko', fontName: 'Teko · SemiBold', render: monolith,
    idea: 'Litery jeden pod drugim — pionowy monolit, stworzony pod 9:16.',
    traits: [['ZABIEG', 'pionowy stos liter'], ['BARWA', 'CREAM + TOXIC'], ['NAJLEPSZE', 'okładki 9:16, reels, plakaty']] },
  { num: 23, id: 'J', slug: 'badge', name: 'BADGE', tag: 'PIECZĘĆ / STAMP', accent: '#ff5a1f', font: 'uncial', fontName: 'Uncial Antiqua · 400', render: badge,
    idea: 'Znak zamknięty w kole z monogramem F — gotowy na awatar.',
    traits: [['ZABIEG', 'pieczęć + ringi + ząbki'], ['BARWA', 'EMBER na ABYSS'], ['NAJLEPSZE', 'awatary, odznaki, merch']] },
];

/* ---------- board ---------- */

export function board(d, total = 34) {
  const { W, H, M } = L.SHEET;
  const { defs } = K.baseDefs();
  let extra = '';
  let s = L.sheetBody();
  s += L.sheetHeader(d.num, `${d.name} — PROPOZYCJA ${d.id}`, d.idea, { accent: d.accent });

  const top = 372;
  const colGap = 32;
  const lw = 2260;
  const rw = W - M * 2 - lw - colGap;
  const rx = M + lw + colGap;

  /* A — hero */
  const hh = 1120;
  s += `<rect x="${M}" y="${top}" width="${lw}" height="${hh}" fill="#0a0706"/>`;
  s += `<rect x="${M}" y="${top}" width="${lw}" height="${hh}" fill="none" stroke="#ffffff" stroke-opacity="0.07"/>`;
  s += K.glow(`<ellipse cx="${M + lw / 2}" cy="${top + hh * 0.62}" rx="${lw * 0.34}" ry="${hh * 0.2}" fill="${d.accent}"/>`, 'soft', d.name === 'BADGE' ? 0.22 : 0.28);
  s += K.text('mono', { text: 'A / ZNAK GŁÓWNY', size: 15, tracking: 0.18, x: M + 40, y: top + 46, fill: '#5f5349' }).svg;
  const art = d.render(d.font, M + lw / 2, top + hh * 0.56, lw * 0.82, d.accent, hh);
  extra += art.defs;
  s += art.svg;
  s += K.text('mono', { text: 'ONE WORLD. INFINITE STORIES.', size: 16, tracking: 0.42, x: M + lw / 2, y: top + hh - 46, anchor: 'middle', fill: '#6b5c50' }).svg;

  /* B — variants */
  const by = top + hh + 30;
  const bh = H - 100 - 40 - by;
  const bw = (lw - 2 * 20) / 3;
  const vlist = [
    ['B1 / JEDEN WIERSZ', (v) => oneLine(d.font, v.x + v.w / 2, v.y + v.h * 0.55, v.w - 64, { bigFill: '#f0e6d6', smallFill: d.accent, anchor: 'middle' }).svg],
    ['B2 / STOS', (v) => {
      const cap = capFit(d.font, 'FRIGHT', v.w * 0.56, 0);
      return K.text(d.font, { text: 'FRIGHT', cap, tracking: 0, x: v.x + v.w / 2, y: v.y + v.h * 0.44, anchor: 'middle', fill: '#f0e6d6' }).svg +
        K.text(d.font, { text: 'WORLD', cap: cap * 0.3, tracking: 0.34, x: v.x + v.w / 2, y: v.y + v.h * 0.62, anchor: 'middle', fill: d.accent }).svg;
    }],
    ['B3 / SYGNET', (v) => {
      const r = Math.min(v.w, v.h) * 0.28;
      const cx = v.x + v.w / 2, cy = v.y + v.h * 0.5;
      return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${d.accent}" stroke-width="2.5" stroke-opacity="0.5"/>` +
        K.text(d.font, { text: 'F', cap: r * 1.15, x: cx, y: cy + r * 0.42, anchor: 'middle', fill: '#f0e6d6' }).svg +
        K.text('mono', { text: 'FW', size: r * 0.26, tracking: 0.3, x: cx, y: cy + r * 0.82, anchor: 'middle', fill: d.accent }).svg;
    }],
  ];
  vlist.forEach(([label, draw], i) => {
    const x = M + i * (bw + 20);
    s += `<rect x="${x}" y="${by}" width="${bw}" height="${bh}" fill="#0c0908"/>`;
    s += `<rect x="${x}" y="${by}" width="${bw}" height="${bh}" fill="none" stroke="#ffffff" stroke-opacity="0.07"/>`;
    s += K.text('mono', { text: label, size: 12, tracking: 0.16, x: x + 22, y: by + 30, fill: '#4d433c' }).svg;
    s += `<g clip-path="url(#clip${d.id}${i})">`;
    s += `<defs><clipPath id="clip${d.id}${i}"><rect x="${x}" y="${by}" width="${bw}" height="${bh}"/></clipPath></defs>`;
    // scale down B1 to be safe
    s += `<g transform="translate(${x + bw / 2} ${by + bh / 2}) scale(0.86) translate(${-(x + bw / 2)} ${-(by + bh / 2)})">`;
    s += draw({ x, y: by, w: bw, h: bh });
    s += `</g></g>`;
  });

  /* C — light + mono, side by side */
  const cH = 430;
  const half = (rw - 20) / 2;
  // light
  s += `<rect x="${rx}" y="${top}" width="${half}" height="${cH}" fill="#e8dcc6"/>`;
  s += K.text('mono', { text: 'C / JASNE TŁO', size: 12, tracking: 0.16, x: rx + 26, y: top + 36, fill: '#7a6a54' }).svg;
  s += oneLine(d.font, rx + half / 2, top + cH * 0.6, half * 0.78, { bigFill: '#141010', smallFill: '#7a0f2b', anchor: 'middle', smallScale: 0.76 }).svg;
  s += K.text('mono', { text: 'K100 · PANTONE 419 C', size: 10.5, tracking: 0.12, x: rx + 26, y: top + cH - 26, fill: '#7a6a54' }).svg;
  // mono
  const mx2 = rx + half + 20;
  s += `<rect x="${mx2}" y="${top}" width="${half}" height="${cH}" fill="#0c0908"/>`;
  s += `<rect x="${mx2}" y="${top}" width="${half}" height="${cH}" fill="none" stroke="#ffffff" stroke-opacity="0.07"/>`;
  s += K.text('mono', { text: 'C2 / JEDEN KOLOR', size: 12, tracking: 0.16, x: mx2 + 26, y: top + 36, fill: '#5f5349' }).svg;
  s += oneLine(d.font, mx2 + half / 2, top + cH * 0.6, half * 0.78, { bigFill: '#f5e7c8', smallFill: '#f5e7c8', anchor: 'middle', smallScale: 0.76 }).svg;
  s += K.text('mono', { text: 'CREAM #F5E7C8 · 100%', size: 10.5, tracking: 0.12, x: mx2 + 26, y: top + cH - 26, fill: '#5f5349' }).svg;

  /* D — spec */
  const dy = top + cH + 26;
  const dh = H - 100 - 40 - dy;
  s += `<rect x="${rx}" y="${dy}" width="${rw}" height="${dh}" fill="#0e0a09"/>`;
  s += `<rect x="${rx}" y="${dy}" width="${rw}" height="${dh}" fill="none" stroke="#ffffff" stroke-opacity="0.08"/>`;
  s += `<rect x="${rx}" y="${dy}" width="${rw}" height="5" fill="${d.accent}"/>`;
  s += K.text('monoB', { text: 'D / SPECYFIKACJA', size: 14, tracking: 0.18, x: rx + 32, y: dy + 40, fill: d.accent }).svg;
  const rows = [
    ['KROJ', d.fontName],
    ...d.traits,
    ['MIN. SZEROKOŚĆ', '160 px / 24 mm'],
    ['POLE OCHRONNE', 'X = wysokość litery „F”'],
    ['WERSJE', 'pełna · mono · jasna · sygnet'],
  ];
  rows.forEach(([k, v], i) => {
    const yy = dy + 78 + i * 46;
    s += K.text('mono', { text: k, size: 11, tracking: 0.16, x: rx + 32, y: yy, fill: '#4d433c' }).svg;
    s += K.text('barlow', { text: v, size: 17, x: rx + 32, y: yy + 21, fill: '#a89684' }).svg;
    s += `<line x1="${rx + 32}" y1="${yy + 30}" x2="${rx + rw - 32}" y2="${yy + 30}" stroke="#ffffff" stroke-opacity="0.04"/>`;
  });

  /* D2 — paleta */
  const py = dy + 78 + rows.length * 46 + 14;
  s += K.text('mono', { text: 'PALETA', size: 11, tracking: 0.16, x: rx + 32, y: py, fill: '#4d433c' }).svg;
  const sw = (rw - 64 - 4 * 12) / 4;
  [d.accent, '#7a0f2b', '#f5e7c8', '#0a0707'].forEach((c, i) => {
    const sx = rx + 32 + i * (sw + 12);
    s += `<rect x="${sx}" y="${py + 14}" width="${sw}" height="62" fill="${c}" stroke="#ffffff" stroke-opacity="0.22" stroke-width="1"/>`;
    s += K.text('mono', { text: c.toUpperCase(), size: Math.min(12, sw / 8.2), tracking: 0.04, x: sx, y: py + 94, fill: '#6f6258' }).svg;
  });

  /* D3 — aplikacja: plakat + karta */
  const ay = py + 132;
  const pw2 = (rw - 64 - 20) / 2, ph2 = Math.max(260, dy + dh - 34 - ay);
  s += `<rect x="${rx + 32}" y="${ay}" width="${pw2}" height="${ph2}" fill="#080605"/>`;
  s += `<rect x="${rx + 32}" y="${ay}" width="${pw2}" height="${ph2}" fill="none" stroke="#ffffff" stroke-opacity="0.07"/>`;
  s += `<rect x="${rx + 32}" y="${ay}" width="${pw2}" height="3" fill="${d.accent}"/>`;
  s += K.text('mono', { text: 'PLAKAT A2', size: 10, tracking: 0.16, x: rx + 48, y: ay + 28, fill: '#4d433c' }).svg;
  s += oneLine(d.font, rx + 32 + pw2 / 2, ay + ph2 * 0.52, pw2 * 0.8, { bigFill: '#f5e7c8', smallFill: d.accent, anchor: 'middle', smallScale: 0.7 }).svg;
  s += K.text('mono', { text: 'JEDEN ŚWIAT. NIESKOŃCZONE HISTORIE.', size: 10, tracking: 0.14, x: rx + 48, y: ay + ph2 - 22, fill: '#7a6a5c' }).svg;

  const kx = rx + 32 + pw2 + 20;
  s += `<rect x="${kx}" y="${ay}" width="${pw2}" height="${ph2}" fill="#e8dcc6"/>`;
  s += K.text('mono', { text: 'KARTA WIZYTOWA', size: 10, tracking: 0.16, x: kx + 16, y: ay + 28, fill: '#7a6a54' }).svg;
  const capCard = Math.min(capForWidth(d.font, 'FRIGHT', pw2 - 32, 0), ph2 * 0.17);
  s += K.text(d.font, { text: 'FRIGHT', cap: capCard, tracking: 0, x: kx + 16, y: ay + ph2 * 0.48, fill: '#141010' }).svg;
  const capW = Math.min(capForWidth(d.font, 'WORLD', pw2 - 32, 0.16), capCard * 0.5);
  s += K.text(d.font, { text: 'WORLD', cap: capW, tracking: 0.16, x: kx + 16, y: ay + ph2 * 0.48 + capW * 1.5, fill: '#7a0f2b' }).svg;
  s += `<line x1="${kx + 16}" y1="${ay + ph2 - 66}" x2="${kx + pw2 - 16}" y2="${ay + ph2 - 66}" stroke="#141010" stroke-opacity="0.2"/>`;
  s += K.text('barlow', { text: 'Anna Kowalska', size: 15, x: kx + 16, y: ay + ph2 - 42, fill: '#141010' }).svg;
  s += K.text('mono', { text: 'REDAKTOR NACZELNA', size: 8.5, tracking: 0.14, x: kx + 16, y: ay + ph2 - 22, fill: '#7a6a54' }).svg;

  s += L.sheetFooter({ page: `${d.num} / ${total}`, note: `Propozycja ${d.id} — ${d.name}` });
  return K.S(W, H, L.sheetDefs(defs + extra), s);
}

/** shared: draw one direction's hero art, sized to a box (used by P13 overview) */
export function renderArt(d, cx, y, width, stageH = 600) {
  const r = d.render(d.font, cx, y, width, d.accent, stageH);
  return r;
}

export const pages = DIRECTIONS.map(d => ({
  meta: { id: `p${d.num}`, num: d.num, slug: `propozycja-${d.slug}`, note: `Propozycja ${d.id} — ${d.name}` },
  build: () => board(d),
  grade: { bloom: 0.28, grain: 4, vignette: 0.28, q: 93 },
}));
