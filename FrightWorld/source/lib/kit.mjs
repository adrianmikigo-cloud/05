import fs from 'fs';
import * as T from './fonts.mjs';
import { renderPNG } from './svgtopng.mjs';
export * from './fonts.mjs';
export { renderPNG };

export const S = (w, h, defs, body, opts = {}) => {
  const bg = opts.bg ? `<rect width="${w}" height="${h}" fill="${opts.bg}"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${defs ? `<defs>${defs}</defs>` : ''}${bg}${body}</svg>`;
};

/* ---------- shared defs ---------- */
export const baseDefs = (pal = {}) => {
  const p = Object.assign({
    bg0: '#17100f', bg1: '#0a0707', bg2: '#050404',
    hot: '#ff5a1f', hot2: '#ff8a3d', deep: '#7a0f2b', gold: '#c9974f', gold2: '#f3d9a4',
    cream: '#f5e7c8', max: '#9c8f83', mute: '#6b5c50',
    cyan: '#2fd4e8', violet: '#7b4bff', poison: '#8dff5a',
  }, pal);
  return {
    p,
    defs: `
<radialGradient id="bgr" cx="50%" cy="46%" r="75%">
  <stop offset="0" stop-color="${p.bg0}"/><stop offset="0.5" stop-color="${p.bg1}"/><stop offset="1" stop-color="${p.bg2}"/>
</radialGradient>
<linearGradient id="gHot" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="${p.hot2}"/><stop offset="0.42" stop-color="${p.hot}"/><stop offset="1" stop-color="${p.deep}"/>
</linearGradient>
<linearGradient id="gHotH" x1="0" y1="0" x2="1" y2="0.2">
  <stop offset="0" stop-color="${p.hot2}"/><stop offset="0.5" stop-color="${p.hot}"/><stop offset="1" stop-color="${p.deep}"/>
</linearGradient>
<linearGradient id="gGold" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="${p.gold2}"/><stop offset="0.52" stop-color="${p.gold}"/><stop offset="1" stop-color="#6d4a20"/>
</linearGradient>
<linearGradient id="gCream" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#fffaf0"/><stop offset="0.55" stop-color="${p.cream}"/><stop offset="1" stop-color="#b79a72"/>
</linearGradient>
<linearGradient id="gSteel" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#f4f6f8"/><stop offset="0.45" stop-color="#b9c2ca"/><stop offset="0.55" stop-color="#7d8790"/><stop offset="1" stop-color="#2c333a"/>
</linearGradient>
<linearGradient id="fadeDown" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="${p.bg2}" stop-opacity="0"/><stop offset="1" stop-color="${p.bg2}" stop-opacity="1"/>
</linearGradient>
<filter id="soft" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="26"/></filter>
<filter id="soft8" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="8"/></filter>
<filter id="grainF"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="9" result="n"/><feColorMatrix in="n" values="0 0 0 0 0.6 0 0 0 0 0.55 0 0 0 0 0.5 0.5 0.5 0.5 0 0" result="g"/><feComposite in="g" in2="SourceGraphic" operator="in" result="gm"/><feBlend in="SourceGraphic" in2="gm" mode="soft-light"/></filter>
<filter id="scan"><feTurbulence type="fractalNoise" baseFrequency="0.002 0.35" numOctaves="1" seed="4" result="n"/><feColorMatrix in="n" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0.6 0 0 0" result="s"/><feBlend in="SourceGraphic" in2="s" mode="soft-light"/></filter>
<filter id="rough" x="-20%" y="-20%" width="140%" height="140%">
  <feTurbulence type="fractalNoise" baseFrequency="0.028" numOctaves="4" seed="11" result="n"/>
  <feDisplacementMap in="SourceGraphic" in2="n" scale="16" xChannelSelector="R" yChannelSelector="G"/>
</filter>
<filter id="roughFine" x="-10%" y="-10%" width="120%" height="120%">
  <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="5" result="n"/>
  <feDisplacementMap in="SourceGraphic" in2="n" scale="3.2" xChannelSelector="R" yChannelSelector="G"/>
</filter>
<filter id="neon" x="-40%" y="-40%" width="180%" height="180%">
  <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="b1"/><feGaussianBlur in="SourceGraphic" stdDeviation="18" result="b2"/>
  <feMerge><feMergeNode in="b2"/><feMergeNode in="b1"/><feMergeNode in="SourceGraphic"/></feMerge>
</filter>
<filter id="glowStrong" x="-50%" y="-50%" width="200%" height="200%">
  <feGaussianBlur in="SourceGraphic" stdDeviation="14" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
</filter>
<filter id="emboss" x="-20%" y="-20%" width="140%" height="140%">
  <feGaussianBlur in="SourceAlpha" stdDeviation="7" result="blur"/>
  <feSpecularLighting in="blur" surfaceScale="5" specularConstant="0.75" specularExponent="18" result="spec"><fePointLight x="-150" y="-260" z="520"/></feSpecularLighting>
  <feComposite in="spec" in2="SourceAlpha" operator="in" result="specOut"/>
  <feComposite in="SourceGraphic" in2="specOut" operator="arithmetic" k1="0" k2="1" k3="1" k4="0"/>
</filter>
<filter id="shadowSoft" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="18" stdDeviation="22" flood-color="#000" flood-opacity="0.75"/></filter>
<pattern id="hatch" width="7" height="7" patternTransform="rotate(35)" patternUnits="userSpaceOnUse">
  <rect width="7" height="7" fill="none"/><rect width="2.6" height="7" fill="#ffffff"/>
</pattern>
<pattern id="hatchFine" width="4" height="4" patternTransform="rotate(-40)" patternUnits="userSpaceOnUse">
  <rect width="4" height="4" fill="none"/><rect width="1.4" height="4" fill="#ffffff"/>
</pattern>
<pattern id="dots" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r="2.2" fill="#ffffff"/></pattern>
<pattern id="scanL" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="none"/><rect width="6" height="2.2" fill="#000000"/></pattern>
`,
  };
};

/* ---------- primitives ---------- */
export const glow = (body, id = 'soft', op = 0.5, extra = '') =>
  `<g filter="url(#${id})" opacity="${op}" ${extra}>${body}</g>`;

export const line = (x1, y1, x2, y2, stroke, w = 2, op = 1) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${w}" opacity="${op}"/>`;

export const rule = (cx, y, w, stroke, h = 2, op = 1) =>
  `<rect x="${cx - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" fill="${stroke}" opacity="${op}"/>`;

export const frame = (x, y, w, h, stroke, t = 2, op = 1) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${stroke}" stroke-width="${t}" opacity="${op}"/>`;

export const corner = (x, y, w, h, len, stroke, t = 2, op = 1) => {
  let s = '';
  s += `<path d="M${x} ${y + len}V${y}H${x + len}" fill="none" stroke="${stroke}" stroke-width="${t}" opacity="${op}"/>`;
  s += `<path d="M${x + w - len} ${y}H${x + w}V${y + len}" fill="none" stroke="${stroke}" stroke-width="${t}" opacity="${op}"/>`;
  s += `<path d="M${x} ${y + h - len}V${y + h}H${x + len}" fill="none" stroke="${stroke}" stroke-width="${t}" opacity="${op}"/>`;
  s += `<path d="M${x + w - len} ${y + h}H${x + w}V${y + h - len}" fill="none" stroke="${stroke}" stroke-width="${t}" opacity="${op}"/>`;
  return s;
};

// grunge splatter (deterministic)
export function splatter(cx, cy, r, color, n = 26, seed = 3, op = 1, spread = 1.6) {
  let s = '';
  let a = 0, b = 0;
  const rnd = () => { a = (a * 9301 + 49297 + seed * 233) % 233280; b = (b * 49297 + 9301 + seed * 97) % 233280; return [a / 233280, b / 233280]; };
  for (let i = 0; i < n; i++) {
    const [u, v] = rnd();
    const ang = u * Math.PI * 2;
    const dist = r * (0.15 + 0.85 * Math.pow(v, 0.65)) * spread;
    const rad = r * (0.012 + 0.075 * Math.pow(rnd()[0], 2.2));
    const x = cx + Math.cos(ang) * dist, y = cy + Math.sin(ang) * dist * 0.72;
    s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${Math.max(1.2, rad).toFixed(1)}" fill="${color}"/>`;
  }
  return `<g opacity="${op}">${s}</g>`;
}

export function smoke(cx, cy, w, h, color, op = 0.3, seed = 1) {
  return `<g opacity="${op}" filter="url(#soft)">
   <ellipse cx="${cx}" cy="${cy}" rx="${w}" ry="${h}" fill="${color}"/>
   <ellipse cx="${cx - w * 0.4}" cy="${cy + h * 0.4}" rx="${w * 0.5}" ry="${h * 0.7}" fill="${color}" opacity="0.7"/>
   <ellipse cx="${cx + w * 0.45}" cy="${cy + h * 0.3}" rx="${w * 0.55}" ry="${h * 0.6}" fill="${color}" opacity="0.6"/>
  </g>`;
}

export function grid(x, y, w, h, step, color, op = 0.06) {
  let s = '';
  for (let gx = x; gx <= x + w + 0.1; gx += step) s += `<line x1="${gx}" y1="${y}" x2="${gx}" y2="${y + h}" stroke="${color}" stroke-width="1"/>`;
  for (let gy = y; gy <= y + h + 0.1; gy += step) s += `<line x1="${x}" y1="${gy}" x2="${x + w}" y2="${gy}" stroke="${color}" stroke-width="1"/>`;
  return `<g opacity="${op}">${s}</g>`;
}

export function dots(x, y, w, h, step, r, color, op = 0.5) {
  let s = '';
  for (let gx = x; gx <= x + w; gx += step) for (let gy = y; gy <= y + h; gy += step) s += `<circle cx="${gx}" cy="${gy}" r="${r}" fill="${color}"/>`;
  return `<g opacity="${op}">${s}</g>`;
}

export function noiseRect(x, y, w, h, op = 0.5, seed = 2) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" filter="url(#grainF)" opacity="${op}"/>`;
}

/* text helpers */
export const text = T.text;
export const measure = T.measure;
export const arcText = T.arcText;
export const capHeight = T.capHeight;

/* centered wordmark helper: [big][small] stacked */
export function stackWord(cx, y, big, small, o = {}) {
  const { bigCap = 200, smallCap = 70, bigTrack = -0.01, smallTrack = 0.3, bigFill = 'url(#gHot)', smallFill = 'url(#gCream)', bigFont = 'anton', smallFont = 'anton', gap = 26, bigStroke = null, bigStrokeW = 3, bigOp = 1, smallOp = 1, bigKey = null, smallKey = null, anchor = 'middle' } = o;
  let s = '';
  const b = T.text(bigKey || bigFont, { text: big, cap: bigCap, tracking: bigTrack, x: cx, y, anchor, fill: bigFill, stroke: bigStroke, strokeWidth: bigStrokeW });
  const sy = y + gap + smallCap;
  const sm = T.text(smallKey || smallFont, { text: small, cap: smallCap, tracking: smallTrack, x: cx, y: sy, anchor, fill: smallFill });
  s += `<g opacity="${bigOp}">${b.svg}</g><g opacity="${smallOp}">${sm.svg}</g>`;
  return { svg: s, width: Math.max(b.width, sm.width), bigWidth: b.width, smallWidth: sm.width, bottom: sy };
}

export function drawStamp(cx, cy, r, color, op = 0.9) {
  // circular "established" stamp with ticking ring
  let s = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${color}" stroke-width="2.5" opacity="${op}"/>`;
  s += `<circle cx="${cx}" cy="${cy}" r="${r - 10}" fill="none" stroke="${color}" stroke-width="1" opacity="${op * 0.7}"/>`;
  const n = 40;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const r1 = r + 5, r2 = r + (i % 5 === 0 ? 19 : 11);
    s += `<line x1="${(cx + Math.cos(a) * r1).toFixed(1)}" y1="${(cy + Math.sin(a) * r1).toFixed(1)}" x2="${(cx + Math.cos(a) * r2).toFixed(1)}" y2="${(cy + Math.sin(a) * r2).toFixed(1)}" stroke="${color}" stroke-width="2" opacity="${op}"/>`;
  }
  return s;
}

export function play(cx, cy, r, fill) {
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${fill}" stroke-width="${Math.max(1.6, r * 0.07)}"/><path d="M${cx - r * 0.32} ${cy - r * 0.42}L${cx + r * 0.46} ${cy}L${cx - r * 0.32} ${cy + r * 0.42}Z" fill="${fill}"/>`;
}
