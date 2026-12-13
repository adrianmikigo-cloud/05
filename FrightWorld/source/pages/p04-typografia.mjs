import * as K from '../lib/kit.mjs';
import * as L from '../lib/layout.mjs';

export const meta = { id: 'p04', num: 4, slug: 'typografia', note: 'Typografia' };

export function build() {
  const { W, H, M } = L.SHEET;
  const { defs } = K.baseDefs();
  let s = L.sheetBody();
  s += L.sheetHeader(4, 'TYPOGRAFIA', 'anton jako głos marki • barlow condensed do treści • jetbrains mono do danych');

  const top = 372;
  // ---- hero type specimen
  const hx = M, hy = top, hw = W - M * 2, hh = 660;
  s += L.panel(hx, hy, hw, hh, { bg: '#0d0908' });
  s += K.glow(`<ellipse cx="${hx + hw * 0.32}" cy="${hy + hh * 0.6}" rx="${hw * 0.4}" ry="${hh * 0.4}" fill="#ff5a1f"/>`, 'soft', 0.22);
  // huge FRIGHT WORLD glyph test
  s += K.text('anton', { text: 'FRIGHT', cap: 250, tracking: -0.015, x: hx + 90, y: hy + 350, fill: 'url(#gHot)' }).svg;
  s += K.text('barlowS', { text: 'AaBbCcDdEeFfGgHhIiJjKkLlMmNnOoPpQqRr 0123456789', size: 30, tracking: 0.02, x: hx + hw - 90, y: hy + 150, anchor: 'end', fill: '#f5e7c8' }).svg;
  s += K.text('barlowS', { text: 'SśSsZzŹźŻż ÓóĄąĆćĘęŁłŃń', size: 30, tracking: 0.02, x: hx + hw - 90, y: hy + 200, anchor: 'end', fill: '#c9974f' }).svg;
  s += K.text('mono', { text: 'FW-01  TIME 00:00:14:08  +48 720p', size: 22, tracking: 0.06, x: hx + hw - 90, y: hy + 250, anchor: 'end', fill: '#9c8f83' }).svg;
  // size ladder — labels above, samples share baseline
  const lad = [['DISPLAY', 150, 'anton'], ['H1', 104, 'anton'], ['H2', 72, 'anton'], ['LEAD', 46, 'barlow'], ['BODY', 32, 'barlow'], ['DATA', 22, 'mono']];
  let lx = hx + 90;
  const ly = hy + 512;
  lad.forEach(([n, sz, f]) => {
    const t = K.text(f, { text: f === 'mono' ? 'Aa1' : 'Aa', size: sz, x: lx, y: ly, fill: n === 'DISPLAY' ? 'url(#gHot)' : '#f0e6d6' });
    s += t.svg;
    s += K.text('mono', { text: n, size: 15, tracking: 0.14, x: lx, y: hy + 566, fill: '#6b5c50' }).svg;
    lx += f === 'anton' ? sz * 1.75 : f === 'barlow' ? sz * 2.1 : sz * 2.9;
  });
  s += `<rect x="${hx + 90}" y="${hy + 540}" width="${hw - 180}" height="1.5" fill="#ffffff" opacity="0.08"/>`;
  s += K.text('barlow', { text: 'Skala typograficzna — kolejne poziomy nagłówków wynikają z systemu 12 kolumn', size: 21, x: hx + 90, y: hy + hh - 30, fill: '#6b5c50' }).svg;
  s += K.text('mono', { text: 'PRÓBKA KROJÓW / POLSKIE ZNAKI DIKRYTYCZNE', size: 18, tracking: 0.16, x: hx + 90, y: hy + 60, fill: '#6b5c50' }).svg;

  // ---- three typeface cards
  const cardY = top + 700, cardH = 660, gap = 40;
  const cw = (W - M * 2 - gap * 2) / 3;
  const faces = [
    {
      name: 'ANTON', role: 'DISPLAY / NAGŁÓWKI', accent: '#ff5a1f',
      sample: (x, y, w) => K.text('anton', { text: 'FRIGHT', cap: 96, tracking: -0.01, x: x + 48, y: y + 300, fill: '#f5e7c8' }).svg +
        K.text('barlow', { text: 'Anton Regular — Google Fonts, licencja OFL', size: 24, x: x + 48, y: y + 360, fill: '#9c8f83' }).svg +
        K.text('barlow', { text: 'Wagi: 400 · logo, nagłówki, plakaty, tytuły odcinków', size: 24, x: x + 48, y: y + 400, fill: '#6b5c50' }).svg,
    },
    {
      name: 'BARLOW CONDENSED', role: 'TEKST / UI', accent: '#2fd4e8',
      sample: (x, y, w) => K.text('barlowS', { text: 'One world.', size: 84, tracking: 0.01, x: x + 48, y: y + 300, fill: '#f5e7c8' }).svg +
        K.text('barlow', { text: 'Barlow Condensed — 400 / 500 / 600 / 700 · OFL', size: 24, x: x + 48, y: y + 360, fill: '#9c8f83' }).svg +
        K.text('barlow', { text: 'Interfejs, opisy, napisy, listy odcinków, przyciski', size: 24, x: x + 48, y: y + 400, fill: '#6b5c50' }).svg,
    },
    {
      name: 'JETBRAINS MONO', role: 'DANE / METRYKI', accent: '#8dff5a',
      sample: (x, y, w) => K.text('monoB', { text: 'FW-2026', size: 62, tracking: 0.04, x: x + 48, y: y + 300, fill: '#f5e7c8' }).svg +
        K.text('barlow', { text: 'JetBrains Mono — 400 / 500 / 800 · OFL', size: 24, x: x + 48, y: y + 360, fill: '#9c8f83' }).svg +
        K.text('barlow', { text: 'Timecode, kody odcinków, parametry ujęć, hasła', size: 24, x: x + 48, y: y + 400, fill: '#6b5c50' }).svg,
    },
  ];
  faces.forEach((f, i) => {
    const x = M + i * (cw + gap);
    s += L.panel(x, cardY, cw, cardH, { label: f.role, accent: f.accent });
    s += `<rect x="${x}" y="${cardY}" width="${cw}" height="7" fill="${f.accent}"/>`;
    s += K.text('barlowS', { text: f.name, size: 30, tracking: 0.22, x: x + 48, y: cardY + 130, fill: f.accent }).svg;
    s += f.sample(x, cardY, cw);
    s += `<rect x="${x + 48}" y="${cardY + cardH - 190}" width="${cw - 96}" height="1.5" fill="#ffffff" opacity="0.1"/>`;
    // character set strip
    s += K.text('mono', { text: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', size: 17, tracking: 0.06, x: x + 48, y: cardY + cardH - 148, fill: '#9c8f83' }).svg;
    s += K.text('mono', { text: 'abcdefghijklmnopqrstuvwxyz', size: 17, tracking: 0.06, x: x + 48, y: cardY + cardH - 116, fill: '#6b5c50' }).svg;
    s += K.text('mono', { text: '0123456789  ĄĆĘŁŃÓŚŹŻ', size: 17, tracking: 0.06, x: x + 48, y: cardY + cardH - 84, fill: '#6b5c50' }).svg;
    s += K.text('mono', { text: 'OFL / FREE FOR COMMERCIAL USE', size: 15, tracking: 0.18, x: x + 48, y: cardY + cardH - 40, fill: f.accent }).svg;
  });

  s += L.sheetFooter({ page: '04 / 12', note: 'Rodzina krojów: Anton + Barlow Condensed + JetBrains Mono' });
  return K.S(W, H, L.sheetDefs(defs), s);
}
export const grade = { bloom: 0.26, grain: 4, vignette: 0.28, q: 93 };
