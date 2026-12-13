import * as K from '../lib/kit.mjs';
import * as SH from '../lib/shapes.mjs';
import * as L from '../lib/layout.mjs';

export const meta = { id: 'p07', num: 7, slug: 'system-serii', note: 'System serii' };

export const SERIES = [
  { code: 'FRIGHT FIGHT', short: 'FIGHT', letter: 'F', color: '#E2401F', accent: '#FFB27A', genre: 'MMA / walki', icon: 'fist' },
  { code: 'FRIGHT NIGHT', short: 'NIGHT', letter: 'N', color: '#7B4BFF', accent: '#C9B8FF', genre: 'horror / duchy', icon: 'moon' },
  { code: 'FRIGHT CRAZY', short: 'CRAZY', letter: 'C', color: '#FFC21F', accent: '#FFE9A8', genre: 'absurd / humor', icon: 'grin' },
  { code: 'FRIGHT MYSTERY', short: 'MYSTERY', letter: 'M', color: '#17B3A3', accent: '#9FE8DF', genre: 'kryminał', icon: 'eye' },
  { code: 'FRIGHT ACTION', short: 'ACTION', letter: 'A', color: '#FF7A1A', accent: '#FFC59A', genre: 'akcja / pościg', icon: 'bolt' },
  { code: 'FRIGHT LEGENDS', short: 'LEGENDS', letter: 'L', color: '#C9974F', accent: '#F3D9A4', genre: 'fantasy', icon: 'sword' },
  { code: 'FRIGHT SPEED', short: 'SPEED', letter: 'S', color: '#2FD4E8', accent: '#B0F0F8', genre: 'wyścigi', icon: 'speed' },
  { code: 'FRIGHT SPACE', short: 'SPACE', letter: 'S', color: '#8DFF5A', accent: '#D6FFC2', genre: 'sci-fi', icon: 'orbit' },
];

export function icon(kind, cx, cy, s, col = '#0a0707') {
  const k = s / 100;
  switch (kind) {
    case 'fist': return `<g transform="translate(${cx - 50 * k} ${cy - 50 * k}) scale(${k})" fill="${col}"><path d="M18 62 Q10 40 26 28 L38 20 Q44 14 52 20 L60 16 Q68 12 74 20 L82 18 Q92 18 92 30 L92 44 Q94 54 86 60 L74 74 L30 74 Z"/><rect x="30" y="44" width="54" height="7" rx="3.5" fill="${col}" opacity="0.35"/></g>`;
    case 'moon': return `<g transform="translate(${cx - 50 * k} ${cy - 50 * k}) scale(${k})" fill="${col}"><path d="M62 8 A44 44 0 1 0 62 92 A36 36 0 0 1 62 8Z"/><circle cx="70" cy="30" r="4" opacity="0.5"/><circle cx="78" cy="52" r="3" opacity="0.4"/></g>`;
    case 'grin': return `<g transform="translate(${cx - 50 * k} ${cy - 50 * k}) scale(${k})" fill="${col}"><circle cx="50" cy="50" r="42"/><circle cx="36" cy="40" r="9" fill="#0a0707" opacity="0"/><path d="M26 52 Q50 92 74 52 Q50 64 26 52Z" fill="none" stroke="#0a0707" stroke-width="6"/><circle cx="34" cy="38" r="6" fill="#0a0707"/><circle cx="66" cy="38" r="6" fill="#0a0707"/></g>`;
    case 'eye': return `<g transform="translate(${cx - 50 * k} ${cy - 50 * k}) scale(${k})" fill="${col}"><path d="M4 50 Q50 -4 96 50 Q50 104 4 50Z"/><circle cx="50" cy="50" r="20" fill="#0a0707" opacity="0.9"/><circle cx="50" cy="50" r="9" fill="${col === '#0a0707' ? '#ffffff' : '#0a0707'}" opacity="0.85"/></g>`;
    case 'bolt': return `<g transform="translate(${cx - 50 * k} ${cy - 50 * k}) scale(${k})" fill="${col}"><path d="M58 2 L18 54 H44 L34 98 L82 42 H52 L70 2Z"/></g>`;
    case 'sword': return `<g transform="translate(${cx - 50 * k} ${cy - 50 * k}) scale(${k})" fill="${col}"><path d="M50 0 L60 22 L54 66 L46 66 L40 22Z"/><rect x="24" y="66" width="52" height="10" rx="4"/><rect x="45" y="76" width="10" height="18" rx="3"/><circle cx="50" cy="98" r="7"/></g>`;
    case 'speed': return `<g transform="translate(${cx - 50 * k} ${cy - 50 * k}) scale(${k})" fill="${col}"><path d="M6 44 H52 L40 24 H58 Q92 24 96 56 Q98 80 72 88 L30 88 Z" opacity="0.95"/><rect x="6" y="56" width="22" height="6" opacity="0.6"/><rect x="2" y="70" width="16" height="6" opacity="0.4"/></g>`;
    case 'orbit': return `<g transform="translate(${cx - 50 * k} ${cy - 50 * k}) scale(${k})" fill="none" stroke="${col}" stroke-width="7"><ellipse cx="50" cy="50" rx="44" ry="18" transform="rotate(-24 50 50)"/><circle cx="50" cy="50" r="17" fill="${col}" stroke="none"/></g>`;
    default: return '';
  }
}

export function build() {
  const { W, H, M } = L.SHEET;
  const { defs } = K.baseDefs();
  let s = L.sheetBody();
  s += L.sheetHeader(7, 'SYSTEM SERII', 'osiem odznak • jedna marka • nieograniczona rozbudowa');
  let extra = '';

  const top = 372;
  const cols = 4, rows = 2, gap = 30;
  const cw = (W - M * 2 - gap * (cols - 1)) / cols;
  const ch = (H - top - 150 - gap * (rows - 1)) / rows;

  SERIES.forEach((sr, i) => {
    const col = i % cols, row = Math.floor(i / cols);
    const x = M + col * (cw + gap), y = top + row * (ch + gap);
    // card background with subtle series-colored wash
    s += `<rect x="${x}" y="${y}" width="${cw}" height="${ch}" fill="#0d0908"/>`;
    s += `<rect x="${x}" y="${y}" width="${cw}" height="${ch}" fill="${sr.color}" opacity="0.05"/>`;
    s += `<rect x="${x}" y="${y}" width="${cw}" height="${ch}" fill="none" stroke="#ffffff" stroke-opacity="0.07" stroke-width="1.5"/>`;
    s += `<rect x="${x}" y="${y}" width="${cw}" height="8" fill="${sr.color}"/>`;

    // top row: emblem badge left + icon medallion right
    const bx = x + 116, by = y + 178, bw = 156;
    s += `<circle cx="${bx}" cy="${by}" r="${bw * 0.82}" fill="${sr.color}" opacity="0.1"/>`;
    const h2 = bw * 1.12;
    const shx = bx - bw / 2, shy = by - h2 / 2;
    const shpath = `M${shx + 20} ${shy} L${shx + bw - 20} ${shy} L${shx + bw} ${shy + h2 * 0.6} Q${shx + bw / 2} ${shy + h2 * 1.02} ${shx} ${shy + h2 * 0.6} Z`;
    s += `<path d="${shpath}" fill="${sr.color}"/>`;
    s += `<path d="${shpath}" fill="url(#hatch)" opacity="0.08"/>`;
    s += K.text('anton', { text: sr.letter, cap: 66, x: bx, y: by + 34, anchor: 'middle', fill: '#0a0707' }).svg;

    const icx = x + cw - 118;
    s += `<circle cx="${icx}" cy="${by}" r="56" fill="none" stroke="${sr.color}" stroke-width="2" opacity="0.55"/>`;
    s += icon(sr.icon, icx, by, 68, sr.color);

    // names
    s += K.text('barlowS', { text: 'FRIGHT', size: 24, tracking: 0.34, x: x + 44, y: y + 330, fill: '#7c6e60' }).svg;
    const fw = K.measure('barlowS', 'FRIGHT', 24, 0.34);
    s += K.text('anton', { text: sr.short, cap: 72, tracking: 0.02, x: x + 44, y: y + 330 + 72 + 8, fill: '#f5e7c8' }).svg;
    s += `<rect x="${x + 44}" y="${y + 330 + 72 + 40}" width="52" height="4" fill="${sr.color}"/>`;
    s += K.text('barlow', { text: sr.genre, size: 25, x: x + 44, y: y + 330 + 72 + 90, fill: sr.accent }).svg;
    // short brand line per series
    const lines = {
      FIGHT: ['walki, wojownicy,', 'turnieje, pojedynki'],
      NIGHT: ['potwory, duchy,', 'mroczne opowieści'],
      CRAZY: ['absurd, groteska,', 'szalone postacie'],
      MYSTERY: ['zagadki, kryminały,', 'śledztwa'],
      ACTION: ['pościgi, katastrofy,', 'wysoka stawka'],
      LEGENDS: ['legendy, fantasy,', 'zapomniani bogowie'],
      SPEED: ['auta, wyścigi,', 'adrenalina'],
      SPACE: ['kosmos, obcy,', 'science fiction'],
    };
    (lines[sr.short] || []).forEach((ln, k) => {
      s += K.text('barlow', { text: ln, size: 26, x: x + 44, y: y + 330 + 72 + 140 + k * 34, fill: '#9c8f83' }).svg;
    });

    // palette strip bottom
    s += `<rect x="${x + 44}" y="${y + ch - 78}" width="${cw - 88}" height="28" fill="${sr.color}"/>`;
    s += `<rect x="${x + cw / 2}" y="${y + ch - 78}" width="${(cw - 88) / 2}" height="28" fill="${sr.accent}"/>`;
    s += K.text('mono', { text: sr.color, size: 14, x: x + 44, y: y + ch - 32, fill: '#8a7a6a' }).svg;
    s += K.text('mono', { text: sr.accent, size: 14, x: x + cw - 44, y: y + ch - 32, anchor: 'end', fill: '#8a7a6a' }).svg;
    s += K.text('mono', { text: `BADGE ${String(i + 1).padStart(2, '0')}`, size: 13, tracking: 0.16, x: x + cw - 44, y: y + 330, anchor: 'end', fill: '#5c5047' }).svg;
  });

  // bottom band: system rule + expansion formula


  s += L.sheetFooter({ page: '07 / 12', note: 'Odznaki serii — kolor + litera + ikona' });
  return K.S(W, H, L.sheetDefs(defs + extra), s);
}
export const grade = { bloom: 0.26, grain: 4, vignette: 0.28, q: 93 };
