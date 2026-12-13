/**
 * P24 — PRZEGLĄD ALTERNATYW 10 KIERUNKÓW
 * Do każdego kierunku A–J (P14–P23) druga, bardziej filmowa interpretacja.
 * Szczegóły (warianty, jasne tło, mono, specyfikacja) na planszach P25–P34.
 */
import * as K from '../lib/kit.mjs';
import * as L from '../lib/layout.mjs';
import { ALT } from './p24-alternatywy-10.mjs';

const TOTAL = 34;

export const meta = { id: 'p24', num: 24, slug: 'przeglad-alternatyw', note: 'Przegląd 10 alternatyw' };

export function build() {
  const { W, H, M } = L.SHEET;
  const { defs } = K.baseDefs();
  let extra = '';
  let s = L.sheetBody();
  s += L.sheetHeader(24, 'ALTERNATYWY 10 KIERUNKÓW', 'druga, ostrzejsza interpretacja każdego znaku • układ identyczny jak P14–P23', { accent: '#ff3b2f' });

  const top = 392;
  const cols = 5, rows = 2, gap = 26;
  const cw = (W - M * 2 - gap * (cols - 1)) / cols;
  const ch = (H - 100 - 46 - top - gap) / rows;

  ALT.forEach((d, i) => {
    const col = i % cols, row = Math.floor(i / cols);
    const x = M + col * (cw + gap), y = top + row * (ch + gap);
    s += `<rect x="${x}" y="${y}" width="${cw}" height="${ch}" fill="#0c0908"/>`;
    s += `<rect x="${x}" y="${y}" width="${cw}" height="${ch}" fill="none" stroke="#ffffff" stroke-opacity="0.07"/>`;
    s += `<rect x="${x}" y="${y}" width="${cw}" height="5" fill="${d.accent}"/>`;

    const pad = 28, stH = ch * 0.62, stY = y + 62;
    s += `<rect x="${x + pad}" y="${stY}" width="${cw - pad * 2}" height="${stH}" fill="#080605"/>`;
    s += K.glow(`<ellipse cx="${x + cw / 2}" cy="${stY + stH * 0.66}" rx="${(cw - pad * 2) * 0.4}" ry="${stH * 0.28}" fill="${d.accent}"/>`, 'soft', 0.22);

    s += K.text('monoB', { text: d.id, size: 15, x: x + pad, y: y + 38, fill: d.accent }).svg;
    s += K.text('mono', { text: d.tag, size: 10, tracking: 0.14, x: x + cw - pad, y: y + 38, anchor: 'end', fill: '#4d433c' }).svg;

    const clip = `altOv${i}`;
    s += `<defs><clipPath id="${clip}"><rect x="${x + pad}" y="${stY}" width="${cw - pad * 2}" height="${stH}"/></clipPath></defs>`;
    s += `<g clip-path="url(#${clip})">`;
    s += `<g transform="translate(${x + cw / 2} ${stY + stH / 2}) scale(0.5) translate(${-(x + cw / 2)} ${-(stY + stH / 2)})">`;
    const art = d.render(d.font, x + cw / 2, stY + stH * 0.62, cw - pad * 2 - 20, d.accent, stH);
    extra += art.defs;
    s += art.svg;
    s += `</g></g>`;

    s += K.text('anton', { text: d.name.split(' — ')[0], cap: 34, x: x + pad, y: stY + stH + 52, fill: '#f0e6d6' }).svg;
    s += K.text('mono', { text: `P${d.num}`, size: 12, x: x + cw - pad, y: stY + stH + 52, anchor: 'end', fill: d.accent }).svg;
    s += K.text('mono', { text: 'WARIANT', size: 9.5, tracking: 0.16, x: x + pad, y: stY + stH + 82, fill: '#3f3832' }).svg;
    s += K.text('barlow', { text: d.name.split(' — ')[1] || d.fontName, size: 15, x: x + pad + 62, y: stY + stH + 82, fill: '#9c8f83' }).svg;
  });

  s += L.sheetFooter({ page: `24 / ${TOTAL}`, note: 'Alternatywy A′–J′ — plansze P25–P34' });
  return K.S(W, H, L.sheetDefs(defs + extra), s);
}
export const grade = { bloom: 0.26, grain: 4, vignette: 0.28, q: 93 };
