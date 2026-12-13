/* FRIGHT WORLD logotype system: vector text + bites, drips, slashes, depth. */
import { text, rawPath, measure, capHeight } from './fonts.mjs';

/** main FRIGHT wordmark with optional drip mask + slash scar */
export function wordmark(opts = {}) {
  const {
    text: word = 'FRIGHT', cap = 300, x = 0, y = 0, anchor = 'middle', font = 'anton',
    tracking = -0.012, fill = 'url(#gHot)', stroke = null, strokeW = 0,
    depth = 0, depthFill = '#1b0e0b', shadow = 0.55, drips = 0, dripSeed = 5,
    slash = null, id = 'wm', teeth = 0, teethColor = '#000', grain = false,
    opacity = 1, skew = 0, extra = '', blurGlow = 0, glowColor = '#ff5a1f',
  } = opts;

  const t = text(font, { text: word, cap, tracking, x, y, anchor, fill: 'none', extra: '' });
  // rebuild raw path for masks (in user units scaled)
  const raw = rawPath(font, word, tracking);
  const scale = cap / (capHeight(font) * raw.upm);
  const widthPx = raw.widthUnits * scale;
  let tx = x;
  if (anchor === 'middle') tx = x - widthPx / 2;
  if (anchor === 'end') tx = x - widthPx;
  const transform = `translate(${tx} ${y}) scale(${scale} ${-scale})${skew ? ` skewX(${skew})` : ''}`;

  const maskId = `${id}-mask`;
  let maskExtra = '';
  let defs = '';
  if (drips > 0) {
    // deterministic pseudo-random slivers beneath baseline, clipped by glyphs
    let a = dripSeed * 7919 + 13;
    const rnd = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
    let sl = '';
    for (let i = 0; i < drips; i++) {
      const u = rnd();
      const px = -raw.upm * 0.02 + u * (raw.widthUnits + raw.upm * 0.04);
      const w = raw.upm * (0.012 + rnd() * 0.035);
      const len = raw.upm * (0.06 + rnd() * 0.34);
      sl += `<rect x="${px.toFixed(0)}" y="${(-len).toFixed(0)}" width="${w.toFixed(0)}" height="${(len + raw.upm * 0.05).toFixed(0)}" rx="${(w / 2).toFixed(0)}" fill="#fff"/>`;
    }
    defs += `<clipPath id="${id}-clip"><path d="${raw.d}"/></clipPath>`;
    defs += `<mask id="${maskId}" maskUnits="userSpaceOnUse"><rect x="${-raw.upm * 0.2}" y="${-raw.upm * 1.5}" width="${raw.widthUnits + raw.upm * 0.4}" height="${raw.upm * 3}" fill="#fff"/><g clip-path="url(#${id}-clip)">${sl}</g></mask>`;
  }
  if (slash) {
    // diagonal scar cut through the mark (transparent)
    defs += `<mask id="${id}-slash" maskUnits="userSpaceOnUse"><rect x="${-raw.upm * 0.2}" y="${-raw.upm * 1.5}" width="${raw.widthUnits + raw.upm * 0.4}" height="${raw.upm * 3}" fill="#fff"/><line x1="${slash.x1}" y1="${-slash.y1}" x2="${slash.x2}" y2="${-slash.y2}" stroke="#000" stroke-width="${slash.w}" stroke-linecap="round"/></mask>`;
  }

  const masks = [];
  if (drips > 0) masks.push(`url(#${maskId})`);
  if (slash) masks.push(`url(#${id}-slash)`);
  const gid = masks.length ? `${id}-g` : null;
  if (masks.length) defs += `<mask id="${gid}" maskUnits="userSpaceOnUse"><rect x="${-raw.upm * 0.2}" y="${-raw.upm * 1.5}" width="${raw.widthUnits + raw.upm * 0.4}" height="${raw.upm * 3}" fill="#fff"/><g mask="${masks.map((m) => m).join(' ')}" style="mask-composite:intersect">${''}</g></mask>`;

  // For multiple masks we instead nest groups.
  let body = '';
  if (shadow > 0) {
    body += `<g transform="translate(${(cap * 0.04).toFixed(1)} ${(cap * 0.05).toFixed(1)})" opacity="${shadow}"><path d="${raw.d}" transform="${transform}" fill="#000"/></g>`;
  }
  if (depth > 0) {
    for (let i = depth; i >= 1; i--) {
      body += `<g transform="translate(${-i * 2.2} ${i * 2.8})"><path d="${raw.d}" transform="${transform}" fill="${depthFill}"/></g>`;
    }
  }
  let core = `<path d="${raw.d}" transform="${transform}" fill="${fill}" ${stroke ? `stroke="${stroke}" stroke-width="${strokeW}"` : ''} stroke-linejoin="round" ${extra}/>`;
  if (drips > 0) core = `<g mask="url(#${maskId})">${core}</g>`;
  if (slash) core = `<g mask="url(#${id}-slash)">${core}</g>`;
  if (blurGlow) body += `<g filter="url(#glowStrong)" opacity="${blurGlow}"><path d="${raw.d}" transform="${transform}" fill="${glowColor}"/></g>`;
  body += `<g opacity="${opacity}">${core}</g>`;

  return { svg: body, defs, width: widthPx, capH: cap, transform, rawPath: raw, scale, xLeft: tx, y };
}

/** FRIGHT + WORLD stacked lockup using wordmark for both lines */
export function lockup(o = {}) {
  const { cx = 1920, y = 1000, bigCap = 420, smallCap = 132, smallTrack = 0.34, gap = 46,
    bigFill = 'url(#gHot)', smallFill = 'url(#gCream)', drips = 0, slash = null, depth = 0,
    id = 'lk', glow = 0, shadow = 0.55, font = 'anton', smallFont = 'anton', ruleGold = null, smallOpacity = 1 } = o;
  const big = wordmark({ text: 'FRIGHT', cap: bigCap, x: cx, y, anchor: 'middle', fill: bigFill, drips, slash, depth, id: id + '-a', shadow, font, glow });
  const sy = y + gap + smallCap;
  const small = wordmark({ text: 'WORLD', cap: smallCap, x: cx, y: sy, anchor: 'middle', fill: smallFill, tracking: smallTrack, shadow: shadow * 0.7, font: smallFont, id: id + '-b', drips: 0 });
  let rules = '';
  if (ruleGold) {
    const w = small.width;
    rules = `<rect x="${cx - w / 2 - ruleGold - 34}" y="${sy - smallCap * 0.62}" width="${ruleGold}" height="${Math.max(2, smallCap * 0.035)}" fill="${smallFill.includes('url') ? '#c9974f' : smallFill}"/>
             <rect x="${cx + w / 2 + 34}" y="${sy - smallCap * 0.62}" width="${ruleGold}" height="${Math.max(2, smallCap * 0.035)}" fill="${smallFill.includes('url') ? '#c9974f' : smallFill}"/>`;
  }
  return { svg: big.svg + small.svg + rules, defs: big.defs + small.defs, bigW: big.width, smallW: small.width, bottom: sy, small };
}
