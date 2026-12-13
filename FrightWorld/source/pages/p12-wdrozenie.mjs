import * as K from '../lib/kit.mjs';
import * as SH from '../lib/shapes.mjs';
import * as B from '../lib/brand.mjs';
import * as L from '../lib/layout.mjs';

export const meta = { id: 'p12', num: 12, slug: 'wdrozenie', note: 'Wdrożenie marki' };

export function build() {
  const { W, H, M } = L.SHEET;
  const { defs } = K.baseDefs();
  let s = L.sheetBody();
  s += L.sheetHeader(12, 'WDROŻENIE MARKI', 'checklista • pliki źródłowe • zasady • kolejne kroki');
  let extra = '';

  const top = 372;
  // left: big closing lockup
  const lw = 1560;
  const lh = 1388;
  s += L.panel(M, top, lw, lh, { bg: '#0d0908' });
  s += K.glow(`<ellipse cx="${M + lw / 2}" cy="${top + lh * 0.52}" rx="${lw * 0.34}" ry="${lh * 0.24}" fill="#ff5a1f"/>`, 'soft', 0.3);
  const lk = B.lockup({ cx: M + lw / 2, y: top + lh * 0.5, bigCap: 300, smallCap: 90, gap: 30, id: 'end', ruleGold: 70 });
  extra += lk.defs;
  s += lk.svg;
  s += K.text('barlowS', { text: 'ONE WORLD.   INFINITE STORIES.', size: 32, tracking: 0.4, x: M + lw / 2, y: top + lh * 0.5 + 190, anchor: 'middle', fill: '#9c8f83' }).svg;
  s += `<rect x="${M + lw / 2 - 90}" y="${top + lh - 118}" width="180" height="3" fill="#c9974f" opacity="0.9"/>`;
  s += K.text('mono', { text: 'FRIGHT WORLD STUDIO  ·  2026  ·  BRAND IDENTITY v1.0', size: 18, tracking: 0.18, x: M + lw / 2, y: top + lh - 70, anchor: 'middle', fill: '#6b5c50' }).svg;
  // mascots flanking
  const md1 = SH.dino(M + 90, top + lh - 440, 220, { fill: 'url(#gHot)', eyeBg: '#0d0908' });
  const md2 = SH.dino(M + lw - 310, top + lh - 440, 220, { fill: 'url(#gHot)', eyeBg: '#0d0908', mirror: true });
  extra += md1.defs + md2.defs;
  s += md1.svg + md2.svg;

  // right: three stacked cards fill the full column height
  const rx = M + lw + 44, rw = W - M - rx;
  const ch = (lh - 2 * 25) / 3;
  s += L.card(rx, top, rw, ch, 'CHECKLISTA MARKI', ['GOTOWE', 'DO WDROŻENIA'], [
    'logo + warianty + sygnet',
    'maskotka w 4 wersjach',
    'paleta, typografia, siatka',
    'headery, napisy, social',
  ], { accent: '#8DFF5A', titleSize: 46, bodySize: 26, label2: '23 / 23 PLANSZE  ·  SVG + PNG + JPG' });
  s += L.card(rx, top + ch + 25, rw, ch, 'ZASADY MARKI', '5 REGUŁ', [
    '1 · logo zawsze na ciemnym tle',
    '2 · min. pole ochronne = wysokość W',
    '3 · akcent EMBER maks. 10% kadru',
    '4 · nagłówki tylko Anton / Barlow',
    '5 · maskotka nigdy nie zasłania logo',
  ], { accent: '#c9974f', titleSize: 40, bodySize: 22, label2: 'STOSUJ ZAWSZE — BEZ WYJĄTKÓW' });
  s += L.card(rx, top + 2 * (ch + 25), rw, ch, 'PLIKI ŹRÓDŁOWE', 'PAKIET / 4K', [
    '23 plansze 4K (JPG) + SVG',
    'fonty OFL w katalogu /fonts',
    'generator: /source (Node)',
    'eksport PNG 1×, 2×, 4×',
  ], { accent: '#2fd4e8', titleSize: 46, bodySize: 26, label2: 'PAKIET: FRIGHT-WORLD-plansze-4K.zip' });

  // bottom: 3 steps
  const by = top + lh + 26;
  const bh = H - by - 116;
  if (bh > 120) {
    const steps = [
      ['01', 'WDROŻENIE NA STRONĘ', 'logo SVG, favicon, og-image, kolory w CSS'],
      ['02', 'KANAŁY', 'avatar 1:1, banner, miniatury YT, szablony rolek'],
      ['03', 'PRODUKCJA', 'intro/outro z maskotką, niższe trzecie, credity'],
    ];
    steps.forEach(([n, t, d], i) => {
      const x = M + i * ((W - M * 2 - 80) / 3 + 40);
      const sh = Math.min(bh, 176);
      const sw3 = (W - M * 2 - 80) / 3;
      s += `<rect x="${x}" y="${by}" width="${sw3}" height="${sh}" fill="#100c0b"/>`;
      s += `<rect x="${x}" y="${by}" width="6" height="${sh}" fill="${['#ff5a1f', '#2fd4e8', '#c9974f'][i]}"/>`;
      s += K.text('monoB', { text: n, size: 21, x: x + 38, y: by + 48, fill: ['#ff5a1f', '#2fd4e8', '#c9974f'][i] }).svg;
      s += K.text('anton', { text: t, cap: 32, tracking: 0.03, x: x + 38, y: by + 104, fill: '#f0e6d6' }).svg;
      s += K.text('barlow', { text: d, size: 19, x: x + 38, y: by + 140, fill: '#8a7a6a' }).svg;
    });
  }

  s += L.sheetFooter({ page: '12 / 23', note: 'Dziękuję — FRIGHT WORLD' });
  return K.S(W, H, L.sheetDefs(defs + extra), s);
}
export const grade = { bloom: 0.3, grain: 4, vignette: 0.3, q: 93 };
