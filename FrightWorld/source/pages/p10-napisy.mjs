import * as K from '../lib/kit.mjs';
import * as L from '../lib/layout.mjs';

export const meta = { id: 'p10', num: 10, slug: 'napisy', note: 'Napisy i niższe trzecie' };

/** stylized lower-third: name + role, with FRIGHT WORLD mini brand */
function lowerThird(x, y, w, o = {}) {
  const { name = 'MARCUS „REX” VANE', role = 'BOHATER SERII  ·  FRIGHT FIGHT', accent = '#ff5a1f', bar = true } = o;
  let s = '';
  const h = 178;
  s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#0a0707" opacity="0.88"/>`;
  s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${accent}" opacity="0.06"/>`;
  if (bar) s += `<rect x="${x}" y="${y}" width="9" height="${h}" fill="${accent}"/>`;
  s += K.text('monoB', { text: 'FRIGHT WORLD', size: 15, tracking: 0.22, x: x + 40, y: y + 44, fill: accent }).svg;
  s += K.text('anton', { text: name, cap: 56, tracking: 0.02, x: x + 40, y: y + 118, fill: '#f5e7c8' }).svg;
  s += K.text('barlowS', { text: role, size: 19, tracking: 0.22, x: x + 40, y: y + 152, fill: '#9c8f83' }).svg;
  // right side timecode
  s += K.text('mono', { text: '00:00:14:08', size: 16, tracking: 0.06, x: x + w - 28, y: y + 44, anchor: 'end', fill: '#6b5c50' }).svg;
  return s;
}

export function build() {
  const { W, H, M } = L.SHEET;
  const { defs } = K.baseDefs();
  let s = L.sheetBody();
  s += L.sheetHeader(10, 'NAPISY / TITLES', 'niższe trzecie • kinowe tytuły • kinowe podpisy • napisy końcowe');
  let extra = '';

  const top = 372;
  const cw = (W - M * 2 - 40) / 2;

  // ---- A: lower third on a frame
  const A = { x: M, y: top, w: cw, h: 620 };
  s += `<defs><clipPath id="ltClip"><rect x="${A.x}" y="${A.y}" width="${A.w}" height="${A.h}"/></clipPath></defs>`;
  s += `<g clip-path="url(#ltClip)">`;
  s += `<rect x="${A.x}" y="${A.y}" width="${A.w}" height="${A.h}" fill="#0b0806"/>`;
  s += K.glow(`<ellipse cx="${A.x + A.w * 0.3}" cy="${A.y + A.h * 0.5}" rx="${A.w * 0.3}" ry="${A.h * 0.4}" fill="#ff5a1f"/>`, 'soft', 0.35);
  // hint of character silhouette
  s += `<ellipse cx="${A.x + A.w * 0.3}" cy="${A.y + A.h * 0.36}" rx="86" ry="104" fill="#150c09"/>`;
  s += `<path d="M${A.x + A.w * 0.3 - 170} ${A.y + A.h} Q${A.x + A.w * 0.3 - 150} ${A.y + A.h * 0.55} ${A.x + A.w * 0.3} ${A.y + A.h * 0.52} Q${A.x + A.w * 0.3 + 150} ${A.y + A.h * 0.55} ${A.x + A.w * 0.3 + 170} ${A.y + A.h} Z" fill="#150c09"/>`;
  // letterbox bars
  s += `<rect x="${A.x}" y="${A.y}" width="${A.w}" height="44" fill="#000" opacity="0.85"/>`;
  s += `<rect x="${A.x}" y="${A.y + A.h - 44}" width="${A.w}" height="44" fill="#000" opacity="0.85"/>`;
  s += lowerThird(A.x + 60, A.y + A.h - 250, A.w - 120);
  s += `</g>`;
  s += `<rect x="${A.x}" y="${A.y}" width="${A.w}" height="${A.h}" fill="none" stroke="#ffffff" stroke-opacity="0.08"/>`;
  s += K.text('mono', { text: 'A / NIŻSZE TRZECIE — POSTAĆ + ROLA', size: 16, tracking: 0.14, x: A.x, y: A.y + A.h + 32, fill: '#6b5c50' }).svg;

  // ---- B: cinematic title
  const Bx = { x: M + cw + 40, y: top, w: cw, h: 620 };
  s += `<defs><clipPath id="ctClip"><rect x="${Bx.x}" y="${Bx.y}" width="${Bx.w}" height="${Bx.h}"/></clipPath></defs>`;
  s += `<g clip-path="url(#ctClip)">`;
  s += `<rect x="${Bx.x}" y="${Bx.y}" width="${Bx.w}" height="${Bx.h}" fill="url(#bgr)"/>`;
  s += K.glow(`<ellipse cx="${Bx.x + Bx.w / 2}" cy="${Bx.y + Bx.h * 0.6}" rx="${Bx.w * 0.4}" ry="${Bx.h * 0.22}" fill="#ff5a1f"/>`, 'soft', 0.3);
  s += K.text('barlow', { text: 'FRIGHT WORLD STUDIO PRZEDSTAWIA', size: 17, tracking: 0.5, x: Bx.x + Bx.w / 2, y: Bx.y + 150, anchor: 'middle', fill: '#9c8f83' }).svg;
  s += K.text('anton', { text: 'KRWAWA', cap: 86, tracking: 0.06, x: Bx.x + Bx.w / 2, y: Bx.y + 290, anchor: 'middle', fill: '#f5e7c8' }).svg;
  s += K.text('anton', { text: 'ARENA', cap: 150, tracking: 0.02, x: Bx.x + Bx.w / 2, y: Bx.y + 452, anchor: 'middle', fill: 'url(#gHot)' }).svg;
  s += `<rect x="${Bx.x + Bx.w / 2 - 110}" y="${Bx.y + 490}" width="220" height="2" fill="#c9974f" opacity="0.8"/>`;
  s += K.text('barlowS', { text: 'SERIAL  ·  SEZON 01  ·  ODCINEK 07', size: 19, tracking: 0.3, x: Bx.x + Bx.w / 2, y: Bx.y + 540, anchor: 'middle', fill: '#9c8f83' }).svg;
  s += `</g>`;
  s += `<rect x="${Bx.x}" y="${Bx.y}" width="${Bx.w}" height="${Bx.h}" fill="none" stroke="#ffffff" stroke-opacity="0.08"/>`;
  s += K.text('mono', { text: 'B / TYTUŁ KINOWY — KICKER + TYTUŁ + SERIA', size: 16, tracking: 0.14, x: Bx.x, y: A.y + A.h + 32, fill: '#6b5c50' }).svg;

  // ---- C: subtitle samples
  const Cy = top + 700;
  const Cw = W - M * 2;
  const Ch = 440;
  s += L.panel(M, Cy, Cw, Ch, { label: 'C / NAPISY — CZYTELNOŚĆ W KAŻDYCH WARUNKACH', accent: '#2fd4e8' });
  // three subtitle styles side by side
  const subStyle = [
    { name: 'KLASYCZNY', bg: false, tint: '#0d0908', glow: 0.34 },
    { name: 'ZGRAFICZNIECONY', bg: true, tint: '#2a1b15', glow: 0.55 },
    { name: 'SERIA — AKCENT', bg: false, accent: '#ff5a1f', tint: '#0b0807', glow: 0.4 },
  ];
  subStyle.forEach((st, i) => {
    const colW = (Cw - 88) / 3;
    const x = M + 44 + i * colW, y = Cy + 92, w = colW - 26;
    const fh = 212;
    s += `<defs><clipPath id="subClip${i}"><rect x="${x}" y="${y}" width="${w}" height="${fh}"/></clipPath></defs>`;
    s += `<g clip-path="url(#subClip${i})">`;
    s += `<rect x="${x}" y="${y}" width="${w}" height="${fh}" fill="${st.tint}"/>`;
    s += K.glow(`<ellipse cx="${x + w * 0.5}" cy="${y + 96}" rx="${w * 0.34}" ry="96" fill="${i === 1 ? '#ff9a50' : '#ff5a1f'}"/>`, 'soft', st.glow);
    // seated silhouette
    s += `<ellipse cx="${x + w * 0.5}" cy="${y + 70}" rx="30" ry="36" fill="#140c09"/>`;
    s += `<path d="M${x + w * 0.5 - 64} ${y + fh} Q${x + w * 0.5 - 52} ${y + 112} ${x + w * 0.5} ${y + 108} Q${x + w * 0.5 + 52} ${y + 112} ${x + w * 0.5 + 64} ${y + fh} Z" fill="#140c09"/>`;
    s += `</g>`;
    s += `<rect x="${x}" y="${y}" width="${w}" height="${fh}" fill="none" stroke="#ffffff" stroke-opacity="0.07"/>`;
    const cx = x + w / 2;
    if (st.bg) {
      const tw2 = K.measure('barlowM', 'Nikt nie wraca po zmroku.', 30, 0.01) + 44;
      s += `<rect x="${cx - tw2 / 2}" y="${y + 146}" width="${tw2}" height="48" fill="#000" opacity="0.92"/>`;
    }
    if (st.accent) {
      s += K.text('monoB', { text: 'FRIGHT NIGHT', size: 14, tracking: 0.2, x: cx, y: y + 130, anchor: 'middle', fill: st.accent }).svg;
    }
    s += K.text('barlowM', { text: 'Nikt nie wraca po zmroku.', size: 30, tracking: 0.01, x: cx, y: y + 180, anchor: 'middle', fill: '#f5e7c8' }).svg;

    // captions below the frame
    s += K.text('barlowS', { text: st.name, size: 19, tracking: 0.18, x, y: y + fh + 46, fill: ['#2fd4e8', '#c9974f', '#ff5a1f'][i] }).svg;
    s += K.text('mono', { text: 'BARLOW CONDENSED 500 · 32 PX · 140%', size: 12, tracking: 0.05, x, y: y + fh + 76, fill: '#6b5c50' }).svg;
    s += K.text('barlow', { text: ['na każdym tle, bez obrysu', 'z tłem dla maks. czytelności', 'z akcentem marki nad tekstem'][i], size: 18, x, y: y + fh + 106, fill: '#8a7a6a' }).svg;
  });

  // ---- D: end credits
  const Dy = Cy + Ch + 40;
  const Dh = H - Dy - 140;
  if (Dh > 220) {
    s += L.panel(M, Dy, Cw, Dh, { label: 'D / NAPISY KOŃCOWE', accent: '#c9974f' });
    const colX = [M + 60, M + 760, M + 1460];
    const cols = [
      ['SCENARIUSZ', 'ANNA NOWAK', 'REŻYSERIA', 'MARCUS VANE'],
      ['ANIMACJA AI', 'FRIGHT ENGINE', 'GENEROWANIE WIDEO', 'RUNWAY  /  KLING'],
      ['MUZYKA', 'FRIGHT AUDIO LAB', 'DŹWIĘK I MONTAŻ', 'STUDIO TEAM'],
    ];
    cols.forEach((col, i) => {
      let yy = Dy + 112;
      for (let k = 0; k < col.length; k += 2) {
        s += K.text('mono', { text: col[k], size: 14, tracking: 0.16, x: colX[i], y: yy, fill: '#6b5c50' }).svg;
        s += K.text('barlowS', { text: col[k + 1], size: 25, tracking: 0.03, x: colX[i], y: yy + 32, fill: '#f0e6d6' }).svg;
        yy += 76;
      }
    });
    // ghost motto strip — fills the lower band, echoes the film's end card
    const gy = Dy + Dh - 118;
    s += `<line x1="${M + 1}" y1="${gy}" x2="${M + Cw - 1}" y2="${gy}" stroke="#ffffff" stroke-opacity="0.06"/>`;
    const gw1 = K.measure('anton', 'ONE WORLD. ', 62 / 0.859, 0.02);
    s += K.text('anton', { text: 'ONE WORLD.', cap: 62, tracking: 0.02, x: M + 60, y: gy + 74, fill: '#ffffff', fillOpacity: 0.13 }).svg;
    s += K.text('anton', { text: 'INFINITE STORIES.', cap: 62, tracking: 0.02, x: M + 60 + gw1, y: gy + 74, fill: '#ff5a1f', fillOpacity: 0.3 }).svg;
    s += K.text('mono', { text: 'NAPISY KOŃCOWE  ·  WERSJA 16:9  ·  CZAS 0:42 – 1:30', size: 13, tracking: 0.16, x: M + 60, y: Dy + 74, fill: '#5f5349' }).svg;
    // logo at right
    s += K.text('anton', { text: 'FRIGHT', cap: 54, tracking: -0.012, x: W - M - 70, y: Dy + 128, anchor: 'end', fill: '#f5e7c8' }).svg;
    s += K.text('anton', { text: 'WORLD', cap: 22, tracking: 0.32, x: W - M - 70, y: Dy + 168, anchor: 'end', fill: '#ff5a1f' }).svg;
    s += K.text('mono', { text: '© 2026 FRIGHT WORLD STUDIO', size: 14, tracking: 0.12, x: W - M - 70, y: Dy + Dh - 44, anchor: 'end', fill: '#6b5c50' }).svg;
  }

  s += L.sheetFooter({ page: '10 / 12', note: 'Napisy: niższe trzecie, tytuł kinowy, subtitles, credity' });
  return K.S(W, H, L.sheetDefs(defs + extra), s);
}
export const grade = { bloom: 0.28, grain: 4, vignette: 0.28, q: 93 };
