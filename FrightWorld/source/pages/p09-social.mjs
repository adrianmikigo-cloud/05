import * as K from '../lib/kit.mjs';
import * as SH from '../lib/shapes.mjs';
import * as B from '../lib/brand.mjs';
import * as L from '../lib/layout.mjs';

export const meta = { id: 'p09', num: 9, slug: 'social-media', note: 'Formaty social' };

export function build() {
  const { W, H, M } = L.SHEET;
  const { defs } = K.baseDefs();
  let s = L.sheetBody();
  s += L.sheetHeader(9, 'FORMATY SOCIAL', '9:16 rolka • 1:1 post • 16:9 miniatura • awatar • banner kanału');
  let extra = '';

  const top = 372;
  const colGap = 44;
  // columns: 9:16 (430) | 1:1 (430) | 16:9 (rest)
  const rw = 430, rh = Math.round(rw * 16 / 9);
  const rx = M, ry = top;
  const sw = 430, sx = rx + rw + colGap, sy = top + 60;
  const tx = sx + sw + colGap, ty = top;
  const tw = W - M - tx, th = Math.round(tw * 9 / 16);

  // ---------- 9:16 reel
  s += `<defs><clipPath id="reelClip"><rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" rx="26"/></clipPath></defs>`;
  s += `<g clip-path="url(#reelClip)">`;
  s += `<rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" fill="url(#bgr)"/>`;
  s += K.glow(`<ellipse cx="${rx + rw / 2}" cy="${ry + rh * 0.58}" rx="${rw * 0.46}" ry="${rh * 0.26}" fill="#ff5a1f"/>`, 'soft', 0.4);
  const dg = SH.dino(rx + rw / 2 - 120, ry + rh * 0.24, 240, { fill: 'url(#gHot)', eyeBg: '#0c0807' });
  extra += dg.defs;
  s += dg.svg;
  const lkR = B.lockup({ cx: rx + rw / 2, y: ry + rh * 0.6, bigCap: 100, smallCap: 30, gap: 10, id: 'reel', shadow: 0.55 });
  extra += lkR.defs;
  s += lkR.svg;
  s += K.text('barlowS', { text: 'ODC. 01  ·  NOWY SERIAL AI', size: 17, tracking: 0.28, x: rx + rw / 2, y: ry + rh * 0.76, anchor: 'middle', fill: '#f5e7c8' }).svg;
  s += `<rect x="${rx}" y="${ry}" width="${rw}" height="84" fill="url(#fadeDown)" opacity="0.75"/>`;
  s += K.text('mono', { text: '@FRIGHTWORLD', size: 16, tracking: 0.1, x: rx + 22, y: ry + 48, fill: '#f5e7c8' }).svg;
  s += `<circle cx="${rx + rw - 36}" cy="${ry + 40}" r="12" fill="none" stroke="#f5e7c8" stroke-width="2" opacity="0.7"/>`;
  s += `<path d="M${rx + rw - 42} ${ry + 33} l9 7 l-9 6 z" fill="#f5e7c8" opacity="0.7"/>`;
  s += `<rect x="${rx}" y="${ry + rh - 190}" width="${rw}" height="190" fill="#000" opacity="0.4"/>`;
  s += K.text('barlowS', { text: 'NIE WRACAJ PO ZMROKU', size: 25, tracking: 0.05, x: rx + 22, y: ry + rh - 124, fill: '#fff' }).svg;
  s += K.text('barlow', { text: 'Fright Night · S01E07 — pełny odcinek', size: 17, x: rx + 22, y: ry + rh - 94, fill: '#cbb8a4' }).svg;
  s += K.text('barlow', { text: '#horror #ai #shortfilm', size: 17, x: rx + 22, y: ry + rh - 66, fill: '#cbb8a4' }).svg;
  s += `<rect x="${rx + 18}" y="${ry + rh - 34}" width="${rw - 36}" height="4" rx="2" fill="#fff" opacity="0.22"/>`;
  s += `<rect x="${rx + 18}" y="${ry + rh - 34}" width="${(rw - 36) * 0.38}" height="4" rx="2" fill="#ff5a1f"/>`;
  for (let i = 0; i < 3; i++) s += `<circle cx="${rx + rw - 40}" cy="${ry + rh - 300 - i * 66}" r="21" fill="#fff" opacity="0.1"/>`;
  s += `</g>`;
  s += `<rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" rx="26" fill="none" stroke="#ffffff" stroke-opacity="0.12" stroke-width="2"/>`;
  s += K.text('mono', { text: '9:16 — ROLKA / TIKTOK · REELS · SHORTS', size: 15, tracking: 0.16, x: rx, y: ry + rh + 34, fill: '#6b5c50' }).svg;

  // ---------- 1:1 post
  s += `<defs><clipPath id="sqClip"><rect x="${sx}" y="${sy}" width="${sw}" height="${sw}"/></clipPath></defs>`;
  s += `<g clip-path="url(#sqClip)">`;
  s += `<rect x="${sx}" y="${sy}" width="${sw}" height="${sw}" fill="#0c0807"/>`;
  s += K.glow(`<ellipse cx="${sx + sw / 2}" cy="${sy + sw * 0.62}" rx="${sw * 0.44}" ry="${sw * 0.3}" fill="#7B4BFF"/>`, 'soft', 0.3);
  s += K.grid(sx, sy, sw, sw, 43, '#ffffff', 0.03);
  s += K.text('anton', { text: 'FRIGHT', cap: 76, tracking: -0.012, x: sx + sw / 2, y: sy + 158, anchor: 'middle', fill: 'url(#gCream)' }).svg;
  s += K.text('anton', { text: 'NIGHT', cap: 108, tracking: 0.16, x: sx + sw / 2, y: sy + 278, anchor: 'middle', fill: '#7B4BFF' }).svg;
  s += `<rect x="${sx + sw / 2 - 70}" y="${sy + 306}" width="140" height="2" fill="#c9974f" opacity="0.85"/>`;
  s += K.text('barlowS', { text: 'NOWY SERIAL  ·  CO PIĄTEK', size: 17, tracking: 0.24, x: sx + sw / 2, y: sy + 352, anchor: 'middle', fill: '#9c8f83' }).svg;
  s += `</g>`;
  s += `<rect x="${sx}" y="${sy}" width="${sw}" height="${sw}" fill="none" stroke="#ffffff" stroke-opacity="0.1"/>`;
  s += K.text('mono', { text: '1:1 — POST / FEED', size: 16, tracking: 0.14, x: sx, y: ry + rh + 34, fill: '#6b5c50' }).svg;

  // ---------- 16:9 thumbnail
  s += `<defs><clipPath id="thClip"><rect x="${tx}" y="${ty}" width="${tw}" height="${th}"/></clipPath></defs>`;
  s += `<g clip-path="url(#thClip)">`;
  s += `<rect x="${tx}" y="${ty}" width="${tw}" height="${th}" fill="#080706"/>`;
  s += `<path d="M${tx} ${ty} L${tx + tw * 0.56} ${ty} L${tx + tw * 0.44} ${ty + th} L${tx} ${ty + th} Z" fill="#170e0a"/>`;
  s += K.glow(`<ellipse cx="${tx + tw * 0.24}" cy="${ty + th * 0.6}" rx="${tw * 0.14}" ry="${th * 0.34}" fill="#ff5a1f"/>`, 'soft', 0.34);
  const dg2 = SH.dino(tx + tw * 0.075, ty + th * 0.14, th * 0.62, { fill: 'url(#gHot)', eyeBg: '#170e0a' });
  extra += dg2.defs;
  s += dg2.svg;
  s += K.text('anton', { text: 'FRIGHT', cap: th * 0.17, tracking: -0.012, x: tx + tw * 0.52, y: ty + th * 0.46, fill: '#f5e7c8' }).svg;
  s += K.text('anton', { text: 'FIGHT', cap: th * 0.26, tracking: 0.02, x: tx + tw * 0.52, y: ty + th * 0.74, fill: 'url(#gHot)' }).svg;
  s += K.text('barlowS', { text: 'EP. 01 — „PIERWSZA KREW”', size: 17, tracking: 0.22, x: tx + tw * 0.52, y: ty + th * 0.84, fill: '#9c8f83' }).svg;
  s += `<rect x="${tx + tw - 112}" y="${ty + th - 62}" width="84" height="32" fill="#000" opacity="0.85"/>`;
  s += K.text('monoB', { text: '12:04', size: 18, x: tx + tw - 70, y: ty + th - 40, anchor: 'middle', fill: '#fff' }).svg;
  s += `</g>`;
  s += `<rect x="${tx}" y="${ty}" width="${tw}" height="${th}" fill="none" stroke="#ffffff" stroke-opacity="0.1"/>`;
  s += K.text('mono', { text: '16:9 — MINIATURA YOUTUBE', size: 16, tracking: 0.14, x: tx, y: ty + th + 34, fill: '#6b5c50' }).svg;

  // ---------- bottom row: avatar + banner
  const ay = ry + rh + 80;
  // caption under the whole left block

  s += `<defs><clipPath id="avClip"><circle cx="${rx + 74}" cy="${ay + 74}" r="74"/></clipPath></defs>`;
  s += `<g clip-path="url(#avClip)">`;
  s += `<circle cx="${rx + 74}" cy="${ay + 74}" r="74" fill="#0b0807"/>`;
  const dg3 = SH.dino(rx + 74 - 46, ay + 8, 92, { fill: 'url(#gHot)', eyeBg: '#0b0807' });
  extra += dg3.defs;
  s += dg3.svg;
  s += `</g>`;
  s += `<circle cx="${rx + 74}" cy="${ay + 74}" r="74" fill="none" stroke="#ff5a1f" stroke-width="4"/>`;
  s += K.text('mono', { text: 'AWATAR 1:1', size: 15, tracking: 0.16, x: rx, y: ay + 186, fill: '#6b5c50' }).svg;

  const bwx = 760, bwy = ay + 8;
  s += `<defs><clipPath id="bnClip"><rect x="${rx + 200}" y="${bwy}" width="${bwx}" height="${150}" rx="10"/></clipPath></defs>`;
  s += `<g clip-path="url(#bnClip)">`;
  s += `<rect x="${rx + 200}" y="${bwy}" width="${bwx}" height="${150}" fill="url(#bannerG)"/>`;
  s += K.glow(`<ellipse cx="${rx + 200 + bwx * 0.82}" cy="${bwy + 76}" rx="240" ry="86" fill="#ff5a1f"/>`, 'soft', 0.32);
  for (let i = 0; i < 24; i++) {
    const xx = rx + 216 + ((i * 83) % (bwx - 40));
    const yy = bwy + 12 + ((i * 53) % 126);
    s += `<circle cx="${xx}" cy="${yy}" r="${1 + (i % 3) * 0.8}" fill="#ffb27a" opacity="${0.12 + (i % 4) * 0.12}"/>`;
  }
  s += K.text('anton', { text: 'FRIGHT', cap: 50, tracking: -0.012, x: rx + 240, y: bwy + 92, fill: '#f5e7c8' }).svg;
  const fw2 = K.measure('anton', 'FRIGHT', 50 / 0.859, -0.012);
  s += K.text('anton', { text: 'WORLD', cap: 28, tracking: 0.3, x: rx + 240 + fw2 + 12, y: bwy + 92, fill: '#ff5a1f' }).svg;
  s += K.text('barlowS', { text: 'ONE WORLD. INFINITE STORIES.', size: 14, tracking: 0.34, x: rx + 240, y: bwy + 122, fill: '#9c8f83' }).svg;
  s += `</g>`;
  s += `<rect x="${rx + 200}" y="${bwy}" width="${bwx}" height="150" rx="10" fill="none" stroke="#ffffff" stroke-opacity="0.1"/>`;
  s += K.text('mono', { text: 'BANNER KANAŁU / 16:9', size: 15, tracking: 0.16, x: rx + 200, y: ay + 186, fill: '#6b5c50' }).svg;


  // left column: rules block fills the lower area
  const by = ay + 250;
  s += `<rect x="${rx}" y="${by}" width="${rx + 200 + bwx - rx}" height="2" fill="#ffffff" opacity="0.08"/>`;
  s += K.text('monoB', { text: 'JEDEN ZNAK. JEDNA PALETA.', size: 16, tracking: 0.2, x: rx, y: by + 44, fill: '#c9974f' }).svg;
  s += K.text('barlow', { text: 'Inny kadr — ta sama tożsamość na każdej platformie.', size: 20, x: rx, y: by + 80, fill: '#8a7a6a' }).svg;
  [
    ['MARGINES', '10% kadru z każdej strony'],
    ['LOGO MIN.', '160 px szerokości'],
    ['MASKOTKA', '≥ 40% wysokości kadru'],
  ].forEach(([k, v], i) => {
    s += K.text('mono', { text: k, size: 13, tracking: 0.16, x: rx, y: by + 136 + i * 40, fill: '#5f5349' }).svg;
    s += K.text('barlow', { text: v, size: 19, x: rx + 170, y: by + 136 + i * 40, fill: '#a89684' }).svg;
  });

  const extraG = `<linearGradient id="bannerG" x1="0" y1="0" x2="1" y2="0.4"><stop offset="0" stop-color="#150c08"/><stop offset="0.55" stop-color="#241009"/><stop offset="1" stop-color="#3d120c"/></linearGradient>`;
  s += L.sheetFooter({ page: '09 / 12', note: 'Pięć formatów publikacji' });
  return K.S(W, H, L.sheetDefs(defs + extra + extraG), s);
}
export const grade = { bloom: 0.28, grain: 4, vignette: 0.28, q: 93 };
