import * as K from '../lib/kit.mjs';
import * as SH from '../lib/shapes.mjs';
import * as L from '../lib/layout.mjs';

export const meta = { id: 'p11', num: 11, slug: 'aplikacja-ui', note: 'Zastosowanie w aplikacji' };

/** mini app window mock: sidebar + dashboard */
function appWindow(x, y, w, h, o = {}) {
  const { title = 'FRIGHT WORLD STUDIO', nav = ['Dashboard', 'Serie', 'Bohaterowie', 'Historie', 'Ujęcia', 'Wideo'], active = 0, accent = '#ff5a1f' } = o;
  let s = '';
  s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#0b0808"/>`;
  s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#ffffff" stroke-opacity="0.09"/>`;
  // top bar
  s += `<rect x="${x}" y="${y}" width="${w}" height="54" fill="#100b0a"/>`;
  s += `<rect x="${x}" y="${y}" width="${w}" height="54" fill="none" stroke="#ffffff" stroke-opacity="0.06"/>`;
  [0, 1, 2].forEach(i => { s += `<circle cx="${x + 24 + i * 18}" cy="${y + 27}" r="5" fill="#ffffff" opacity="${0.2 - i * 0.05}"/>`; });
  s += K.text('mono', { text: `${title}  —  PRODUKCJA`, size: 11, tracking: 0.1, x: x + 92, y: y + 32, fill: '#8a7a6a' }).svg;
  s += K.text('mono', { text: '4K  ·  AES-256', size: 10, tracking: 0.08, x: x + w - 18, y: y + 32, anchor: 'end', fill: '#5c5047' }).svg;
  // sidebar
  const sw = Math.round(w * 0.19);
  s += `<rect x="${x}" y="${y + 54}" width="${sw}" height="${h - 54}" fill="#0e0a09"/>`;
  s += `<rect x="${x}" y="${y + 54}" width="${sw}" height="${h - 54}" fill="none" stroke="#ffffff" stroke-opacity="0.05"/>`;
  // mini logo in sidebar
  s += K.text('anton', { text: 'FRIGHT', cap: 17, tracking: -0.01, x: x + 16, y: y + 92, fill: '#f5e7c8' }).svg;
  s += K.text('anton', { text: 'WORLD', cap: 8, tracking: 0.3, x: x + 16 + 50, y: y + 92, fill: accent }).svg;
  nav.forEach((n, i) => {
    const ny = y + 128 + i * 34;
    if (i === active) {
      s += `<rect x="${x + 8}" y="${ny - 15}" width="${sw - 16}" height="26" fill="${accent}" opacity="0.16"/>`;
      s += `<rect x="${x + 8}" y="${ny - 15}" width="3" height="26" fill="${accent}"/>`;
    }
    s += K.text('barlow', { text: n, size: 13, x: x + 22, y: ny, fill: i === active ? '#f5e7c8' : '#6b5c50' }).svg;
  });
  // main dashboard
  const mx = x + sw + 18, my = y + 74, mw = w - sw - 36, mh = h - 94;
  s += K.text('anton', { text: 'DASHBOARD', cap: 22, tracking: 0.02, x: mx, y: my + 22, fill: '#f0e6d6' }).svg;
  s += K.text('barlow', { text: 'Wszystkie serie i produkcje w jednym miejscu', size: 12, x: mx, y: my + 42, fill: '#6b5c50' }).svg;
  // stat tiles
  const stats = [['SERIE', '08'], ['BOHATEROWIE', '24'], ['PROJEKTY', '17'], ['ROLKI', '63']];
  const stw = (mw - 30) / 4;
  stats.forEach(([lbl, val], i) => {
    const bx = mx + i * (stw + 10);
    s += `<rect x="${bx}" y="${my + 58}" width="${stw}" height="66" fill="#120d0b"/>`;
    s += `<rect x="${bx}" y="${my + 58}" width="${stw}" height="2" fill="${accent}" opacity="${0.9 - i * 0.2}"/>`;
    s += K.text('mono', { text: lbl, size: 8.5, tracking: 0.12, x: bx + 10, y: my + 78, fill: '#6b5c50' }).svg;
    s += K.text('anton', { text: val, cap: 26, tracking: 0.02, x: bx + 10, y: my + 112, fill: '#f5e7c8' }).svg;
  });
  // production rows
  const rows = [['FRIGHT FIGHT', 'S01E04 — „Ostatnia runda”', 'RENDER', '#E2401F', 72], ['FRIGHT NIGHT', 'S01E07 — „Nie wracaj po zmroku”', 'SCENARIUSZ', '#7B4BFF', 38], ['FRIGHT SPEED', 'S01E02 — „Nitro”', 'GOTOWE', '#2FD4E8', 100]];
  rows.forEach(([ser, ep, st, col, pct], i) => {
    const ry2 = my + 142 + i * 58;
    s += `<rect x="${mx}" y="${ry2}" width="${mw}" height="48" fill="#100b0a"/>`;
    s += `<rect x="${mx}" y="${ry2}" width="3" height="48" fill="${col}"/>`;
    s += K.text('barlowS', { text: ser, size: 14, tracking: 0.1, x: mx + 16, y: ry2 + 20, fill: '#f0e6d6' }).svg;
    s += K.text('barlow', { text: ep, size: 11, x: mx + 16, y: ry2 + 37, fill: '#6b5c50' }).svg;
    s += `<rect x="${mx + mw * 0.62}" y="${ry2 + 22}" width="${mw * 0.22}" height="4" fill="#241a17"/>`;
    s += `<rect x="${mx + mw * 0.62}" y="${ry2 + 22}" width="${mw * 0.22 * pct / 100}" height="4" fill="${col}"/>`;
    s += K.text('mono', { text: st, size: 9, tracking: 0.1, x: mx + mw - 12, y: ry2 + 27, anchor: 'end', fill: col }).svg;
  });
  // series badge strip
  const names = [['FIGHT', '#E2401F'], ['NIGHT', '#7B4BFF'], ['CRAZY', '#FFC21F'], ['MYSTERY', '#17B3A3'], ['ACTION', '#FF7A1A'], ['LEGENDS', '#C9974F'], ['SPEED', '#2FD4E8'], ['SPACE', '#8DFF5A']];
  names.forEach(([n, c], i) => {
    const bx = mx + i * ((mw) / 8);
    s += `<rect x="${bx + 2}" y="${my + 330}" width="${(mw / 8) - 8}" height="40" fill="${c}" opacity="0.16"/>`;
    s += `<rect x="${bx + 2}" y="${my + 330}" width="2" height="40" fill="${c}"/>`;
    s += K.text('mono', { text: n, size: 8, tracking: 0.05, x: bx + 10, y: my + 355, fill: c }).svg;
  });

  // recent materials gallery
  const gy = my + 392;
  s += K.text('mono', { text: 'OSTATNIE MATERIAŁY', size: 9, tracking: 0.14, x: mx, y: gy + 12, fill: '#6b5c50' }).svg;
  const tiles = [['FIGHT', '#E2401F'], ['NIGHT', '#7B4BFF'], ['SPEED', '#2FD4E8'], ['LEGENDS', '#C9974F'], ['SPACE', '#8DFF5A'], ['MYSTERY', '#17B3A3']];
  const n6 = tiles.length, tw2 = (mw - (n6 - 1) * 8) / n6;
  const thg = Math.max(0, mh - (gy - my) - 64);
  tiles.forEach(([n, c], i) => {
    const bx = mx + i * (tw2 + 8);
    s += `<rect x="${bx}" y="${gy + 24}" width="${tw2}" height="${thg}" fill="#100b0a"/>`;
    s += `<rect x="${bx}" y="${gy + 24}" width="${tw2}" height="${thg * 0.66}" fill="#080606"/>`;
    s += K.glow(`<circle cx="${bx + tw2 / 2}" cy="${gy + 24 + thg * 0.33}" r="${tw2 * 0.2}" fill="${c}"/>`, 'soft8', 0.5);
    s += `<rect x="${bx}" y="${gy + 24}" width="${tw2}" height="2" fill="${c}" opacity="0.7"/>`;
    s += K.text('mono', { text: n, size: 8, tracking: 0.08, x: bx + 8, y: gy + 24 + thg - 10, fill: '#8a7a6a' }).svg;
  });
  return s;
}

export function build() {
  const { W, H, M } = L.SHEET;
  const { defs } = K.baseDefs();
  let s = L.sheetBody();
  s += L.sheetHeader(11, 'APLIKACJA / UI', 'jak marka żyje w produkcie • dashboard • storyboard • edytor rolek • mobile');
  let extra = '';

  const top = 372;
  // ---- desktop dashboard
  const dw = 2160, dh = Math.round(dw * 0.52);
  s += appWindow(M, top, dw, dh, {});
  s += K.text('mono', { text: 'A / PANEL GŁÓWNY — DASHBOARD (DESKTOP)', size: 16, tracking: 0.14, x: M, y: top + dh + 32, fill: '#6b5c50' }).svg;

  // ---- storyboard / editor window (stacked right)
  const ex = M + dw + 44;
  const ew = W - M - ex;
  const cardH = Math.round((dh - 24) / 2);

  // storyboard card
  s += `<rect x="${ex}" y="${top}" width="${ew}" height="${cardH}" fill="#0b0808"/>`;
  s += `<rect x="${ex}" y="${top}" width="${ew}" height="${cardH}" fill="none" stroke="#ffffff" stroke-opacity="0.08"/>`;
  s += `<rect x="${ex}" y="${top}" width="${ew}" height="40" fill="#100b0a"/>`;
  s += K.text('mono', { text: 'STORYBOARD — KARTA ODCINKA', size: 11, tracking: 0.1, x: ex + 16, y: top + 26, fill: '#8a7a6a' }).svg;
  const cards = [
    ['SC. 01', '#ff5a1f', 0.72, 'UJĘCIE OTWARCIA', 'Rex wchodzi do studia', 'WIDE'],
    ['SC. 02', '#c9974f', 0.38, 'ZBLIŻENIE', 'twarz / detal oczu', 'CU'],
    ['SC. 03', '#2fd4e8', 0.55, 'RUCH KAMERY', 'najazd na ekran', 'DOLLY'],
    ['SC. 04', '#7B4BFF', 0.78, 'CIĘCIE', 'reakcja / cliffhanger', 'CUT'],
  ];
  const sbw = (ew - 40 - 3 * 8) / 4;
  const sbh = cardH - 74;
  cards.forEach(([n, c, pos, kind, desc, tag], i) => {
    const bx = ex + 20 + i * (sbw + 8), by = top + 60;
    s += `<rect x="${bx}" y="${by}" width="${sbw}" height="${sbh}" fill="#120d0b"/>`;
    s += `<rect x="${bx}" y="${by}" width="${sbw}" height="${sbh}" fill="none" stroke="#ffffff" stroke-opacity="0.06"/>`;
    s += `<rect x="${bx}" y="${by}" width="${sbw}" height="${sbh * 0.52}" fill="#0a0706"/>`;
    s += K.glow(`<circle cx="${bx + sbw * 0.5}" cy="${by + sbh * 0.26}" r="${sbw * 0.24}" fill="${c}"/>`, 'soft8', 0.55);
    s += `<circle cx="${bx + sbw * 0.5}" cy="${by + sbh * 0.26}" r="${sbw * 0.15}" fill="${c}" opacity="0.9"/>`;
    s += K.text('monoB', { text: n, size: 9, tracking: 0.12, x: bx + 6, y: by + 14, fill: c }).svg;
    s += K.text('mono', { text: '02:4s', size: 8.5, x: bx + 6, y: by + sbh - 8, fill: '#5c5047' }).svg;
    s += `<rect x="${bx}" y="${by + sbh * 0.52}" width="${sbw}" height="2" fill="${c}" opacity="0.6"/>`;
    // shot spec block fills the lower half of the card
    const ix = bx + 8, iy = by + sbh * 0.52 + 22;
    s += K.text('monoB', { text: kind, size: 8.5, tracking: 0.12, x: ix, y: iy, fill: '#c9bba8' }).svg;
    s += `<rect x="${ix}" y="${iy + 8}" width="34" height="1" fill="${c}" opacity="0.7"/>`;
    s += K.text('barlow', { text: desc, size: 11, x: ix, y: iy + 26, fill: '#8a7a6a' }).svg;
    s += `<rect x="${ix}" y="${by + sbh - 44}" width="26" height="12" fill="none" stroke="${c}" stroke-opacity="0.5"/>`;
    s += K.text('mono', { text: tag, size: 7, tracking: 0.06, x: ix + 4, y: by + sbh - 35, fill: c }).svg;
    s += `<rect x="${ix}" y="${by + sbh - 18}" width="${sbw - 16}" height="2" fill="#ffffff" opacity="0.08"/>`;
    s += `<rect x="${ix}" y="${by + sbh - 18}" width="${(sbw - 16) * pos}" height="2" fill="${c}" opacity="0.7"/>`;
  });

  // timeline editor card
  const ty2 = top + cardH + 24;
  const cardH2 = Math.round((dh - 24) / 2);
  s += `<rect x="${ex}" y="${ty2}" width="${ew}" height="${cardH2}" fill="#0b0808"/>`;
  s += `<rect x="${ex}" y="${ty2}" width="${ew}" height="${cardH2}" fill="none" stroke="#ffffff" stroke-opacity="0.08"/>`;
  s += `<rect x="${ex}" y="${ty2}" width="${ew}" height="40" fill="#100b0a"/>`;
  s += K.text('mono', { text: 'EDYTOR ROLEK — 9:16 / 1080×1920', size: 11, tracking: 0.1, x: ex + 16, y: ty2 + 26, fill: '#8a7a6a' }).svg;
  const pvh = cardH2 - 84, pvw = pvh * 9 / 16;
  const pvy = ty2 + 52;
  s += `<rect x="${ex + 18}" y="${pvy}" width="${pvw}" height="${pvh}" fill="#0a0706" stroke="#2a211d"/>`;
  s += K.glow(`<ellipse cx="${ex + 18 + pvw / 2}" cy="${pvy + pvh / 2}" rx="${pvw * 0.42}" ry="${pvh * 0.2}" fill="#ff5a1f"/>`, 'soft', 0.42);
  s += K.text('anton', { text: 'FRIGHT', cap: pvw * 0.15, tracking: -0.012, x: ex + 18 + pvw / 2, y: pvy + pvh * 0.44, anchor: 'middle', fill: '#f5e7c8' }).svg;
  s += K.text('anton', { text: 'FIGHT', cap: pvw * 0.2, tracking: 0.04, x: ex + 18 + pvw / 2, y: pvy + pvh * 0.64, anchor: 'middle', fill: 'url(#gHot)' }).svg;
  const tlx = ex + 18 + pvw + 22, tlw = ew - (pvw + 76);
  const lanes = [['WIDEO', '#ff5a1f'], ['NAPISY', '#2fd4e8'], ['MUZYKA', '#8DFF5A'], ['VO', '#c9974f']];
  const laneH = (pvh - 12) / 4;
  lanes.forEach(([n, c], i) => {
    const ly = pvy + 6 + i * laneH;
    s += `<rect x="${tlx}" y="${ly}" width="${tlw}" height="${laneH - 6}" fill="#100b0a"/>`;
    s += `<rect x="${tlx}" y="${ly}" width="${tlw}" height="${laneH - 6}" fill="none" stroke="#ffffff" stroke-opacity="0.04"/>`;
    s += K.text('mono', { text: n, size: 8, tracking: 0.1, x: tlx + 8, y: ly + 14, fill: '#5c5047' }).svg;
    const n2 = 2 + (i % 3);
    let cx2 = tlx + 62;
    const innerW = tlw - 74;
    for (let k = 0; k < n2; k++) {
      const cw2 = innerW / n2 - 8;
      s += `<rect x="${cx2}" y="${ly + 4}" width="${cw2}" height="${laneH - 14}" fill="${c}" opacity="${0.22 + (k % 2) * 0.1}"/>`;
      s += `<rect x="${cx2}" y="${ly + 4}" width="${cw2}" height="${laneH - 14}" fill="none" stroke="${c}" stroke-opacity="0.45"/>`;
      cx2 += cw2 + 8;
    }
  });
  const phx = tlx + tlw * 0.42;
  s += `<rect x="${phx}" y="${pvy}" width="2" height="${pvh}" fill="#ff5a1f"/>`;
  s += `<circle cx="${phx + 1}" cy="${pvy}" r="5" fill="#ff5a1f"/>`;
  s += K.text('mono', { text: '00:00:07:12', size: 10, x: ex + ew - 18, y: ty2 + cardH2 - 14, anchor: 'end', fill: '#6b5c50' }).svg;

  // ---- mobile strip
  const my2 = top + dh + 66;
  const mobH = H - my2 - 170;
  if (mobH > 330) {
    s += L.panel(M, my2, W - M * 2, mobH, { label: 'B / MOBILE — PANEL PRODUCENTA', accent: '#2fd4e8' });
    // three phones
    const phw = Math.min(230, (mobH - 110) * 0.5), phh = phw * 2.05;
    const py2 = my2 + 76;
    [0, 1, 2].forEach(i => {
      const px2 = M + 70 + i * (phw + 46);
      s += `<rect x="${px2}" y="${py2}" width="${phw}" height="${phh}" rx="26" fill="#080606" stroke="#2a211d" stroke-width="2"/>`;
      s += `<rect x="${px2 + 6}" y="${py2 + 6}" width="${phw - 12}" height="${phh - 12}" rx="22" fill="#0d0908"/>`;
      s += `<rect x="${px2 + phw / 2 - 26}" y="${py2 + 10}" width="52" height="8" rx="4" fill="#2a211d"/>`;
      if (i === 0) {
        s += K.text('anton', { text: 'FRIGHT', cap: 16, tracking: -0.01, x: px2 + 16, y: py2 + 52, fill: '#f5e7c8' }).svg;
        s += K.text('anton', { text: 'WORLD', cap: 8, tracking: 0.3, x: px2 + 16 + 47, y: py2 + 52, fill: '#ff5a1f' }).svg;
        s += `<rect x="${px2 + 16}" y="${py2 + 70}" width="${phw - 32}" height="46" fill="#151010"/>`;
        s += K.text('mono', { text: 'SERIE', size: 8, x: px2 + 24, y: py2 + 86, fill: '#6b5c50' }).svg;
        s += K.text('anton', { text: '08', cap: 18, x: px2 + 24, y: py2 + 108, fill: '#f5e7c8' }).svg;
        s += `<rect x="${px2 + 16}" y="${py2 + 124}" width="${phw - 32}" height="46" fill="#151010"/>`;
        s += K.text('mono', { text: 'ROLKI', size: 8, x: px2 + 24, y: py2 + 140, fill: '#6b5c50' }).svg;
        s += K.text('anton', { text: '63', cap: 18, x: px2 + 24, y: py2 + 162, fill: '#f5e7c8' }).svg;
        s += `<rect x="${px2 + 16}" y="${py2 + 186}" width="${phw - 32}" height="120" fill="#151010"/>`;
        s += K.text('mono', { text: 'OSTATNIE', size: 8, x: px2 + 24, y: py2 + 202, fill: '#6b5c50' }).svg;
        s += `<rect x="${px2 + 24}" y="${py2 + 212}" width="${phw - 48}" height="34" fill="#1f1512"/>`;
        s += `<rect x="${px2 + 24}" y="${py2 + 252}" width="${phw - 48}" height="34" fill="#1f1512"/>`;
      } else if (i === 1) {
        s += `<rect x="${px2 + 8}" y="${py2 + 22}" width="${phw - 16}" height="${phh - 40}" fill="#0a0706"/>`;
        s += K.glow(`<ellipse cx="${px2 + phw / 2}" cy="${py2 + phh * 0.5}" rx="${phw * 0.36}" ry="${phh * 0.18}" fill="#ff5a1f"/>`, 'soft', 0.4);
        s += K.text('anton', { text: 'FRIGHT', cap: phw * 0.16, tracking: -0.012, x: px2 + phw / 2, y: py2 + phh * 0.42, anchor: 'middle', fill: '#f5e7c8' }).svg;
        s += K.text('anton', { text: 'NIGHT', cap: phw * 0.16, tracking: 0.1, x: px2 + phw / 2, y: py2 + phh * 0.5, anchor: 'middle', fill: '#7B4BFF' }).svg;
        s += `<rect x="${px2 + 20}" y="${py2 + phh - 74}" width="${phw - 40}" height="3" fill="#fff" opacity="0.2"/>`;
        s += `<rect x="${px2 + 20}" y="${py2 + phh - 74}" width="${(phw - 40) * 0.4}" height="3" fill="#ff5a1f"/>`;
        s += K.text('mono', { text: '9:16 / PODGLĄD', size: 7.5, x: px2 + 20, y: py2 + phh - 40, fill: '#6b5c50' }).svg;
      } else {
        s += K.text('mono', { text: 'STORYBOARD', size: 9, x: px2 + 16, y: py2 + 46, fill: '#8a7a6a' }).svg;
        [0, 1, 2].forEach(k => {
          s += `<rect x="${px2 + 16}" y="${py2 + 58 + k * 56}" width="${phw - 32}" height="48" fill="#151010"/>`;
          s += `<rect x="${px2 + 16}" y="${py2 + 58 + k * 56}" width="48" height="48" fill="#1f1512"/>`;
          s += K.text('mono', { text: `SC.0${k + 1}`, size: 7.5, x: px2 + 72, y: py2 + 76 + k * 56, fill: '#8a7a6a' }).svg;
          s += K.text('mono', { text: `${(k + 1) * 2}s`, size: 7.5, x: px2 + 72, y: py2 + 92 + k * 56, fill: '#5c5047' }).svg;
        });
      }
      s += `<rect x="${px2 + phw / 2 - 34}" y="${py2 + phh - 14}" width="68" height="6" rx="3" fill="#2a211d"/>`;
    });
    // notes next to phones
    const nx = M + 70 + 3 * (phw + 46) + 20;
    s += K.text('anton', { text: 'MOBILE FIRST', cap: 44, tracking: 0.02, x: nx, y: my2 + 148, fill: '#f5e7c8' }).svg;
    const notes = ['dashboard i statystyki', 'podgląd rolek w pionie', 'storyboard w kieszeni', 'te same serie i postacie'];
    notes.forEach((n, i) => {
      s += `<rect x="${nx}" y="${my2 + 188 + i * 42}" width="9" height="9" fill="#2fd4e8"/>`;
      s += K.text('barlow', { text: n, size: 21, x: nx + 24, y: my2 + 199 + i * 42, fill: '#9c8f83' }).svg;
    });
    // spec table fills the wide right half of the panel
    const tx2 = nx + 780, tw2 = W - M - 60 - tx2;
    s += `<line x1="${tx2 - 40}" y1="${my2 + 84}" x2="${tx2 - 40}" y2="${my2 + mobH - 46}" stroke="#ffffff" stroke-opacity="0.08"/>`;
    s += K.text('monoB', { text: 'SPECYFIKACJA UI', size: 15, tracking: 0.18, x: tx2, y: my2 + 104, fill: '#c9974f' }).svg;
    const specs = [
      ['SIATKA', '12 kolumn · gutter 24 px'],
      ['PROMIEŃ', '4 / 8 / 26 px (karty / przyciski / telefony)'],
      ['TYPOGRAFIA', 'Anton 48–96 · Barlow 15–21 · Mono 9–13'],
      ['TŁO', 'ABYSS #0A0707 + poświata EMBER 30%'],
      ['STANY', 'aktywny EMBER · sukces TOXIC · info CYAN'],
    ];
    specs.forEach(([k, v], i) => {
      const yy2 = my2 + 148 + i * 42;
      s += K.text('mono', { text: k, size: 12, tracking: 0.14, x: tx2, y: yy2, fill: '#5f5349' }).svg;
      s += K.text('barlow', { text: v, size: 19, x: tx2, y: yy2 + 24, fill: '#a89684' }).svg;
    });
  }

  s += L.sheetFooter({ page: '11 / 12', note: 'Marka w interfejsie aplikacji' });
  return K.S(W, H, L.sheetDefs(defs + extra), s);
}
export const grade = { bloom: 0.28, grain: 4, vignette: 0.28, q: 93 };
