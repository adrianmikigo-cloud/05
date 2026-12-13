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
  const hx = M, hy = top, hw = W - M * 2, hh = 830;
  s += L.panel(hx, hy, hw, hh, { bg: '#0d0908' });
  s += K.glow(`<ellipse cx="${hx + hw * 0.32}" cy="${hy + hh * 0.6}" rx="${hw * 0.4}" ry="${hh * 0.4}" fill="#ff5a1f"/>`, 'soft', 0.22);
  // huge FRIGHT WORLD glyph test
  s += K.text('anton', { text: 'FRIGHT', cap: 300, tracking: -0.015, x: hx + 90, y: hy + 420, fill: 'url(#gHot)' }).svg;
  s += K.text('barlowS', { text: 'AaBbCcDdEeFfGgHhIiJjKkLlMmNnOoPpQqRr 0123456789', size: 30, tracking: 0.02, x: hx + hw - 90, y: hy + 150, anchor: 'end', fill: '#f5e7c8' }).svg;
  s += K.text('barlowS', { text: 'SśSsZzŹźŻż ÓóĄąĆćĘęŁłŃń', size: 30, tracking: 0.02, x: hx + hw - 90, y: hy + 200, anchor: 'end', fill: '#c9974f' }).svg;
  s += K.text('mono', { text: 'FW-01  TIME 00:00:14:08  +48 720p', size: 22, tracking: 0.06, x: hx + hw - 90, y: hy + 250, anchor: 'end', fill: '#9c8f83' }).svg;
  // size ladder — labels above, samples share baseline
  const lad = [['DISPLAY', 150, 'anton'], ['H1', 104, 'anton'], ['H2', 72, 'anton'], ['LEAD', 46, 'barlow'], ['BODY', 32, 'barlow'], ['DATA', 22, 'mono']];
  let lx = hx + 90;
  const ly = hy + 620;
  lad.forEach(([n, sz, f]) => {
    const t = K.text(f, { text: f === 'mono' ? 'Aa1' : 'Aa', size: sz, x: lx, y: ly, fill: n === 'DISPLAY' ? 'url(#gHot)' : '#f0e6d6' });
    s += t.svg;
    s += K.text('mono', { text: n, size: 15, tracking: 0.14, x: lx, y: hy + 674, fill: '#6b5c50' }).svg;
    lx += f === 'anton' ? sz * 1.75 : f === 'barlow' ? sz * 2.1 : sz * 2.9;
  });
  s += `<rect x="${hx + 90}" y="${hy + 648}" width="${hw - 180}" height="1.5" fill="#ffffff" opacity="0.08"/>`;
  s += K.text('barlow', { text: 'Skala typograficzna — kolejne poziomy nagłówków wynikają z systemu 12 kolumn', size: 21, x: hx + 90, y: hy + hh - 30, fill: '#6b5c50' }).svg;

  // type-scale spec table fills the empty right of the hero
  const sx4 = hx + hw - 760, sy4 = hy + 380, sww = 660;
  s += `<line x1="${sx4}" y1="${sy4 - 26}" x2="${sx4 + sww}" y2="${sy4 - 26}" stroke="#ffffff" stroke-opacity="0.1"/>`;
  s += K.text('monoB', { text: 'SKALA / SCALE', size: 15, tracking: 0.18, x: sx4, y: sy4, fill: '#c9974f' }).svg;
  const scale = [
    ['DISPLAY', 'Anton', '150–250 px', 'plakaty, okładki'],
    ['H1', 'Anton', '96–120 px', 'tytuł odcinka'],
    ['H2', 'Anton', '48–72 px', 'sekcje, moduły'],
    ['LEAD', 'Barlow 500', '32–46 px', 'lead, podtytuł'],
    ['BODY', 'Barlow 400', '17–24 px', 'opisy, UI'],
    ['DATA', 'Mono 400', '11–15 px', 'timecode, kody'],
  ];
  scale.forEach(([k, f, sz, use], i) => {
    const yy4 = sy4 + 54 + i * 52;
    s += K.text('mono', { text: k, size: 13, tracking: 0.16, x: sx4, y: yy4, fill: '#5f5349' }).svg;
    s += K.text('barlow', { text: f, size: 19, x: sx4 + 180, y: yy4, fill: '#a89684' }).svg;
    s += K.text('mono', { text: sz, size: 13, tracking: 0.04, x: sx4 + 420, y: yy4, fill: '#8a7a6a' }).svg;
    s += K.text('barlow', { text: use, size: 17, x: sx4 + 420, y: yy4 + 20, fill: '#5f5349' }).svg;
    if (i < scale.length - 1) s += `<line x1="${sx4}" y1="${yy4 + 30}" x2="${sx4 + sww}" y2="${yy4 + 30}" stroke="#ffffff" stroke-opacity="0.05"/>`;
  });
  s += K.text('mono', { text: 'PRÓBKA KROJÓW / POLSKIE ZNAKI DIKRYTYCZNE', size: 18, tracking: 0.16, x: hx + 90, y: hy + 60, fill: '#6b5c50' }).svg;

  // ---- three typeface cards
  const cardY = hy + hh + 40, cardH = H - 100 - 44 - cardY, gap = 40;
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
    // mid-card: weight ladder + glyph counts fill the middle band
    const my4 = cardY + 470;
    const weights = i === 0 ? [['400', 1]] : i === 1 ? [['400', 0.62], ['500', 0.78], ['600', 0.9], ['700', 1]] : [['400', 0.62], ['500', 0.78], ['800', 1]];
    let wy4 = my4;
    weights.forEach(([wgt, amt]) => {
      s += K.text('mono', { text: wgt, size: 12, tracking: 0.1, x: x + 48, y: wy4, fill: '#5f5349' }).svg;
      s += K.text('barlowS', { text: 'Fright World — one world, infinite stories', size: 20, x: x + 110, y: wy4, fill: '#c9bba8', fillOpacity: 0.35 + amt * 0.65 }).svg;
      wy4 += 40;
    });
    s += `<line x1="${x + 48}" y1="${my4 + weights.length * 40 + 4}" x2="${x + cw - 48}" y2="${my4 + weights.length * 40 + 4}" stroke="#ffffff" stroke-opacity="0.06"/>`;
    // large glyph specimen closes the empty right half
    const gx4 = x + cw - 48, gy4 = my4 + weights.length * 40 + 8;
    const big = i === 0 ? 'R' : i === 1 ? 'a' : '{ }';
    s += K.text(i === 0 ? 'anton' : i === 1 ? 'barlowS' : 'monoB', { text: big, size: i === 2 ? 96 : 190, x: gx4, y: gy4 + (i === 2 ? 60 : 84), anchor: 'end', fill: f.accent, fillOpacity: 0.16 }).svg;
    s += K.text('mono', { text: 'Aa', size: 13, tracking: 0.1, x: gx4, y: gy4 + 120, anchor: 'end', fill: '#5f5349' }).svg;

    s += `<rect x="${x + 48}" y="${cardY + cardH - 152}" width="${cw - 96}" height="1.5" fill="#ffffff" opacity="0.1"/>`;
    // bottom strip: licence + language coverage
    s += K.text('mono', { text: 'OFL / FREE FOR COMMERCIAL USE', size: 15, tracking: 0.18, x: x + 48, y: cardY + cardH - 108, fill: f.accent }).svg;
    s += K.text('mono', { text: i === 0 ? 'PL + LATIN  ·  184 GLYFÓW' : i === 1 ? 'PL + LATIN EXT  ·  486 GLYFÓW' : 'PL + LATIN + CYFRY  ·  1 132 GLYFY', size: 15, tracking: 0.12, x: x + 48, y: cardY + cardH - 72, fill: '#6b5c50' }).svg;
  });

  s += L.sheetFooter({ page: '04 / 12', note: 'Rodzina krojów: Anton + Barlow Condensed + JetBrains Mono' });
  return K.S(W, H, L.sheetDefs(defs), s);
}
export const grade = { bloom: 0.26, grain: 4, vignette: 0.28, q: 93 };
