import * as K from '../lib/kit.mjs';
import * as SH from '../lib/shapes.mjs';
import * as B from '../lib/brand.mjs';
import * as L from '../lib/layout.mjs';

export const meta = { id: 'p02', num: 2, slug: 'glowny-logotyp', note: 'Logotyp podstawowy' };

export function build() {
  const { W, H, M } = L.SHEET;
  const { defs } = K.baseDefs();
  let s = L.sheetBody();
  s += L.sheetHeader(2, 'GŁÓWNY LOGOTYP', 'znak podstawowy • proporcje • siatka • wersje kolorystyczne');

  const top = 372, leftW = 2320, rightX = M + leftW + 56, rightW = W - M - rightX;
  // ------- hero panel
  let hero = `<rect x="${M}" y="${top}" width="${leftW}" height="780" fill="#0d0908"/>`;
  hero += `<rect x="${M}" y="${top}" width="${leftW}" height="780" fill="none" stroke="#ffffff" stroke-opacity="0.07" stroke-width="1.5"/>`;
  hero += K.glow(`<ellipse cx="${M + leftW / 2}" cy="${top + 430}" rx="880" ry="330" fill="#ff5a1f"/>`, 'soft', 0.36);
  const lk = B.lockup({ cx: M + leftW / 2, y: top + 520, bigCap: 372, smallCap: 112, gap: 38, id: 'p2hero', ruleGold: 84, shadow: 0.6 });
  hero += lk.defs + lk.svg;
  hero += K.text('mono', { text: 'WARIANT PODSTAWOWY / HERO', size: 19, tracking: 0.2, x: M + 40, y: top + 740, fill: '#6b5c50' }).svg;
  s += hero;

  // ------- construction grid panel
  const gy = top + 816;
  let gridP = `<rect x="${M}" y="${gy}" width="${leftW}" height="500" fill="#0b0808"/>`;
  gridP += `<rect x="${M}" y="${gy}" width="${leftW}" height="500" fill="none" stroke="#ffffff" stroke-opacity="0.07" stroke-width="1.5"/>`;
  // technical grid behind the wordmark
  const gcx = M + leftW / 2 - 60, gby = gy + 350;
  gridP += K.grid(M + 60, gy + 100, leftW - 120, 320, 40, '#2fd4e8', 0.09);
  
  // outline only via stroke text
  gridP += K.text('anton', { text: 'FRIGHT', cap: 240, tracking: -0.015, x: gcx, y: gby, anchor: 'middle', fill: 'none', stroke: '#2fd4e8', strokeWidth: 2.6, strokeOpacity: 0.95 }).svg;
  gridP += K.text('anton', { text: 'WORLD', cap: 54, tracking: 0.32, x: gcx, y: gby + 34 + 54, anchor: 'middle', fill: 'none', stroke: '#2fd4e8', strokeWidth: 1.7, strokeOpacity: 0.9 }).svg;
  // guides: baseline, cap line, x-height band
  const wWidth = K.measure('anton', 'FRIGHT', 240 / 0.859, -0.015);
  const x0 = gcx - wWidth / 2, x1 = gcx + wWidth / 2;
  gridP += K.line(x0 - 40, gby, x1 + 40, gby, '#c9974f', 1.5, 0.9);
  gridP += K.line(x0 - 40, gby - 240, x1 + 40, gby - 240, '#c9974f', 1, 0.5);
  gridP += K.text('mono', { text: 'BASELINE', size: 16, x: x1 + 50, y: gby + 5, fill: '#c9974f' }).svg;
  gridP += K.text('mono', { text: 'CAP 240', size: 16, x: x1 + 50, y: gby - 235, fill: '#c9974f' }).svg;
  // measure arrows
  gridP += K.line(x0 - 22, gby - 240, x0 - 22, gby, '#9c8f83', 1.2, 0.8);
  gridP += K.text('mono', { text: 'H', size: 15, x: x0 - 44, y: gby - 120, anchor: 'middle', fill: '#9c8f83' }).svg;

  gridP += K.text('mono', { text: 'SIATKA KONSTRUKCYJNA / PROPORCJE 3:1 (CAP-FRIGHT : CAP-WORLD)', size: 19, tracking: 0.14, x: M + 40, y: gy + 456, fill: '#6b5c50' }).svg;
  s += gridP;

  // ------- right column
  let rc = '';
  rc += L.card(rightX, top, rightW, 380, 'KONCEPCJA', ['JEDNA', 'MARKA GLOBALNA'], [
    '„FRIGHT” = strach, dreszcz, moc',
    '„WORLD” = nieskończony wszechświat serii',
  ], { accent: '#ff5a1f', titleSize: 50, bodySize: 26 });
  rc += L.card(rightX, top + 406, rightW, 380, 'CHARAKTER', 'MOC I MROCZNOŚĆ', [
    'ciężki, kinowy krój bezszeryfowy',
    'kolor ognia przechodzący w głęboką czerwień',
    'spokojna rama z kremowym „WORLD”',
  ], { accent: '#c9974f', titleSize: 50, bodySize: 26 });

  // mini variants in right column
  const vY = top + 816, vH = 500;
  rc += `<rect x="${rightX}" y="${vY}" width="${rightW}" height="${vH}" fill="#0b0808"/>`;
  rc += `<rect x="${rightX}" y="${vY}" width="${rightW}" height="${vH}" fill="none" stroke="#ffffff" stroke-opacity="0.07" stroke-width="1.5"/>`;
  rc += K.text('monoB', { text: 'WARIANTY KOLORYSTYCZNE', size: 20, tracking: 0.16, x: rightX + 40, y: vY + 54, fill: '#ff5a1f' }).svg;
  const variants = [
    ['POZ.', '@ CMYK', '#ff5a1f'],
    ['NEG.', '@ CMYK', '#f5e7c8'],
    ['MONO', '1K', '#ffffff'],
  ];
  variants.forEach(([n, d, c], i) => {
    const bx = rightX + 28 + i * ((rightW - 56) / 3), bw2 = (rightW - 56) / 3 - 14, by = vY + 88;
    rc += `<rect x="${bx}" y="${by}" width="${bw2}" height="230" fill="${c === '#ffffff' ? '#141010' : (c === '#f5e7c8' ? '#0a0707' : '#0a0707')}"/>`;
    const small = K.text('anton', { text: 'FRIGHT', cap: 54, tracking: -0.01, x: bx + bw2 / 2, y: by + 120, anchor: 'middle', fill: c }).svg;
    rc += small;
    rc += K.text('anton', { text: 'WORLD', cap: 17, tracking: 0.3, x: bx + bw2 / 2, y: by + 168, anchor: 'middle', fill: c }).svg;
    rc += K.text('mono', { text: n, size: 16, x: bx + bw2 / 2, y: by + 268, anchor: 'middle', fill: '#9c8f83' }).svg;
  });
  rc += K.text('barlow', { text: 'wersje: pełna / monochromatyczna / negatyw', size: 20, x: rightX + 40, y: vY + vH - 40, fill: '#6b5c50' }).svg;
  s += rc;

  // foot spec strip
  const fy = gy + 526;
  const specs = [
    ['KRÓJ', 'ANTON / Barlow Condensed', '#ff5a1f'],
    ['KOLOR', '#FF5A1F → #7A0F2B', '#c9974f'],
    ['TAGLINE', 'ONE WORLD. INFINITE STORIES.', '#2fd4e8'],
    ['MARGINES', 'x = 0,25 · cap height', '#9c8f83'],
  ];
  s += `<rect x="${M}" y="${fy}" width="${W - M * 2}" height="168" fill="#100c0b"/>`;
  specs.forEach(([k, v, c], i) => {
    const bx = M + 48 + i * ((W - M * 2) / 4);
    s += K.text('mono', { text: k, size: 18, tracking: 0.18, x: bx, y: fy + 62, fill: c }).svg;
    s += K.text('barlowM', { text: v, size: 26, tracking: 0.02, x: bx, y: fy + 118, fill: '#e6d9c6' }).svg;
    if (i) s += `<rect x="${bx - 26}" y="${fy + 34}" width="1.5" height="96" fill="#ffffff" opacity="0.1"/>`;
  });

  s += L.sheetFooter({ page: '02 / 12', note: 'Propozycja 01 — „Ogień i Kość”' });
  return K.S(W, H, L.sheetDefs(defs), s);
}
export const grade = { bloom: 0.30, grain: 4, vignette: 0.3, q: 93 };
