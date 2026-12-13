import * as K from '../lib/kit.mjs';
import * as SH from '../lib/shapes.mjs';
import * as B from '../lib/brand.mjs';
import * as L from '../lib/layout.mjs';

export const meta = { id: 'p03', num: 3, slug: 'warianty-logotypu', note: 'Warianty logotypu' };

export function build() {
  const { W, H, M } = L.SHEET;
  const { defs } = K.baseDefs();
  let s = L.sheetBody();
  s += L.sheetHeader(3, 'WARIANTY LOGOTYPU', 'podstawowy • poziomy • pionowy • sygnet • pełny lockup');
  let extra = '';

  const top = 352, gap = 40;
  const cw = (W - M * 2 - gap * 2) / 3;
  const ch = 596;

  const cards = [
    {
      label: 'A / PODSTAWOWY', title: 'STACKED', accent: '#ff5a1f',
      draw: (x, y, w, h) => {
        let o = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#0c0908"/>`;
        o += K.glow(`<ellipse cx="${x + w / 2}" cy="${y + h * 0.5}" rx="${w * 0.44}" ry="${h * 0.34}" fill="#ff5a1f"/>`, 'soft', 0.3);
        const lk = B.lockup({ cx: x + w / 2, y: y + h * 0.46, bigCap: 232, smallCap: 70, gap: 24, id: 'v1', ruleGold: 56 });
        extra += lk.defs;
        o += lk.svg;
        o += K.text('barlow', { text: 'podstawowa sygnatura marki', size: 24, x: x + 40, y: y + h - 46, fill: '#6b5c50' }).svg;
        return o;
      },
    },
    {
      label: 'B / POZIOMY', title: 'INLINE', accent: '#2fd4e8',
      draw: (x, y, w, h) => {
        let o = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#0c0908"/>`;
        o += K.glow(`<ellipse cx="${x + w / 2}" cy="${y + h * 0.5}" rx="${w * 0.46}" ry="${h * 0.22}" fill="#2fd4e8"/>`, 'soft', 0.12);
        const bw = w - 96;
        const capF = K.capForWidth('anton', 'FRIGHT', bw * 0.545, -0.015);
        const tw = K.text('anton', { text: 'FRIGHT', cap: capF, tracking: -0.015, x: x + 48, y: y + h / 2 + capF / 2, fill: 'url(#gCream)' });
        const capW = K.capForWidth('anton', 'WORLD', bw * 0.28, 0.28);
        const twd = K.text('anton', { text: 'WORLD', cap: capW, tracking: 0.28, x: x + 48 + tw.width + 26, y: y + h / 2 + capF / 2, fill: '#ff5a1f' });
        o += tw.svg + twd.svg;
        o += `<rect x="${x + 48}" y="${y + h - 92}" width="${w - 96}" height="2" fill="#ffffff" opacity="0.1"/>`;
        o += K.text('barlow', { text: 'do nagłówków, pasków i stopek', size: 24, x: x + 48, y: y + h - 46, fill: '#6b5c50' }).svg;
        return o;
      },
    },
    {
      label: 'C / PIONOWY', title: 'STACKED TIGHT', accent: '#c9974f',
      draw: (x, y, w, h) => {
        let o = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#0c0908"/>`;
        const cx = x + w / 2;
        const capF = 138, capW = 46;
        o += K.text('anton', { text: 'FRIGHT', cap: capF, tracking: -0.015, x: cx, y: y + 200, anchor: 'middle', fill: 'url(#gHot)' }).svg;
        o += K.text('anton', { text: 'WORLD', cap: capW, tracking: 0.3, x: cx, y: y + 200 + 30 + capW, anchor: 'middle', fill: 'url(#gCream)' }).svg;
        o += `<rect x="${cx - 90}" y="${y + 330}" width="180" height="2" fill="#c9974f" opacity="0.8"/>`;
        o += K.text('barlowS', { text: 'STUDIO', size: 24, tracking: 0.6, x: cx, y: y + 376, anchor: 'middle', fill: '#9c8f83' }).svg;
        o += K.text('barlow', { text: 'format kwadratowy / awatary', size: 24, x: x + 40, y: y + h - 46, fill: '#6b5c50' }).svg;
        return o;
      },
    },
    {
      label: 'D / SYGNET', title: 'MONOGRAM W', accent: '#2fd4e8',
      draw: (x, y, w, h) => {
        let o = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#0c0908"/>`;
        const cx = x + w / 2, cy = y + h / 2 - 20;
        o += K.glow(`<circle cx="${cx}" cy="${cy}" r="150" fill="#ff5a1f"/>`, 'soft', 0.28);
        // W mark from Anton W
        o += K.text('anton', { text: 'W', cap: 214, x: cx, y: cy + 107, anchor: 'middle', fill: 'url(#gHot)' }).svg;
        o += K.text('anton', { text: 'W', cap: 214, x: cx, y: cy + 107, anchor: 'middle', fill: 'none', stroke: '#0a0707', strokeWidth: 2, opacity: 0.4 }).svg;
        o += SH.dashedRing(cx, cy, 190, '#c9974f', 2, '3 14', 0.85);
        o += K.text('barlow', { text: 'ikona aplikacji / awatar', size: 24, x: x + 40, y: y + h - 46, fill: '#6b5c50' }).svg;
        return o;
      },
    },
    {
      label: 'E / PEŁNY LOCKUP', title: 'MARKA + MASKOTKA', accent: '#ff5a1f',
      draw: (x, y, w, h) => {
        let o = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#0c0908"/>`;
        o += K.glow(`<ellipse cx="${x + w / 2}" cy="${y + h * 0.5}" rx="${w * 0.46}" ry="${h * 0.3}" fill="#ff5a1f"/>`, 'soft', 0.26);
        const dg = SH.dino(x + w / 2 - 88, y + 56, 176, { fill: 'url(#gHot)' });
        extra += dg.defs;
        o += dg.svg;
        o += K.text('anton', { text: 'FRIGHT', cap: 76, tracking: -0.015, x: x + w / 2, y: y + 318, anchor: 'middle', fill: 'url(#gCream)' }).svg;
        o += K.text('anton', { text: 'WORLD', cap: 24, tracking: 0.32, x: x + w / 2, y: y + 358, anchor: 'middle', fill: '#ff5a1f' }).svg;
        o += K.text('barlow', { text: 'maskotka + nazwa / merch', size: 24, x: x + 40, y: y + h - 46, fill: '#6b5c50' }).svg;
        return o;
      },
    },
    {
      label: 'F / NEGATYW', title: 'INVERTED', accent: '#c9974f',
      draw: (x, y, w, h) => {
        let o = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#e8dcc6"/>`;
        const lk = B.lockup({ cx: x + w / 2, y: y + h * 0.46, bigCap: 214, smallCap: 64, gap: 22, id: 'v6', bigFill: '#121010', smallFill: '#7a0f2b', shadow: 0, ruleGold: 52 });
        extra += lk.defs;
        o += lk.svg;
        o += K.text('barlow', { text: 'na jasnych tłach i w druku', size: 24, x: x + 40, y: y + h - 46, fill: '#6b5c50' }).svg;
        return o;
      },
    },
  ];

  cards.forEach((c, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = M + col * (cw + gap), y = top + row * (ch + 44);
    s += L.panel(x, y, cw, ch, { label: c.label, accent: c.accent });
    s += c.draw(x, y + 76, cw, ch - 76);
    s += `<rect x="${x}" y="${y}" width="${cw}" height="7" fill="${c.accent}"/>`;
  });

  // bottom strip: rule of clear space
  const by = top + 2 * (ch + 44) + 6;
  const bh3 = H - 100 - 44 - by;
  if (bh3 > 200) {
    s += L.panel(M, by, W - M * 2, bh3, { label: 'STREFA OCHRONNA — CLEAR SPACE', accent: '#9c8f83' });
    const bx2 = M + 70;
    const lk = B.lockup({ cx: bx2 + 300, y: by + 122, bigCap: 84, smallCap: 24, gap: 8, id: 'cs', ruleGold: 22 });
    extra += lk.defs;
    // dashed safe-area frame around the lockup
    s += `<rect x="${bx2}" y="${by + 46}" width="600" height="160" fill="none" stroke="#2fd4e8" stroke-width="1.6" stroke-dasharray="8 10" opacity="0.55"/>`;
    s += lk.svg;
    s += K.text('mono', { text: 'X', size: 16, x: bx2 - 26, y: by + 130, fill: '#2fd4e8' }).svg;
    s += K.text('mono', { text: 'X', size: 16, x: bx2 + 26, y: by + 104, fill: '#2fd4e8' }).svg;
    s += `<rect x="${M + 780}" y="${by + 56}" width="2" height="130" fill="#ffffff" opacity="0.1"/>`;
    s += K.text('barlow', { text: 'Minimalny odstęp od krawędzi i innych elementów (X). Logo nie mniejsze niż 120 px szerokości w wersji cyfrowej.', size: 27, x: M + 830, y: by + 116, fill: '#9c8f83' }).svg;
    s += K.text('barlow', { text: 'Zakazane: rozciąganie, obracanie, zmiana kolorów poza paletą, dodawanie cieni, kadrowanie litery „F”.', size: 27, x: M + 830, y: by + 166, fill: '#6b5c50' }).svg;
    // usage matrix — which variant for which context
    const uy = by + 226;
    s += `<line x1="${M + 1}" y1="${uy}" x2="${W - M - 1}" y2="${uy}" stroke="#ffffff" stroke-opacity="0.07"/>`;
    const cols3 = [
      ['A / STACKED', 'główna komunikacja, okładki, endcard'],
      ['B / INLINE', 'nagłówki www, stopki, paski social'],
      ['C / PIONOWY', 'awatar, format 1:1, aplikacja'],
      ['D / SYGNET W', 'favicon, watermark, ikona'],
      ['E / Z MASKOTKĄ', 'merch, intro, plakaty dla dzieci'],
      ['F / NEGATYW', 'druk, jasne tła, faktury, presentacje'],
    ];
    const cw3 = (W - M * 2 - 140) / 6;
    cols3.forEach(([k, v], i) => {
      const cx3 = M + 70 + i * cw3;
      s += K.text('monoB', { text: k, size: 14, tracking: 0.14, x: cx3, y: uy + 46, fill: '#c9974f' }).svg;
      s += K.text('barlow', { text: v, size: 18, x: cx3, y: uy + 80, fill: '#8a7a6a' }).svg;
    });
  }

  s += L.sheetFooter({ page: '03 / 12', note: 'Sześć wariantów — jeden system' });
  return K.S(W, H, L.sheetDefs(defs + extra), s);
}
export const grade = { bloom: 0.28, grain: 4, vignette: 0.3, q: 93 };
