import * as K from '../lib/kit.mjs';
import * as L from '../lib/layout.mjs';

export const meta = { id: 'p05', num: 5, slug: 'kolorystyka', note: 'Paleta kolorów' };

const PAL = [
  { name: 'EMBER', hex: '#FF5A1F', rgb: '255 90 31', cmyk: '0 78 88 0', role: 'kolor akcji / CTA', use: 'przyciski, akcenty, energia', c: '#FF5A1F', txt: '#0a0707' },
  { name: 'BLOOD', hex: '#7A0F2B', rgb: '122 15 43', cmyk: '29 100 62 55', role: 'kolor mroku / tła', use: 'tła sekcji, gradienty', c: '#7A0F2B', txt: '#f5e7c8' },
  { name: 'BONE', hex: '#C9974F', rgb: '201 151 79', cmyk: '21 40 76 3', role: 'metal / prestiż', use: 'linie, daty, detale', c: '#C9974F', txt: '#0a0707' },
  { name: 'CREAM', hex: '#F5E7C8', rgb: '245 231 200', cmyk: '4 8 22 0', role: 'tekst główny', use: 'tytuły, opisy', c: '#F5E7C8', txt: '#0a0707' },
  { name: 'ABYSS', hex: '#0A0707', rgb: '10 7 7', cmyk: '75 70 68 82', role: 'tło bazowe', use: 'interfejs, plakaty', c: '#0A0707', txt: '#f5e7c8' },
  { name: 'NEON CYAN', hex: '#2FD4E8', rgb: '47 212 232', cmyk: '67 0 9 0', role: 'akcent techniczny', use: 'dane, wykresy, linki', c: '#2FD4E8', txt: '#0a0707' },
  { name: 'VIOLET', hex: '#7B4BFF', rgb: '123 75 255', cmyk: '61 71 0 0', role: 'FRIGHT NIGHT', use: 'serie horror / tajemnica', c: '#7B4BFF', txt: '#f5e7c8' },
  { name: 'TOXIC', hex: '#8DFF5A', rgb: '141 255 90', cmyk: '48 0 78 0', role: 'status / sukces', use: 'gotowe, opublikowane', c: '#8DFF5A', txt: '#0a0707' },
];

export function build() {
  const { W, H, M } = L.SHEET;
  const { defs } = K.baseDefs();
  let s = L.sheetBody();
  s += L.sheetHeader(5, 'KOLORYSTYKA', 'paleta bazowa • gradienty • proporcje • dostępność');

  const top = 372;
  // main swatch row
  const sw = 8, gap = 24;
  const cw = (W - M * 2 - gap * (sw - 1)) / sw;
  const sh = 560;
  PAL.forEach((p, i) => {
    const x = M + i * (cw + gap);
    s += `<rect x="${x}" y="${top}" width="${cw}" height="${sh}" fill="${p.c}"/>`;
    s += `<rect x="${x}" y="${top + sh - 150}" width="${cw}" height="150" fill="${p.c}" opacity="0.6"/>`;
    // subtle grain on swatch
    s += K.text('anton', { text: p.name, cap: 30, tracking: 0.04, x: x + 26, y: top + 62, fill: p.txt }).svg;
    s += K.text('mono', { text: p.hex, size: 21, tracking: 0.04, x: x + 26, y: top + 110, fill: p.txt, fillOpacity: 0.82 }).svg;
    s += `<rect x="${x}" y="${top + sh + 2}" width="${cw}" height="4" fill="${p.c}"/>`;
    s += K.text('monoB', { text: p.name, size: 17, tracking: 0.12, x, y: top + sh + 44, fill: '#d8c8b0' }).svg;
    s += K.text('mono', { text: `RGB ${p.rgb}`, size: 14, tracking: 0.02, x, y: top + sh + 76, fill: '#6b5c50' }).svg;
    s += K.text('mono', { text: `CMYK ${p.cmyk}`, size: 14, tracking: 0.02, x, y: top + sh + 102, fill: '#6b5c50' }).svg;
    s += K.text('barlow', { text: p.role, size: 20, x, y: top + sh + 144, fill: '#b0a292' }).svg;
  });

  // second row: gradient specimens + ratio + a11y
  const ry = top + sh + 190;
  const rh = H - ry - 340;
  const g1w = 1900, g2w = 1080;
  // gradient 1
  s += L.panel(M, ry, g1w, rh, { label: 'GRADIENT GŁÓWNY — EMBER → BLOOD', accent: '#ff5a1f' });
  // gradient band uses its own def to avoid the grain filter banding

  s += `<rect x="${M + 40}" y="${ry + 90}" width="${g1w - 80}" height="${rh - 182}" fill="url(#gradShow)"/>`;
  s += K.text('mono', { text: 'EMBER → BLOOD', size: 15, tracking: 0.18, x: M + 64, y: ry + 132, fill: '#2a1409' }).svg;
  s += K.text('mono', { text: 'linear 90°  #FF8A3D 0%  ·  #FF5A1F 45%  ·  #7A0F2B 100%', size: 17, x: M + 40, y: ry + rh - 40, fill: '#6b5c50' }).svg;

  // ratio donut
  const dx = M + g1w + 40;
  s += L.panel(dx, ry, g2w, rh, { label: 'PROPORCJE 60 / 30 / 10', accent: '#c9974f' });
  const ccx = dx + 300, ccy = ry + rh / 2 + 12, rad = 118;
  const arc = (a0, a1, r, col, w) => {
    const p0 = [ccx + Math.cos((a0 - 90) * Math.PI / 180) * r, ccy + Math.sin((a0 - 90) * Math.PI / 180) * r];
    const p1 = [ccx + Math.cos((a1 - 90) * Math.PI / 180) * r, ccy + Math.sin((a1 - 90) * Math.PI / 180) * r];
    const large = a1 - a0 > 180 ? 1 : 0;
    return `<path d="M${p0[0].toFixed(1)} ${p0[1].toFixed(1)} A${r} ${r} 0 ${large} 1 ${p1[0].toFixed(1)} ${p1[1].toFixed(1)}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="butt"/>`;
  };
  s += arc(0.4, 216, rad, '#2b211d', 34);      // 60% dark backgrounds
  s += arc(216, 324, rad, '#7A0F2B', 34);      // 30% neutrals
  s += arc(324, 359.6, rad, '#FF5A1F', 34);    // 10% accent
  s += K.text('anton', { text: '60', cap: 44, x: ccx, y: ccy + 8, anchor: 'middle', fill: '#f5e7c8' }).svg;
  s += K.text('mono', { text: '30 / 10', size: 15, tracking: 0.1, x: ccx, y: ccy + 34, anchor: 'middle', fill: '#8a7a6a' }).svg;
  const legend = [
    ['60%', 'CIEMNE TŁO (ABYSS / BLOOD)', '#2b211d'],
    ['30%', 'NEUTRALNE (CREAM / BONE)', '#7A0F2B'],
    ['10%', 'AKCENT (EMBER / CYAN)', '#FF5A1F'],
  ];
  legend.forEach(([n, t, c], i) => {
    s += `<rect x="${ccx + 220}" y="${ccy - 90 + i * 72}" width="20" height="20" fill="${c}"/>`;
    s += K.text('anton', { text: n, cap: 30, x: ccx + 260, y: ccy - 70 + i * 72, fill: '#f0e6d6' }).svg;
    s += K.text('barlow', { text: t, size: 20, x: ccx + 260, y: ccy - 38 + i * 72, fill: '#6b5c50' }).svg;
  });

  // a11y + usage strip
  const uy = ry + rh + 40;
  const uw = (W - M * 2 - 80) / 3;
  const blocks = [
    ['DOSTĘPNOŚĆ', [['AA', 'tekst 4.5:1 na tle ABYSS'], ['AAA', 'CREAM na ABYSS: 15.8:1'], ['UI', 'min. 3:1 dla ikon']]],
    ['ZASTOSOWANIE', [['CTA', 'EMBER + ABYSS tekst'], ['LINKI', 'CYAN, podkreślenie'], ['STATUS', 'TOXIC / BLOOD']]],
    ['ZAKAZY', [['BRAK', 'neonów na tekście'], ['BRAK', 'tęczy i gradientów'], ['BRAK', 'kolorów spoza palety']]],
  ];
  const uy2 = ry + rh + 40;
  blocks.forEach(([t, rows], i) => {
    const x = M + i * (uw + 40);
    s += L.panel(x, uy2, uw, 196, { label: t, accent: ['#8DFF5A', '#2FD4E8', '#FF5A1F'][i] });
    rows.forEach(([k, v], j) => {
      s += K.text('monoB', { text: k, size: 16, x: x + 34, y: uy2 + 84 + j * 40, fill: '#9c8f83' }).svg;
      s += K.text('barlow', { text: v, size: 20, x: x + 128, y: uy2 + 84 + j * 40, fill: '#d8c8b0' }).svg;
    });
  });

  s += L.sheetFooter({ page: '05 / 12', note: 'Paleta FRIGHT WORLD — 8 kolorów bazowych' });
  const extra = `<pattern id="swatchGrain" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#000000"/><circle cx="2" cy="2" r="0.7" fill="#ffffff"/><circle cx="5" cy="4" r="0.5" fill="#ffffff"/></pattern><linearGradient id="gradShow" x1="0" y1="0" x2="1" y2="0.35"><stop offset="0" stop-color="#FF8A3D"/><stop offset="0.45" stop-color="#FF5A1F"/><stop offset="1" stop-color="#7A0F2B"/></linearGradient><linearGradient id="bandSheen" x1="0" y1="0" x2="0.6" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity="0.16"/><stop offset="0.42" stop-color="#ffffff" stop-opacity="0.02"/><stop offset="1" stop-color="#000000" stop-opacity="0.14"/></linearGradient>`;
  return K.S(W, H, L.sheetDefs(defs + extra), s);
}
export const grade = { bloom: 0, grain: 0, vignette: 0, q: 95, sat: 1.5, contrast: 1.0, sharpen: 0 };
