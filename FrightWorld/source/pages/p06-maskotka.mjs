import * as K from '../lib/kit.mjs';
import * as SH from '../lib/shapes.mjs';
import * as L from '../lib/layout.mjs';

export const meta = { id: 'p06', num: 6, slug: 'maskotka', note: 'Maskotka / sygnet' };

export function build() {
  const { W, H, M } = L.SHEET;
  const { defs } = K.baseDefs();
  let s = L.sheetBody();
  s += L.sheetHeader(6, 'MASKOTKA & SYGNET', 'Rex „Fright” — bohater-uniwersum • wersje • siatka • zastosowania');
  let extra = '';

  const top = 372;
  // left: giant mascot presentation
  const lw = 1450, lh = 1240;
  s += L.panel(M, top, lw, lh, { bg: '#0d0908' });
  s += K.glow(`<ellipse cx="${M + lw / 2}" cy="${top + lh * 0.62}" rx="${lw * 0.42}" ry="${lh * 0.3}" fill="#ff5a1f"/>`, 'soft', 0.3);
  s += K.grid(M + 40, top + 90, lw - 80, lh - 190, 72, '#2fd4e8', 0.045);
  const mw = 620;
  const dg = SH.dino(M + lw / 2 - mw / 2 - 80, top + 190, mw, { fill: 'url(#gHot)', eyeBg: '#0d0908' });
  extra += dg.defs;
  s += K.glow(`<ellipse cx="${M + lw / 2}" cy="${top + lh - 190}" rx="${mw * 0.55}" ry="40" fill="#000"/>`, 'soft8', 0.75);
  s += dg.svg;
  s += K.text('mono', { text: 'REX „FRIGHT” / MASKOTKA GŁÓWNA / PROPORCJE 3:4', size: 18, tracking: 0.16, x: M + 44, y: top + 62, fill: '#6b5c50' }).svg;
  // callout lines
  const cxy = [
    ['GŁOWA', M + lw / 2 + 250, top + 420, '#2fd4e8'],
    ['OKO', M + lw / 2 + 82, top + 476, '#2fd4e8'],
    ['JAW / ZĘBY', M + lw / 2 + 330, top + 560, '#2fd4e8'],
    ['OGON', M + lw / 2 - 300, top + 990, '#2fd4e8'],
    ['STOPA', M + lw / 2 + 120, top + lh - 300, '#2fd4e8'],
  ];
  const lx = M + lw - 250;
  let ly = top + 380;
  cxy.forEach(([t, x1, y1, c]) => {
    s += K.line(x1, y1, lx - 20, ly, c, 1.4, 0.45);
    s += `<circle cx="${x1}" cy="${y1}" r="5" fill="${c}" opacity="0.9"/>`;
    s += K.text('monoB', { text: t, size: 16, tracking: 0.12, x: lx, y: ly + 5, fill: c }).svg;
    ly += 56;
  });
  s += K.text('barlow', { text: 'Maskotka jest integralną częścią marki — pojawia się w intro, endcardach i na plakatach. Nie modyfikować kształtu głowy ani zębów.', size: 24, x: M + 44, y: top + lh - 46, fill: '#6b5c50' }).svg;

  // right: variants grid 2x2 + notes
  const rx = M + lw + 44, rw = W - M - rx;
  const cellW = (rw - 28) / 2, cellH = 560;
  const variants = [
    ['A / PEŁEN KOLOR', '#ff5a1f', (x, y, w, h) => {
      const d = SH.dino(x + w / 2 - 150, y + 60, 300, { fill: 'url(#gHot)', eyeBg: '#120d0c' });
      extra += d.defs;
      return d.svg;
    }],
    ['B / NEGATYW', '#f5e7c8', (x, y, w, h) => {
      const d = SH.dino(x + w / 2 - 150, y + 60, 300, { fill: '#f5e7c8' });
      extra += d.defs;
      return d.svg;
    }],
    ['C / NAKLEJKA / OUTLINE', '#c9974f', (x, y, w, h) => {
      // sticker look: solid silhouette expanded behind = clean outer contour, no inner lines
      const d = SH.dino(x + w / 2 - 150, y + 60, 300, { fill: '#0c0908', outlineSoft: '#c9974f' });
      extra += d.defs;
      return d.svg;
    }],
    ['D / IKONA APLIKACJI', '#2fd4e8', (x, y, w, h) => {
      let o = `<rect x="${x + 40}" y="${y + 46}" width="${w - 80}" height="${h - 190}" rx="60" fill="#0d0908" stroke="#2a211d" stroke-width="2"/>`;
      const d = SH.dino(x + w / 2 - 125, y + 112, 250, { fill: 'url(#gHot)', eyeBg: '#0d0908' });
      extra += d.defs;
      o += d.svg;
      return o;
    }],
  ];
  variants.forEach(([label, accent, draw], i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = rx + col * (cellW + 28), y = top + row * (cellH + 28);
    s += L.panel(x, y, cellW, cellH, { bg: '#0c0908', label, accent });
    s += draw(x, y + 60, cellW, cellH);
  });
  s += K.text('barlow', { text: 'Zawsze używaj gotowych plików SVG z katalogu /assets. Minimalna szerokość maskotki: 48 px.', size: 22, x: rx, y: top + 2 * (cellH + 28) + 40, fill: '#6b5c50' }).svg;

  // bottom bar: usage
  const by = top + lh + 44;
  const bh = 350;
  if (by + bh < H - 110) {
    s += L.panel(M, by, W - M * 2, bh, { label: 'ZASTOSOWANIA MASKOTKI', accent: '#c9974f' });
    const items = ['INTRO 3–5 s', 'ENDCARD', 'PLAKAT', 'MINIATURA YT', 'NAKLEJKA', 'MERCH', 'AWATAR', 'WATERMARK'];
    const tw2 = (W - M * 2 - 88) / 8;
    items.forEach((t, i) => {
      const x = M + 44 + i * tw2;
      const y = by + 92;
      s += `<rect x="${x}" y="${y}" width="${tw2 - 18}" height="150" fill="#151010" stroke="#ffffff" stroke-opacity="0.06"/>`;
      const d = SH.dino(x + (tw2 - 18) / 2 - 32, y + 22, 64, { fill: i % 3 === 1 ? '#f5e7c8' : (i % 3 === 2 ? '#c9974f' : 'url(#gHot)'), eyeBg: '#151010' });
      extra += d.defs;
      s += d.svg;
      s += K.text('mono', { text: t, size: 13, tracking: 0.08, x: x + 8, y: y + 194, fill: '#8a7a6a' }).svg;
    });
  }

  s += L.sheetFooter({ page: '06 / 12', note: 'Maskotka Rex „Fright” + warianty sygnetu' });
  return K.S(W, H, L.sheetDefs(defs + extra), s);
}
export const grade = { bloom: 0.28, grain: 4, vignette: 0.3, q: 93 };
