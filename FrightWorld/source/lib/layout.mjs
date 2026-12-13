import * as K from './kit.mjs';
import { capForWidth, measure } from './fonts.mjs';

export const SHEET = { W: 3840, H: 2160, M: 108, HEAD: 286, FOOT: 100 };

export function sheetDefs(extra = '') {
  const { defs } = K.baseDefs();
  return defs + `
<linearGradient id="sheetBg" x1="0" y1="0" x2="0.35" y2="1">
  <stop offset="0" stop-color="#120d0d"/><stop offset="0.5" stop-color="#0a0707"/><stop offset="1" stop-color="#060404"/>
</linearGradient>
<radialGradient id="sheetGlowA" cx="10%" cy="-6%" r="55%"><stop offset="0" stop-color="#ff5a1f" stop-opacity="0.12"/><stop offset="1" stop-color="#ff5a1f" stop-opacity="0"/></radialGradient>
<radialGradient id="sheetGlowB" cx="100%" cy="108%" r="60%"><stop offset="0" stop-color="#7a0f2b" stop-opacity="0.22"/><stop offset="1" stop-color="#7a0f2b" stop-opacity="0"/></radialGradient>
<pattern id="sheetGrid" width="80" height="80" patternUnits="userSpaceOnUse"><path d="M80 0H0V80" fill="none" stroke="#ffffff" stroke-opacity="0.018"/></pattern>
<linearGradient id="gMeta" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2fd4e8"/><stop offset="1" stop-color="#8dff5a"/></linearGradient>
${extra}`;
}

export function sheetHeader(n, title, sub, o = {}) {
  const { accent = '#ff5a1f', tag = 'PLANSZA PROPOZYCJI' } = o;
  const { W, M, HEAD } = SHEET;
  let s = '';
  // left brand block
  const cap = 78, ty = 148;
  s += `<rect x="${M}" y="${ty - cap}" width="8" height="${cap}" fill="${accent}"/>`;
  s += K.text('anton', { text: 'FRIGHT', cap, tracking: -0.015, x: M + 30, y: ty, fill: '#f5e7c8' }).svg;
  const wF = K.measure('anton', 'FRIGHT', cap / 0.859, -0.015);
  s += K.text('anton', { text: 'WORLD', cap: cap * 0.56, tracking: 0.32, x: M + 30 + wF + 16, y: ty, fill: accent }).svg;
  s += K.text('monoB', { text: String(n).padStart(2, '0'), size: 22, x: M + 30, y: ty + 58, fill: accent }).svg;
  s += K.text('barlowS', { text: tag, size: 20, tracking: 0.34, x: M + 78, y: ty + 58, fill: '#9c8f83' }).svg;

  // right title block
  s += K.text('barlowS', { text: 'FRIGHT WORLD // BRAND SHEET 2026', size: 20, tracking: 0.22, x: W - M, y: 112, anchor: 'end', fill: '#6b5c50' }).svg;
  s += K.text('anton', { text: title, cap: 92, tracking: 0.012, x: W - M, y: 232, anchor: 'end', fill: '#f5e7c8' }).svg;
  if (sub) s += K.text('barlow', { text: sub, size: 25, tracking: 0.04, x: W - M, y: 274, anchor: 'end', fill: '#9c8f83' }).svg;

  // divider + accent tick
  s += `<rect x="${M}" y="${HEAD - 6}" width="${W - M * 2}" height="2" fill="#ffffff" opacity="0.09"/>`;
  s += `<rect x="${M}" y="${HEAD - 8}" width="230" height="6" fill="${accent}"/>`;
  return s;
}

export function sheetFooter(o = {}) {
  const { note = '', page = '', accent = '#ff5a1f' } = o;
  const { W, H, M, FOOT } = SHEET;
  let s = '';
  const y = H - 58;
  s += `<rect x="${M}" y="${H - FOOT}" width="${W - M * 2}" height="2" fill="#ffffff" opacity="0.08"/>`;
  s += K.text('mono', { text: 'FRIGHT WORLD STUDIO — PLANSZE PROPOZYCJI / IDENTYFIKACJA WIZUALNA 4K', size: 20, tracking: 0.12, x: M, y, fill: '#6b5c50' }).svg;
  if (note) s += K.text('barlowM', { text: note, size: 22, tracking: 0.08, x: W / 2, y, anchor: 'middle', fill: '#9c8f83' }).svg;
  if (page) s += K.text('monoB', { text: page, size: 22, x: W - M, y, anchor: 'end', fill: accent }).svg;
  return s;
}

/** a clean card with number + title + body */
export function card(x, y, w, h, label, title, body, o = {}) {
  const { accent = '#ff5a1f', pad = 46, bg = '#120d0c', border = '#ffffff', borderOp = 0.09, titleSize = 44, bodySize = 25, label2 = null, icon = null } = o;
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${bg}"/>`;
  s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${border}" stroke-opacity="${borderOp}" stroke-width="1.5"/>`;
  s += `<rect x="${x}" y="${y}" width="${w}" height="6" fill="${accent}"/>`;
  if (label) s += K.text('monoB', { text: label, size: 21, tracking: 0.18, x: x + pad, y: y + pad + 12, fill: accent }).svg;
  if (icon) s += icon(x + w - pad - 20, y + pad - 6);
  let ty = y + pad + 74;
  if (title) {
    const lines = Array.isArray(title) ? title : [title];
    for (const tl of lines) { s += K.text('anton', { text: tl, size: titleSize, tracking: 0.01, x: x + pad, y: ty, fill: '#f0e6d6' }).svg; ty += titleSize * 1.06; }
  }
  if (body) {
    ty += 6;
    const blines = Array.isArray(body) ? body : [body];
    for (const bl of blines) { s += K.text('barlow', { text: bl, size: bodySize, tracking: 0.01, x: x + pad, y: ty, fill: '#9c8f83' }).svg; ty += bodySize * 1.42; }
  }
  if (label2) s += K.text('barlowM', { text: label2, size: 21, tracking: 0.12, x: x + pad, y: y + h - pad, fill: '#6b5c50' }).svg;
  return s;
}

/** background for a content sheet (outside header/footer) */
export function sheetBody(o = {}) {
  const { W, H } = SHEET;
  return `<rect width="${W}" height="${H}" fill="url(#sheetBg)"/><rect width="${W}" height="${H}" fill="url(#sheetGrid)"/><rect width="${W}" height="${H}" fill="url(#sheetGlowA)"/><rect width="${W}" height="${H}" fill="url(#sheetGlowB)"/>`;
}

/** content panel with border + optional label */
export function panel(x, y, w, h, o = {}) {
  const { bg = '#0e0a09', border = '#ffffff', bop = 0.08, label = null, accent = '#ff5a1f', labelColor = null, pad = 34 } = o;
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${bg}"/>`;
  s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${border}" stroke-opacity="${bop}" stroke-width="1.5"/>`;
  if (label) {
    s += `<rect x="${x + pad}" y="${y + pad - 12}" width="12" height="12" fill="${accent}"/>`;
    s += K.text('monoB', { text: label, size: 18, tracking: 0.16, x: x + pad + 24, y: y + pad + 1, fill: labelColor || accent }).svg;
  }
  return s;
}

/** small tag chip */
export function chip(x, y, text, o = {}) {
  const { color = '#ff5a1f', size = 18, padX = 16, padY = 30, fill = null, textColor = null } = o;
  const w = K.measure('monoB', text, size, 0.14) + padX * 2;
  let s = '';
  if (fill) s += `<rect x="${x}" y="${y - padY}" width="${w}" height="${padY + 14}" fill="${fill}"/>`;
  s += K.text('monoB', { text, size, tracking: 0.14, x: x + padX, y, fill: textColor || color }).svg;
  return { svg: s, w };
}
