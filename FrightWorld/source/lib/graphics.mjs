import * as K from './kit.mjs';
import * as SH from './shapes.mjs';
import * as B from './brand.mjs';

/** re-draw the FRIGHT WORLD lockup at arbitrary size + mascot */
export function lockupWithMascot(cx, y, o = {}) {
  const { bigCap = 300, smallCap = 90, gap = 30, mascotH = 320, mascotSide = 'right', gapX = 60, id = 'lwm', dinoFill = 'url(#gHot)', eyeBg = null } = o;
  let defs = '';
  const lk = B.lockup({ cx, y, bigCap, smallCap, gap, id, ruleGold: o.ruleGold ?? 0, shadow: o.shadow ?? 0.55 });
  defs += lk.defs;
  const totalW = lk.bigW + gapX + mascotH * (110 / 150);
  const mx = mascotSide === 'right' ? cx + lk.bigW / 2 + gapX : cx - lk.bigW / 2 - gapX - mascotH * (110 / 150);
  const dg = SH.dino(mx, y - mascotH + 10, mascotH * (110 / 150) * (110 / 150) * 1.0, { fill: dinoFill, eyeBg });
  return { svg: lk.svg + dg.svg, defs: defs + dg.defs };
}

/** fire / ember particles */
export function embers(cx, cy, w, h, n = 60, color = '#ffb27a', seed = 3, op = 0.8) {
  let a = seed * 7919 + 11;
  const rnd = () => { a = (a * 48271) % 2147483647; return a / 2147483647; };
  let s = '';
  for (let i = 0; i < n; i++) {
    const x = cx + (rnd() - 0.5) * w, y = cy + (rnd() - 0.5) * h;
    const r = 1 + Math.pow(rnd(), 3) * 5.5;
    const o = 0.15 + rnd() * 0.85;
    s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}" fill="${color}" opacity="${(o * op).toFixed(2)}"/>`;
  }
  return s;
}

/** film border (sprocket holes) */
export function filmEdge(x, y, w, h, color = '#f5e7c8', op = 0.55, vertical = false) {
  let s = '';
  if (!vertical) {
    const n = Math.floor(w / 46);
    for (let i = 0; i < n; i++) {
      const bx = x + 14 + i * 46;
      s += `<rect x="${bx}" y="${y}" width="26" height="18" rx="4" fill="none" stroke="${color}" stroke-width="2" opacity="${op}"/>`;
      s += `<rect x="${bx}" y="${y + h - 18}" width="26" height="18" rx="4" fill="none" stroke="${color}" stroke-width="2" opacity="${op}"/>`;
    }
  }
  return s;
}

export function tagline(cx, y, o = {}) {
  const { size = 54, color = '#9c8f83', track = 0.42, text = 'ONE WORLD.   INFINITE STORIES.', rule = null } = o;
  let s = K.text('barlowS', { text, size, tracking: track, x: cx, y, anchor: 'middle', fill: color }).svg;
  if (rule) s += `<rect x="${cx - rule / 2}" y="${y + size * 0.9}" width="${rule}" height="3" fill="#c9974f" opacity="0.85"/>`;
  return s;
}

export function seriesTicker(y, items, o = {}) {
  const { size = 30, color = '#c9974f', dim = '#6b5c50', gap = 46, track = 0.3, cx = 1920 } = o;
  const widths = items.map((it) => K.measure('barlowS', it, size, track));
  const dots = width => width;
  const total = widths.reduce((a, b) => a + b, 0) + gap * (items.length - 1);
  let x = cx - total / 2;
  let s = '';
  items.forEach((it, i) => {
    s += K.text('barlowS', { text: it, size, tracking: track, x, y, fill: i % 2 === 0 ? color : dim }).svg;
    x += widths[i] + gap;
    if (i < items.length - 1) {
      // small diamond separator
    }
  });
  return s;
}
