import { createRequire } from 'module';
const require = createRequire('/home/user/05/node_modules/');
const fontkit = require('fontkit');
const fs = require('fs');
const DIR = new URL('../fonts/', import.meta.url).pathname;

const SPECS = {
  anton:   { file: 'Anton.ttf' },
  archivoBlack: { file: 'ArchivoBlack.ttf' },
  archivo: { file: 'Archivo.ttf', var: { wght: 700, wdth: 112 } },
  barlow:  { file: 'BarlowCond-Regular.ttf' },
  barlowM: { file: 'BarlowCond-Medium.ttf' },
  barlowS: { file: 'BarlowCond-SemiBold.ttf' },
  barlowB: { file: 'BarlowCond-Bold.ttf' },
  bebas:   { file: 'BebasNeue.ttf' },
  bangers: { file: 'Bangers.ttf' },
  blackops:{ file: 'BlackOpsOne.ttf' },
  cinzel:  { file: 'Cinzel.ttf', var: { wght: 800 } },
  cinzelDec: { file: 'CinzelDec-Bold.ttf' },
  cinzelDecBk: { file: 'CinzelDec-Black.ttf' },
  teko:    { file: 'Teko.ttf', var: { wght: 600 } },
  orbitron:{ file: 'Orbitron.ttf', var: { wght: 800 } },
  mono:    { file: 'JetBrainsMono.ttf', var: { wght: 500 } },
  monoB:   { file: 'JetBrainsMono.ttf', var: { wght: 800 } },
  rajdhani:{ file: 'Rajdhani-Bold.ttf' },
  uncial:  { file: 'UncialAntiqua.ttf' },
  nosifer: { file: 'Nosifer.ttf' },
  ebgaramond: { file: 'EBGaramond.ttf', var: { wght: 600 } },
};

const cache = new Map();
export function font(key, override) {
  const ck = key + JSON.stringify(override || {});
  if (cache.has(ck)) return cache.get(ck);
  const spec = SPECS[key];
  if (!spec) throw new Error('no font ' + key);
  let f = fontkit.openSync(DIR + '/' + spec.file);
  const vars = { ...(spec.var || {}), ...(override || {}) };
  if (f.variationAxes && Object.keys(vars).length) f = f.getVariation(vars);
  const meta = {
    f,
    upm: f.unitsPerEm,
    ascent: f.ascent / f.unitsPerEm,
    descent: f.descent / f.unitsPerEm,
  };
  cache.set(ck, meta);
  return meta;
}

export function capHeight(key) {
  const { f, upm } = font(key);
  const g = f.glyphForCodePoint('H'.codePointAt(0));
  return g.path.bbox.maxY / upm;
}

function layoutUnits(f, text, tracking, upm) {
  const run = f.layout(text);
  const items = [];
  let pen = 0;
  for (let i = 0; i < run.glyphs.length; i++) {
    const g = run.glyphs[i];
    const gp = run.positions ? run.positions[i] : null;
    if (gp && gp.xAdvance) { /* use pos */ }
    const xo = gp ? (gp.xOffset || 0) : 0;
    const yo = gp ? (gp.yOffset || 0) : 0;
    items.push({ d: g.path.translate(pen + xo, -yo * 0 + (g.path ? 0 : 0)).toSVG(), adv: g.advanceWidth });
    pen += g.advanceWidth + (i < run.glyphs.length - 1 ? tracking * upm : 0);
  }
  return { items, width: pen };
}

/** Vector text. Returns { svg, width, height } in px. */
export function text(key, opts) {
  const { text: str, size = 100, tracking = 0, x = 0, y = 0, anchor = 'start',
    fill = '#fff', stroke = null, strokeWidth = 0, opacity = null, letter = null,
    fillOpacity = null, strokeOpacity = null, extra = '', cap = null, rotate = null } = opts;
  const { f, upm } = font(key, opts.var);
  // if cap given, size is derived so cap height = cap px
  let scale = size / upm;
  if (cap != null) scale = cap / (capHeight(key) * upm) * 1; // cap px per em
  // measure with tracking
  const run = f.layout(str);
  let widthUnits = 0;
  for (let i = 0; i < run.glyphs.length; i++) {
    widthUnits += run.glyphs[i].advanceWidth + (i < run.glyphs.length - 1 ? tracking * upm : 0);
  }
  let ox = x;
  if (anchor === 'middle') ox -= (widthUnits * scale) / 2;
  if (anchor === 'end') ox -= widthUnits * scale;
  let d = '';
  let pen = 0;
  for (let i = 0; i < run.glyphs.length; i++) {
    const g = run.glyphs[i];
    if (g.path && g.path.commands && g.path.commands.length) d += g.path.translate(pen, 0).toSVG();
    pen += g.advanceWidth + (i < run.glyphs.length - 1 ? tracking * upm : 0);
  }
  const attrs = [
    `fill="${fill}"`,
    stroke ? `stroke="${stroke}"` : '',
    stroke ? `stroke-width="${strokeWidth}"` : '',
    stroke ? 'stroke-linejoin="round"' : '',
    fillOpacity != null ? `fill-opacity="${fillOpacity}"` : '',
    strokeOpacity != null ? `stroke-opacity="${strokeOpacity}"` : '',
    opacity != null ? `opacity="${opacity}"` : '',
    extra,
  ].filter(Boolean).join(' ');
  const tr = `translate(${ox} ${y}) scale(${scale} ${-scale})` + (rotate ? ` rotate(${rotate})` : '');
  const svg = `<g transform="${tr}"><path d="${d}" ${attrs}/></g>`;
  return { svg, width: widthUnits * scale, height: capHeight(key) * size };
}

export function measure(key, str, size = 100, tracking = 0) {
  const { f, upm } = font(key);
  const run = f.layout(str);
  let u = 0;
  for (let i = 0; i < run.glyphs.length; i++) u += run.glyphs[i].advanceWidth + (i < run.glyphs.length - 1 ? tracking * upm : 0);
  return (u / upm) * size;
}

/** raw path d for a string, in font units, for custom clipping/effects */
export function rawPath(key, str, tracking = 0, varOpts) {
  const { f, upm } = font(key, varOpts);
  const run = f.layout(str);
  let d = '', pen = 0;
  for (let i = 0; i < run.glyphs.length; i++) {
    const g = run.glyphs[i];
    if (g.path && g.path.commands.length) d += g.path.translate(pen, 0).toSVG();
    pen += g.advanceWidth + (i < run.glyphs.length - 1 ? tracking * upm : 0);
  }
  return { d, upm, widthUnits: pen };
}

/** Text along a circular arc (degrees). baseline radius r, angle in degrees from top (-90). */
export function arcText(key, opts) {
  const { text: str, size = 40, tracking = 0.02, cx, cy, r, centerAngle = -90,
    fill = '#fff', anchor = 'middle', flip = false, startAngle = null, extra = '' } = opts;
  const { f, upm } = font(key, opts.var);
  const scale = size / upm;
  const chars = [...str];
  // measure each char
  const glyphs = chars.map(ch => {
    const cp = ch.codePointAt(0);
    const g = f.glyphForCodePoint(cp);
    return { g, adv: g.advanceWidth * scale + tracking * size };
  });
  const totalAdv = glyphs.reduce((a, b) => a + b.adv, 0);
  const totalAngle = (totalAdv / r) * (180 / Math.PI); // deg
  let a0;
  if (startAngle != null) a0 = startAngle;
  else {
    a0 = centerAngle;
    if (anchor === 'middle') a0 = centerAngle - totalAngle / 2;
    if (anchor === 'end') a0 = centerAngle - totalAngle;
  }
  let out = '';
  let acc = 0;
  for (const { g, adv } of glyphs) {
    const mid = a0 + ((acc + adv / 2) / r) * (180 / Math.PI);
    const rad = ((mid - 90) * Math.PI) / 180;
    const px = cx + r * Math.cos(rad);
    const py = cy + r * Math.sin(rad);
    const rot = mid + (flip ? 180 : 0);
    if (g.path && g.path.commands.length) {
      out += `<g transform="translate(${px} ${py}) rotate(${rot}) scale(${scale} ${flip ? scale : -scale})"><path d="${g.path.toSVG()}" fill="${fill}" ${extra}/></g>`;
    }
    acc += adv;
  }
  return out;
}

/* ---- fitting helpers ---- */
export function capRatio(key) { return capHeight(key); }

/** font size (em px) so that `str` measures exactly targetW px wide */
export function sizeForWidth(key, str, targetW, tracking = 0, varOpts) {
  const w1 = measure(key, str, 1, tracking);
  return targetW / w1;
}

/** cap height in px so that `str` measures exactly targetW px wide */
export function capForWidth(key, str, targetW, tracking = 0, varOpts) {
  const s = sizeForWidth(key, str, targetW, tracking);
  return s * capHeight(key);
}
