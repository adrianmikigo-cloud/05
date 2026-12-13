import * as K from '../lib/kit.mjs';
import * as SH from '../lib/shapes.mjs';
import * as B from '../lib/brand.mjs';
import * as L from '../lib/layout.mjs';

export const meta = { id: 'p08', num: 8, slug: 'headery', note: 'Headery / title cards' };

export function build() {
  const { W, H, M } = L.SHEET;
  const { defs } = K.baseDefs();
  let s = L.sheetBody();
  s += L.sheetHeader(8, 'HEADERY / TITLE CARDS', 'karta tytułowa • intro serii • karta odcinka • endcard');
  let extra = '';

  const top = 372;
  const gap = 32;
  const cw = (W - M * 2 - gap) / 2;
  // two rows + inter-row gap + caption band must end above the footer rule
  const ch = Math.floor((H - 100 - 70 - top - gap - 84) / 2);

  // ---- A: main title card (big, cinematic)
  const A = { x: M, y: top, w: cw, h: ch };
  s += `<defs><clipPath id="clipA"><rect x="${A.x}" y="${A.y}" width="${A.w}" height="${A.h}"/></clipPath></defs>`;
  s += `<g clip-path="url(#clipA)">`;
  s += `<rect x="${A.x}" y="${A.y}" width="${A.w}" height="${A.h}" fill="url(#bgr)"/>`;
  s += K.glow(`<ellipse cx="${A.x + A.w * 0.5}" cy="${A.y + A.h * 0.58}" rx="${A.w * 0.42}" ry="${A.h * 0.3}" fill="#ff5a1f"/>`, 'soft', 0.42);
  s += K.grid(A.x, A.y, A.w, A.h, 60, '#ffffff', 0.02);
  // big FRIGHT WORLD
  const lkA = B.lockup({ cx: A.x + A.w / 2, y: A.y + A.h * 0.5, bigCap: 218, smallCap: 62, gap: 22, id: 'hdA', ruleGold: 46 });
  extra += lkA.defs;
  s += lkA.svg;
  s += K.text('barlowS', { text: 'ONE WORLD.   INFINITE STORIES.', size: 22, tracking: 0.42, x: A.x + A.w / 2, y: A.y + A.h * 0.5 + 140, anchor: 'middle', fill: '#9c8f83' }).svg;
  // film edges
  s += `<rect x="${A.x + 20}" y="${A.y + 20}" width="${A.w - 40}" height="2" fill="#c9974f" opacity="0.35"/>`;
  s += `<rect x="${A.x + 20}" y="${A.y + A.h - 22}" width="${A.w - 40}" height="2" fill="#c9974f" opacity="0.35"/>`;
  // corner marks
  s += K.corner(A.x + 16, A.y + 16, A.w - 32, A.h - 32, 28, '#f5e7c8', 2, 0.4);
  s += `</g>`;
  s += K.text('mono', { text: 'A / KARTA TYTUŁOWA — 16:9 • SAFE AREA', size: 17, tracking: 0.14, x: A.x, y: A.y + A.h + 30, fill: '#6b5c50' }).svg;

  // ---- B: series intro (FRIGHT NIGHT example)
  const Bx = { x: M + cw + gap, y: top, w: cw, h: ch };
  s += `<defs><clipPath id="clipB"><rect x="${Bx.x}" y="${Bx.y}" width="${Bx.w}" height="${Bx.h}"/></clipPath></defs>`;
  s += `<g clip-path="url(#clipB)">`;
  s += `<rect x="${Bx.x}" y="${Bx.y}" width="${Bx.w}" height="${Bx.h}" fill="#08060d"/>`;
  s += K.glow(`<ellipse cx="${Bx.x + Bx.w * 0.28}" cy="${Bx.y + Bx.h * 0.3}" rx="${Bx.w * 0.3}" ry="${Bx.h * 0.4}" fill="#7B4BFF"/>`, 'soft', 0.4);
  s += K.glow(`<ellipse cx="${Bx.x + Bx.w * 0.8}" cy="${Bx.y + Bx.h * 0.66}" rx="${Bx.w * 0.35}" ry="${Bx.h * 0.35}" fill="#17B3A3"/>`, 'soft', 0.18);
  // moon
  s += `<circle cx="${Bx.x + Bx.w * 0.22}" cy="${Bx.y + Bx.h * 0.36}" r="${Bx.h * 0.22}" fill="#f0e6c8" opacity="0.9"/>`;
  s += K.glow(`<circle cx="${Bx.x + Bx.w * 0.22}" cy="${Bx.y + Bx.h * 0.36}" r="${Bx.h * 0.22}" fill="#fff5d8"/>`, 'soft', 0.5);
  s += `<circle cx="${Bx.x + Bx.w * 0.22}" cy="${Bx.y + Bx.h * 0.36}" r="${Bx.h * 0.22}" fill="url(#moonCr)" opacity="0.4"/>`;
  // silhouette skyline (simple)
  let sky = '';
  let ax = Bx.x + Bx.w * 0.05;
  const groundY = Bx.y + Bx.h * 0.72;
  const blds = [[0.10, 0.16], [0.13, 0.1], [0.08, 0.22], [0.15, 0.14], [0.09, 0.26], [0.12, 0.2], [0.1, 0.12], [0.14, 0.18]];
  blds.forEach(([ww, hh], i) => {
    const bw = Bx.w * ww, bh = Bx.h * hh;
    sky += `<rect x="${ax}" y="${groundY - bh}" width="${bw}" height="${bh}" fill="#050308"/>`;
    ax += bw * 0.92;
  });
  s += sky;
  s += `<rect x="${Bx.x}" y="${groundY}" width="${Bx.w}" height="${Bx.h - (groundY - Bx.y)}" fill="#050308"/>`;
  // fog
  s += K.glow(`<ellipse cx="${Bx.x + Bx.w / 2}" cy="${groundY}" rx="${Bx.w * 0.5}" ry="${Bx.h * 0.06}" fill="#7B4BFF"/>`, 'soft8', 0.5);
  // series lockup
  s += K.text('anton', { text: 'FRIGHT', cap: 92, tracking: -0.012, x: Bx.x + Bx.w / 2, y: Bx.y + Bx.h * 0.52, anchor: 'middle', fill: 'url(#gCream)' }).svg;
  s += K.text('anton', { text: 'NIGHT', cap: 128, tracking: 0.16, x: Bx.x + Bx.w / 2, y: Bx.y + Bx.h * 0.52 + 128 + 10, anchor: 'middle', fill: '#7B4BFF' }).svg;
  s += `<rect x="${Bx.x + Bx.w / 2 - 90}" y="${Bx.y + Bx.h * 0.52 + 128 + 50}" width="180" height="2" fill="#c9974f" opacity="0.8"/>`;
  s += K.text('barlowS', { text: 'SERIA 02  ·  ODCINEK 07  ·  „NIE WRACAJ PO ZMROKU”', size: 20, tracking: 0.24, x: Bx.x + Bx.w / 2, y: Bx.y + Bx.h - 74, anchor: 'middle', fill: '#9c8f83' }).svg;
  s += `</g>`;
  s += K.text('mono', { text: 'B / INTRO SERII — WZÓR „FRIGHT + TEMAT”', size: 17, tracking: 0.14, x: Bx.x, y: Bx.y + Bx.h + 30, fill: '#6b5c50' }).svg;

  // ---- C: episode card
  const Cx = { x: M, y: top + ch + 84, w: cw, h: ch };
  s += `<defs><clipPath id="clipC"><rect x="${Cx.x}" y="${Cx.y}" width="${Cx.w}" height="${Cx.h}"/></clipPath></defs>`;
  s += `<g clip-path="url(#clipC)">`;
  s += `<rect x="${Cx.x}" y="${Cx.y}" width="${Cx.w}" height="${Cx.h}" fill="#0a0706"/>`;
  s += `<rect x="${Cx.x}" y="${Cx.y}" width="${Cx.w * 0.46}" height="${Cx.h}" fill="#140d09"/>`;
  s += K.glow(`<ellipse cx="${Cx.x + Cx.w * 0.23}" cy="${Cx.y + Cx.h * 0.6}" rx="${Cx.w * 0.2}" ry="${Cx.h * 0.4}" fill="#ff5a1f"/>`, 'soft', 0.3);
  const dg = SH.dino(Cx.x + Cx.w * 0.075, Cx.y + 64, Cx.w * 0.22, { fill: 'url(#gHot)', eyeBg: '#140d09' });
  extra += dg.defs;
  s += dg.svg;
  // right column text
  const tx = Cx.x + Cx.w * 0.5;
  s += K.text('mono', { text: 'ODCINEK 07 / SEZON 01', size: 19, tracking: 0.2, x: tx + 30, y: Cx.y + 86, fill: '#ff5a1f' }).svg;
  s += K.text('anton', { text: 'NIE WRACAJ', cap: 74, tracking: 0.01, x: tx + 30, y: Cx.y + 190, fill: '#f5e7c8' }).svg;
  s += K.text('anton', { text: 'PO ZMROKU', cap: 74, tracking: 0.01, x: tx + 30, y: Cx.y + 274, fill: 'url(#gHot)' }).svg;
  s += K.text('barlow', { text: 'Nowy odcinek w każdy piątek / 21:00', size: 24, x: tx + 30, y: Cx.y + 330, fill: '#9c8f83' }).svg;
  s += `<rect x="${tx + 30}" y="${Cx.y + 360}" width="${Cx.w * 0.36}" height="2" fill="#ffffff" opacity="0.1"/>`;
  s += K.text('mono', { text: 'FRIGHT NIGHT  ·  S01E07  ·  #NIEWRACAJPOZMROKU', size: 15, tracking: 0.08, x: tx + 30, y: Cx.y + 396, fill: '#6b5c50' }).svg;
  // play button
  s += `<circle cx="${Cx.x + Cx.w - 96}" cy="${Cx.y + Cx.h - 92}" r="46" fill="#ff5a1f"/>`;
  s += `<path d="M${Cx.x + Cx.w - 108} ${Cx.y + Cx.h - 114} L${Cx.x + Cx.w - 70} ${Cx.y + Cx.h - 92} L${Cx.x + Cx.w - 108} ${Cx.y + Cx.h - 70} Z" fill="#0a0706"/>`;
  s += `</g>`;
  s += K.text('mono', { text: 'C / KARTA ODCINKA — SERIA + NUMER + TYTUŁ', size: 17, tracking: 0.14, x: Cx.x, y: Cx.y + Cx.h + 30, fill: '#6b5c50' }).svg;

  // ---- D: endcard
  const Dx = { x: M + cw + gap, y: top + ch + 84, w: cw, h: ch };
  s += `<defs><clipPath id="clipD"><rect x="${Dx.x}" y="${Dx.y}" width="${Dx.w}" height="${Dx.h}"/></clipPath></defs>`;
  s += `<g clip-path="url(#clipD)">`;
  s += `<rect x="${Dx.x}" y="${Dx.y}" width="${Dx.w}" height="${Dx.h}" fill="#0b0807"/>`;
  s += K.glow(`<ellipse cx="${Dx.x + Dx.w / 2}" cy="${Dx.y + Dx.h * 0.62}" rx="${Dx.w * 0.4}" ry="${Dx.h * 0.3}" fill="#ff5a1f"/>`, 'soft', 0.3);
  const lkD = B.lockup({ cx: Dx.x + Dx.w / 2, y: Dx.y + Dx.h * 0.44, bigCap: 128, smallCap: 38, gap: 14, id: 'hdD', shadow: 0.5 });
  extra += lkD.defs;
  s += lkD.svg;
  s += K.text('barlowS', { text: 'NEXT EPISODE', size: 19, tracking: 0.4, x: Dx.x + Dx.w / 2, y: Dx.y + Dx.h * 0.44 + 128, anchor: 'middle', fill: '#9c8f83' }).svg;
  s += K.text('anton', { text: 'FRIDAY 21:00', cap: 46, tracking: 0.06, x: Dx.x + Dx.w / 2, y: Dx.y + Dx.h * 0.44 + 200, anchor: 'middle', fill: '#f5e7c8' }).svg;
  s += `<rect x="${Dx.x + Dx.w / 2 - 40}" y="${Dx.y + Dx.h - 96}" width="80" height="3" fill="#c9974f"/>`;
  s += K.text('barlow', { text: 'SUBSCRIBE  ·  @FRIGHTWORLD', size: 20, tracking: 0.2, x: Dx.x + Dx.w / 2, y: Dx.y + Dx.h - 58, anchor: 'middle', fill: '#6b5c50' }).svg;
  s += `</g>`;
  s += K.text('mono', { text: 'D / ENDCARD — CTA + NASTĘPNY ODCINEK', size: 17, tracking: 0.14, x: Dx.x, y: Dx.y + Dx.h + 30, fill: '#6b5c50' }).svg;

  const extraD = `<radialGradient id="moonCr" cx="35%" cy="35%" r="70%"><stop offset="0" stop-color="#b9a88a"/><stop offset="1" stop-color="#f0e6c8" stop-opacity="0"/></radialGradient>`;
  s += L.sheetFooter({ page: '08 / 12', note: 'Headery: karta tytułowa, intro serii, karta odcinka, endcard' });
  return K.S(W, H, L.sheetDefs(defs + extra + extraD), s);
}
export const grade = { bloom: 0.3, grain: 4, vignette: 0.3, q: 93 };
