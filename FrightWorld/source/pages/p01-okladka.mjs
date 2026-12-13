import * as K from '../lib/kit.mjs';
import * as SH from '../lib/shapes.mjs';
import * as B from '../lib/brand.mjs';
import * as L from '../lib/layout.mjs';

export const meta = { id: 'p01', num: 1, slug: 'okladka', note: 'Okładka plansz' };

export function build() {
  const { W, H } = L.SHEET;
  const { defs, p } = K.baseDefs();
  let s = '';
  // backdrop
  s += `<rect width="${W}" height="${H}" fill="url(#sheetBg)"/>`;
  s += K.glow(`<ellipse cx="${W * 0.5}" cy="${H * 0.56}" rx="${W * 0.34}" ry="${H * 0.25}" fill="#ff5a1f"/>`, 'soft', 0.24);
  s += K.glow(`<circle cx="${W * 0.88}" cy="${H * 0.16}" r="420" fill="#2fd4e8"/>`, 'soft', 0.10);
  s += `<rect width="${W}" height="${H}" fill="url(#sheetGrid)"/>`;
  s += K.grid(L.SHEET.M, 120, W - L.SHEET.M * 2, H - 240, 160, '#ffffff', 0.018);
  // frame
  s += K.corner(96, 96, W - 192, H - 192, 70, '#c9974f', 3, 0.55);
  s += `<rect x="96" y="96" width="${W - 192}" height="${H - 192}" fill="none" stroke="#ffffff" stroke-opacity="0.05" stroke-width="2"/>`;

  // top brand bar
  s += K.text('anton', { text: 'FRIGHT', cap: 74, tracking: -0.012, x: 210, y: 300, fill: '#f5e7c8' }).svg;
  const wF = K.measure('anton', 'FRIGHT', 74 / 0.859, -0.012);
  s += K.text('anton', { text: 'WORLD', cap: 42, tracking: 0.3, x: 210 + wF + 14, y: 300, fill: '#ff5a1f' }).svg;
  s += K.text('mono', { text: 'BRAND SHEET 2026 / 4K', size: 22, tracking: 0.2, x: W - 210, y: 300, anchor: 'end', fill: '#9c8f83' }).svg;
  s += `<rect x="210" y="340" width="${W - 420}" height="2" fill="#ffffff" opacity="0.1"/>`;

  // ghost W behind everything
  s += `<g opacity="0.07">${K.text('anton', { text: 'W', cap: 1300, x: W * 0.5, y: 1690, anchor: 'middle', fill: '#2fd4e8' }).svg}</g>`;
  // main lockup — big
  const lk = B.lockup({ cx: W / 2 + 90, y: 1150, bigCap: 640, smallCap: 196, gap: 66, id: 'cov', depth: 0, ruleGold: 0, shadow: 0.62, bigFill: 'url(#gHot)', smallFill: 'url(#gCream)' });
  s += lk.defs;
  // mascot standing left of the lockup as brand ambassador
  const mw = 400;
  const mx = 420;
  const mGround = 1128;
  const dg = SH.dino(mx, mGround - mw * 1.5, mw, { fill: 'url(#gHot)', eyeBg: '#0b0808' });
  s += dg.defs;
  s += K.glow(`<ellipse cx="${mx + mw / 2}" cy="${mGround + 22}" rx="${mw * 0.62}" ry="26" fill="#000"/>`, 'soft8', 0.8);
  s += dg.svg;
  s += lk.svg;
  // big ghost W outline behind everything at right (very subtle brand texture)
  s += `<g opacity="0.10"><g transform="translate(0 0)">${K.text('anton', { text: 'W', cap: 1150, x: W * 0.5, y: 1600, anchor: 'middle', fill: '#2fd4e8' }).svg}</g></g>`;

  // tagline
  s += K.text('barlowS', { text: 'ONE WORLD.   INFINITE STORIES.', size: 58, tracking: 0.42, x: W / 2, y: 1460, anchor: 'middle', fill: '#9c8f83' }).svg;
  s += K.rule ? '' : '';
  s += `<rect x="${W / 2 - 130}" y="1512" width="260" height="3" fill="#c9974f" opacity="0.9"/>`;

  // three proposal lines
  const cards = [
    ['01', 'LOGOTYP', 'krój, proporcje, warianty', '#ff5a1f'],
    ['02', 'SYGNET', 'znak / ikona / awatar', '#2fd4e8'],
    ['03', 'SYSTEM SERII', 'odznaki i ramówki', '#c9974f'],
  ];
  cards.forEach(([n, t, d, c], i) => {
    const bw = 760, bh = 250, bx = W / 2 - (bw * 3 + 80 * 2) / 2 + i * (bw + 80), by = 1600;
    s += `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="#100c0b"/>`;
    s += `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="none" stroke="#ffffff" stroke-opacity="0.08" stroke-width="1.5"/>`;
    s += `<rect x="${bx}" y="${by}" width="${bw}" height="7" fill="${c}"/>`;
    s += K.text('monoB', { text: n, size: 26, x: bx + 52, y: by + 82, fill: c }).svg;
    s += K.text('anton', { text: t, cap: 54, tracking: 0.06, x: bx + 52, y: by + 148, fill: '#f0e6d6' }).svg;
    s += K.text('barlow', { text: d, size: 28, x: bx + 52, y: by + 200, fill: '#9c8f83' }).svg;
  });

  // footer
  s += L.sheetFooter({ page: '01 / 12', note: 'PLANSZE PROPOZYCJI — LOGO, HEADERY, NAPISY' });

  // side vertical text
  s += `<g transform="translate(${W - 108} ${H / 2}) rotate(90)">${K.text('mono', { text: 'FRIGHT WORLD STUDIO / BRAND IDENTITY / 4K', size: 20, tracking: 0.28, x: 0, y: 0, anchor: 'middle', fill: '#6b5c50' }).svg}</g>`;

  return K.S(W, H, L.sheetDefs(defs), s);
}
export const grade = { bloom: 0.34, grain: 4.5, vignette: 0.4, q: 93 };
