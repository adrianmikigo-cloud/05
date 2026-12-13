/* Hand-built vector mark components for FRIGHT WORLD and series badges. */
import { text, measure } from './fonts.mjs';

/* ---------- MAIN MARK: cartoon T-Rex mascot (mask-based, cut-out eye, serrated jaw) ----------
   Draws inside a 0..110 x 0..150 box, y down. */
let dinoUid = 0;
export function dinoMark(x, y, w, o = {}) {
  const {
    fill = 'url(#gHot)', fill2 = null, stroke = null, sw = 0, extra = '', head = false,
    mirror = false, opacity = 1, eyeColor = null, teeth = true, outline = 0,
  } = o;
  const h = Math.round(w * (150 / 110) * 100) / 100;
  const id = `dn${++dinoUid}`;
  const eye = eyeColor || '#0a0707';
  const cutBg = null;
  // silhouettes (white in mask)
  let sil = '';
  let cut = '';
  if (head) {
    sil += `<ellipse cx="60" cy="74" rx="40" ry="38"/>`;
    sil += `<path d="M64 42 H104 Q116 42 116 60 Q116 78 102 82 H64 Z"/>`;
    if (teeth) {
      for (let i = 0; i < 4; i++) {
        const bx = 66 + i * 12.5;
        sil += `<path d="M${bx} 76 L${bx + 6} 90 L${bx + 12} 76 Z"/>`;
      }
    }
    sil += `<path d="M40 34 L52 12 L64 34 Z"/>`;
    cut += `<circle cx="52" cy="60" r="7.4"/>`;
    cut += `<path d="M40 48 L64 44 L64 50 L42 54 Z"/>`;
  } else {
    // tail
    sil += `<path d="M34 120 C14 118 4 104 0 86 C10 92 20 96 30 100 Z"/>`;
    // legs
    sil += `<ellipse cx="52" cy="128" rx="11" ry="19"/>`;
    sil += `<ellipse cx="74" cy="126" rx="10" ry="17"/>`;
    // feet
    sil += `<ellipse cx="50" cy="146" rx="14" ry="6"/>`;
    sil += `<ellipse cx="75" cy="144" rx="13" ry="6"/>`;
    // body
    sil += `<ellipse cx="62" cy="100" rx="26" ry="32"/>`;
    sil += `<rect x="48" y="52" width="30" height="46" rx="14"/>`;
    // neck + head
    sil += `<ellipse cx="62" cy="34" rx="33" ry="31"/>`;
    // snout with jaw
    sil += `<path d="M66 22 H100 Q112 22 112 40 Q112 56 98 58 H66 Z"/>`;
    // back spikes
    sil += `<path d="M40 18 L52 -2 L62 18 Z"/>`;
    sil += `<path d="M30 30 L22 16 L40 22 Z"/>`;
    // arm
    sil += `<path d="M84 78 Q100 84 98 96 Q96 104 86 100 Q80 92 78 84 Z"/>`;
    if (teeth) {
      // teeth along jaw bottom edge
      for (let i = 0; i < 4; i++) {
        const bx = 68 + i * 11;
        sil += `<path d="M${bx} 52 L${bx + 5.5} 66 L${bx + 11} 52 Z"/>`;
      }
    }
    // eye cut + angry brow
    cut += `<circle cx="56" cy="26" r="7.6"/>`;
    cut += `<path d="M44 12 L68 8 L68 15 L46 20 Z"/>`;
    // nostril
    cut += `<circle cx="98" cy="28" r="2.6"/>`;
  }
  const maskId = `${id}-c`;
  const scale = w / (head ? 120 : 110);
  const tr = mirror
    ? `translate(${x + w} ${y}) scale(${-scale} ${scale})`
    : `translate(${x} ${y}) scale(${scale} ${scale})`;
  let body = `<g clip-path="url(#${maskId})">`;
  body += `<rect x="-10" y="-20" width="150" height="190" fill="${fill}"/>`;
  if (fill2) body += `<ellipse cx="70" cy="112" rx="15" ry="21" fill="${fill2}"/>`;
  body += `</g>`;
  if (stroke && sw > 0) body += `<g fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round">${sil}</g>`;
  // re-add the cut-outs in their own color (eye white / dark)
  const defs = `<clipPath id="${maskId}" clipPathUnits="userSpaceOnUse">${sil}</clipPath>`;
  // the mouth gap: paint cut shapes in eyeColor on top (they are not part of silhouette anyway since cut)
  return {
    svg: (o.outlineSoft ? `<g transform="${tr}" opacity="${opacity}" ${extra}><g fill="${o.outlineSoft}" stroke="${o.outlineSoft}" stroke-width="6" stroke-linejoin="round">${sil}</g></g>` : '') + `<g transform="${tr}" opacity="${opacity}" ${extra}>${body}</g>`,
    defs: defs,
    eye: `<g transform="${tr}" opacity="${opacity}"><g fill="${eye}">${cut}</g></g>`,
    eyeBg: (bg = '#0c0908') => `<g transform="${tr}" opacity="${opacity}">${cut.replace(/<circle cx="98" cy="28" r="2.6"\/>/, `<circle cx="98" cy="28" r="2.6"/>`)}</g>`.replace(/fill="#0a0707"/, `fill="${bg}"`),
    _sil: sil,
    all: null, h,
  };
}

/** convenience: returns svg + defs where eye is drawn separately (caller can layer) */
export function dino(x, y, w, o = {}) {
  const m = dinoMark(x, y, w, o);
  // optional: punch the eye with the background color instead of dark ink
  const eyeSvg = o.eyeBg ? m.eye.replace(/fill="#0a0707"/, `fill="${o.eyeBg}"`) : m.eye;
  return { svg: m.svg + eyeSvg, defs: m.defs, h: m.h };
}

export const DINO_PATH = '';

/* friendly profile head, fills ~120 x 110 */
export const DINO_HEAD = `
M6 96
C2 84 4 70 14 60
C20 54 28 50 36 49
C38 38 46 28 58 25
C70 22 82 27 87 37
C94 40 99 47 97 55
C96 61 91 65 85 65
C84 72 79 77 72 78
L70 86
C68 93 61 98 53 98
L44 98
C43 105 36 110 28 110
C20 110 14 106 12 99
Z`;

export function dinoScale(x, y, w, fill, opts = {}) {
  return dino(x, y, w, { ...opts, fill }).svg;
}

/* ---------- teeth row as a clip/path (used for teeth band) ---------- */
export function teethBand(x, y, w, h, fill, teeth = 9) {
  let d = `M${x} ${y}`;
  const tw = w / teeth;
  for (let i = 0; i < teeth; i++) {
    d += ` L${x + tw * (i + 0.5)} ${y + h} L${x + tw * (i + 1)} ${y}`;
  }
  d += ` L${x + w} ${y} L${x + w} ${y - 2} L${x} ${y - 2}Z`;
  return `<path d="${d}" fill="${fill}"/>`;
}

/* ---------- FRIGHT WORLD lockup ---------- */
export function lockup(cx, y, o = {}) {
  const {
    bigCap = 210, smallCap = 74, bigTrack = -0.015, smallTrack = 0.32,
    bigFill = 'url(#gHot)', smallFill = 'url(#gCream)', font = 'anton',
    gap = 18, bigStroke = null, bigStrokeW = 3, shadow = 0.5, depth = 0,
    opacity = 1, smallSize = null, extraBig = '', extraSmall = '',
  } = o;
  const big = text(font, { text: 'FRIGHT', cap: bigCap, tracking: bigTrack, x: cx, y, anchor: 'middle', fill: bigFill, stroke: bigStroke, strokeWidth: bigStrokeW, extra: extraBig });
  let sh = '';
  if (shadow > 0) {
    sh = text(font, { text: 'FRIGHT', cap: bigCap, tracking: bigTrack, x: cx + bigCap * 0.045, y: y + bigCap * 0.055, anchor: 'middle', fill: '#000', opacity: shadow }).svg;
  }
  let depthG = '';
  if (depth > 0) {
    for (let i = depth; i >= 1; i--) {
      depthG += text(font, { text: 'FRIGHT', cap: bigCap, tracking: bigTrack, x: cx - i * 1.6, y: y + i * 2.1, anchor: 'middle', fill: '#180d0a' }).svg;
    }
  }
  const sy = y + gap + smallCap;
  const small = text(font, { text: 'WORLD', cap: smallCap, tracking: smallTrack, x: cx, y: sy, anchor: 'middle', fill: smallFill, extra: extraSmall });
  return {
    svg: `<g opacity="${opacity}">${sh}${depthG}${big.svg}${small.svg}</g>`,
    bigWidth: big.width, smallWidth: small.width, bottom: sy,
  };
}

/* ---------- series badge: W in a shield + label ---------- */
export function badge(cx, cy, w, o = {}) {
  const {
    fill = 'url(#gHot)', stroke = '#0a0707', strokeW = 3, glow = 0, label = null,
    labelFill = '#0a0707', radius = 14, skew = -6, font = 'anton', labelSize = null, extra = '',
  } = o;
  const h = w * 1.12;
  const x = cx - w / 2, y = cy - h / 2;
  const sk = Math.tan((skew * Math.PI) / 180) * h;
  // shield outer
  const path = `M${x + sk} ${y}
     L${x + w + sk} ${y}
     L${x + w + sk - sk * 0.35} ${y + h * 0.72}
     Q${x + w / 2 + sk * 0.6} ${y + h * 1.06} ${x + sk * 0.35} ${y + h * 0.72} Z`;
  let s = '';
  if (glow) s += `<g filter="url(#soft8)" opacity="${glow}">${`<path d="${path}" fill="${fill}"/>`}</g>`;
  s += `<path d="${path}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeW}"/>`;
  if (label) {
    const lw = labelSize || w * 0.34;
    s += text(font, { text: label, cap: lw, x: cx + sk * 0.4, y: cy + lw * 0.52, anchor: 'middle', fill: labelFill }).svg;
  }
  return s;
}

/* ---------- circular emblem ring with text ---------- */
export function ring(cx, cy, r, color, width = 2, op = 1) {
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${color}" stroke-width="${width}" opacity="${op}"/>`;
}

export function dashedRing(cx, cy, r, color, width = 2, dash = '4 10', op = 1) {
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${color}" stroke-width="${width}" stroke-dasharray="${dash}" opacity="${op}"/>`;
}

/* lightning bolt */
export function bolt(x, y, w, fill) {
  const h = w * 2.1;
  return `<path transform="translate(${x} ${y}) scale(${w / 60} ${h / 120})" d="M34 0L2 66H26L18 120L58 44H32L48 0Z" fill="${fill}"/>`;
}

/* star burst / burst rays */
export function rays(cx, cy, r0, r1, n, color, op = 0.5, w = 3, rot = 0) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const a = rot + (i / n) * Math.PI * 2;
    s += `<line x1="${(cx + Math.cos(a) * r0).toFixed(1)}" y1="${(cy + Math.sin(a) * r0).toFixed(1)}" x2="${(cx + Math.cos(a) * r1).toFixed(1)}" y2="${(cy + Math.sin(a) * r1).toFixed(1)}" stroke="${color}" stroke-width="${w}"/>`;
  }
  return `<g opacity="${op}">${s}</g>`;
}

/* film strip */
export function filmstrip(x, y, w, h, color, frameH = null, op = 1) {
  const fh = frameH || h / 4;
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${color}" stroke-width="2" opacity="${op}"/>`;
  for (let yy = y; yy < y + h; yy += fh) {
    s += `<line x1="${x}" y1="${yy}" x2="${x + w}" y2="${yy}" stroke="${color}" stroke-width="1" opacity="${op * 0.55}"/>`;
  }
  s += `<rect x="${x}" y="${y}" width="${w * 0.05}" height="${h}" fill="${color}" opacity="${op * 0.5}"/>`;
  s += `<rect x="${x + w * 0.95}" y="${y}" width="${w * 0.05}" height="${h}" fill="${color}" opacity="${op * 0.5}"/>`;
  return s;
}
