/* ==========================================================================
   STORY STUDIO — exporters
   Turns project data into real files: TXT, Markdown, DOCX, PDF, CSV, JSON.
   Used by the screenplay, scene, character, media, audio, prompt and
   timeline modules (plus full project / backup export).
   ========================================================================== */
import { download, fmtClock, fmtDateTime, esc } from '../core/utils.js';
import { makeDocx } from './docx.js';
import { makePDF } from './pdf.js';
import { exportProjectJSON } from '../core/store.js';

/* --------------------------- block normalisers --------------------------- */
const SCENE_HEADER = (s) => {
  const loc = (s.locationName || '').toUpperCase();
  const tod = (s.timeOfDay || '').toUpperCase();
  return `${s.interior === 'INT' ? 'WN.' : s.interior === 'EXT' ? 'ZEWN.' : 'WN./ZEWN.'} ${loc}${tod ? ` — ${tod}` : ''}`;
};

/**
 * Flatten the screenplay editor blocks into the neutral export model.
 * type: title|subtitle|heading1|heading2|act|scene|action|character|
 *       parenthetical|dialogue|transition|note|caption|pagebreak|kv|rule|list|table
 */
export function scriptBlocks(project, { includeNotes = true, includeSceneNumbers = false } = {}) {
  const out = [{ type: 'title', text: project.title }];
  if (project.subtitle) out.push({ type: 'subtitle', text: project.subtitle });
  if (project.logline) out.push({ type: 'caption', text: project.logline });
  out.push({
    type: 'caption',
    text: `${project.kind === 'series' ? 'Serial' : project.kind === 'documentary' ? 'Dokument' : 'Film'} · ${project.format || ''} · ${project.genre || ''}`,
  });
  out.push({ type: 'caption', text: `Eksport: ${fmtDateTime(new Date())} · STORY STUDIO (dane lokalne)` });
  out.push({ type: 'rule' });

  const scenesById = new Map((project.scenes || []).map((s) => [s.id, s]));
  for (const b of project.script.blocks || []) {
    if (!includeNotes && b.type === 'note') continue;
    let text = b.text || '';
    if (b.type === 'scene_heading') {
      const scene = b.sceneId ? scenesById.get(b.sceneId) : null;
      if (scene && !text) text = SCENE_HEADER(scene);
      if (includeSceneNumbers && scene) text = `${scene.number}. ${text}`;
      out.push({ type: 'scene', text });
      continue;
    }
    if (b.type === 'title') out.push({ type: 'heading1', text });
    else if (b.type === 'chapter') out.push({ type: 'heading1', text });
    else if (b.type === 'sequence') out.push({ type: 'heading2', text });
    else if (b.type === 'center') out.push({ type: 'heading2', text, align: 'center' });
    else if (b.type === 'act') out.push({ type: 'act', text });
    else if (b.type === 'scene_heading') out.push({ type: 'scene', text });
    else if (b.type === 'note') out.push({ type: 'note', text });
    else out.push({ type: b.type, text });
  }
  return out;
}

/* ------------------------------------------------------------------ TXT -- */
export function toText(blocks, { width = 0 } = {}) {
  const lines = [];
  const pad = (n) => ' '.repeat(n);
  for (const b of blocks) {
    const t = b.text || '';
    switch (b.type) {
      case 'title':
        lines.push('', t.toUpperCase(), '='.repeat(Math.min(72, t.length + 4)), '');
        break;
      case 'subtitle':
        lines.push(t, '');
        break;
      case 'heading1':
        lines.push('', t.toUpperCase(), '-'.repeat(Math.min(72, t.length)), '');
        break;
      case 'heading2':
        lines.push('', t, '');
        break;
      case 'act':
        lines.push('', `${'-'.repeat(28)} ${t.toUpperCase()} ${'-'.repeat(28)}`, '');
        break;
      case 'scene':
        lines.push('', t.toUpperCase(), '');
        break;
      case 'action':
        lines.push(t, '');
        break;
      case 'character':
        lines.push('', pad(20) + t.toUpperCase());
        break;
      case 'parenthetical':
        lines.push(pad(16) + t);
        break;
      case 'dialogue':
        for (const ln of wrap(t, 60)) lines.push(pad(12) + ln);
        break;
      case 'transition':
        lines.push('', pad(52) + t.toUpperCase(), '');
        break;
      case 'note':
        lines.push('', `[NOTATKA] ${t}`, '');
        break;
      case 'caption':
        lines.push(t);
        break;
      case 'kv':
        lines.push(t);
        break;
      case 'rule':
        lines.push('', '─'.repeat(72), '');
        break;
      case 'pagebreak':
        lines.push('\n\f\n');
        break;
      case 'list':
        for (const it of b.items || []) lines.push(`  • ${it}`);
        lines.push('');
        break;
      case 'table': {
        for (const row of b.rows || []) lines.push(row.join(' | '));
        lines.push('');
        break;
      }
      default:
        lines.push(t);
    }
  }
  return lines.join('\n').replace(/\n{4,}/g, '\n\n\n');
}

function wrap(text, width) {
  if (!width) return [text];
  const words = String(text).split(/\s+/);
  const out = [];
  let line = '';
  for (const w of words) {
    if ((line ? `${line} ${w}` : w).length > width && line) {
      out.push(line);
      line = w;
    } else line = line ? `${line} ${w}` : w;
  }
  if (line) out.push(line);
  return out.length ? out : [''];
}

/* --------------------------------------------------------------------- MD -- */
export function toMarkdown(blocks) {
  const out = [];
  for (const b of blocks) {
    switch (b.type) {
      case 'title': out.push(`# ${b.text}`, ''); break;
      case 'subtitle': out.push(`_${b.text}_`, ''); break;
      case 'heading1': out.push(`## ${b.text}`, ''); break;
      case 'heading2': out.push(`### ${b.text}`, ''); break;
      case 'act': out.push('', `> **${b.text.toUpperCase()}**`, ''); break;
      case 'scene': out.push('', `**${b.text.toUpperCase()}**`, ''); break;
      case 'action': out.push(b.text, ''); break;
      case 'character': out.push('', `**${b.text.toUpperCase()}**`, ''); break;
      case 'parenthetical': out.push(`*${b.text}*`); break;
      case 'dialogue': out.push(`> ${b.text}`, ''); break;
      case 'transition': out.push('', `<div align="right">${b.text.toUpperCase()}</div>`, ''); break;
      case 'note': out.push('', `> 🗒️ **NOTATKA** — ${b.text}`, ''); break;
      case 'caption': out.push(`*${b.text}*`, ''); break;
      case 'rule': out.push('---', ''); break;
      case 'pagebreak': out.push('<div style="page-break-after: always"></div>', ''); break;
      case 'list': out.push(...(b.items || []).map((x) => `- ${x}`), ''); break;
      case 'table':
        if (b.rows?.length) {
          out.push(`| ${b.rows[0].join(' | ')} |`, `| ${b.rows[0].map(() => '---').join(' | ')} |`);
          for (const row of b.rows.slice(1)) out.push(`| ${row.map((c) => String(c).replace(/\|/g, '\\|')).join(' | ')} |`);
          out.push('');
        }
        break;
      default: out.push(b.text, '');
    }
  }
  return out.join('\n');
}

/* -------------------------------------------------------------------- PDF -- */
export async function renderPDF(blocks, opts) {
  return makePDF(blocks, opts);
}

export async function exportPDF(blocks, filename, opts) {
  const bytes = await renderPDF(blocks, opts);
  download(filename, new Blob([bytes], { type: 'application/pdf' }));
  return bytes.length;
}

export async function openPDFTab(blocks, opts) {
  const bytes = await renderPDF(blocks, opts);
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  window.open(url, '_blank', 'noopener');
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

/* ------------------------------------------------------------------- DOCX -- */
export function exportDOCX(blocks, filename, opts) {
  const bytes = makeDocx(blocks, opts);
  download(filename, new Blob([bytes], {
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  }));
  return bytes.length;
}

/* -------------------------------------------------------------------- CSV -- */
export function toCSV(rows, sep = ';') {
  const cell = (v) => {
    const s = String(v ?? '');
    return /["\n\r;,]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return `\ufeff${rows.map((r) => r.map(cell).join(sep)).join('\r\n')}\r\n`;
}

export function exportCSV(rows, filename) {
  download(filename, toCSV(rows), 'text/csv;charset=utf-8');
}

/* ============================ project-level ============================== */
export function exportProject(project) {
  const payload = exportProjectJSON(project.id);
  const name = `${safeName(project.title)}.storystudio.json`;
  download(name, JSON.stringify(payload, null, 2), 'application/json');
  return { name, size: JSON.stringify(payload).length };
}

export function safeName(s) {
  return String(s || 'projekt')
    .toLowerCase()
    .replace(/[ąćęłńóśźż]/g, (c) => ({ ą: 'a', ć: 'c', ę: 'e', ł: 'l', ń: 'n', ó: 'o', ś: 's', ź: 'z', ż: 'z' }[c]))
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'projekt';
}

/* ------------------------------ scene list ------------------------------- */
export function sceneListRows(project) {
  const chars = new Map(project.characters.map((c) => [c.id, c.name]));
  const rows = [['Nr', 'Scena', 'Akt', 'Lokacja', 'Pora dnia', 'Postacie', 'Czas (s)', 'Status', 'Ujęcia', 'Materiały']];
  for (const s of [...project.scenes].sort((a, b) => a.number - b.number)) {
    rows.push([
      s.number,
      s.title,
      actName(project, s.actId),
      s.locationName,
      s.timeOfDay,
      (s.characterIds || []).map((id) => chars.get(id)).filter(Boolean).join(', '),
      s.duration || 0,
      s.status,
      (s.shotIds || []).length,
      (s.assetIds || []).length,
    ]);
  }
  return rows;
}

export function actName(project, actId) {
  return project.acts.find((a) => a.id === actId)?.title || '—';
}

/* ------------------------------ media list ------------------------------- */
export function mediaListRows(project) {
  const rows = [['Nazwa', 'Typ', 'Kategoria', 'Status', 'Sceny', 'Postacie', 'Tagi', 'Dodano', 'Opis']];
  const sceneById = new Map(project.scenes.map((s) => [s.id, s]));
  const charById = new Map(project.characters.map((c) => [c.id, c]));
  for (const a of project.assets) {
    rows.push([
      a.name,
      a.kind,
      a.cat,
      a.status,
      (a.sceneIds || []).map((id) => `#${sceneById.get(id)?.number ?? '?'}`).join(' '),
      (a.characterIds || []).map((id) => charById.get(id)?.name).filter(Boolean).join(', '),
      (a.tags || []).join(', '),
      fmtDateTime(a.addedAt),
      a.description,
    ]);
  }
  return rows;
}

/* ------------------------------ audio list ------------------------------- */
export function audioListRows(project) {
  const rows = [['Ścieżka', 'Kategoria', 'Scena', 'Postać', 'Status', 'Czas (s)', 'Start (s)', 'Materiał', 'Tekst']];
  const sceneById = new Map(project.scenes.map((s) => [s.id, s]));
  const charById = new Map(project.characters.map((c) => [c.id, c]));
  const assetById = new Map(project.assets.map((a) => [a.id, a]));
  for (const t of project.audio.tracks) {
    rows.push([
      t.name,
      t.cat,
      t.sceneId ? `#${sceneById.get(t.sceneId)?.number ?? '?'} ${sceneById.get(t.sceneId)?.title ?? ''}` : '',
      t.characterId ? charById.get(t.characterId)?.name : '',
      t.status,
      t.duration || 0,
      t.start || 0,
      t.assetId ? assetById.get(t.assetId)?.name || '' : '',
      t.text || '',
    ]);
  }
  return rows;
}

/* ----------------------------- shot list --------------------------------- */
export function shotListRows(project, sceneId = null) {
  const rows = [['Scena', 'Ujęcie', 'Tytuł', 'Kamera', 'Ruch kamery', 'Emocja', 'Światło', 'Czas (s)', 'Status', 'Prompt']];
  const scenes = sceneId ? project.scenes.filter((s) => s.id === sceneId) : project.scenes;
  for (const s of scenes) {
    const shots = project.shots.filter((sh) => sh.sceneId === s.id).sort((a, b) => a.number - b.number);
    for (const sh of shots) {
      rows.push([`#${s.number} ${s.title}`, sh.number, sh.title, sh.cameraPosition, sh.cameraMove, sh.emotion, sh.lighting, sh.duration, sh.status, sh.prompt]);
    }
  }
  return rows;
}

/* ---------------------------- prompt export ------------------------------ */
export function promptRows(project) {
  const rows = [['Nazwa', 'Typ', 'Scena', 'Ujęcie', 'Status', 'Referencje', 'Prompt', 'Negative']];
  const sceneById = new Map(project.scenes.map((s) => [s.id, s]));
  const shotById = new Map(project.shots.map((s) => [s.id, s]));
  for (const p of project.prompts) {
    rows.push([
      p.name,
      p.kind,
      p.sceneId ? `#${sceneById.get(p.sceneId)?.number ?? '?'} ${sceneById.get(p.sceneId)?.title ?? ''}` : '',
      p.shotId ? shotById.get(p.shotId)?.title || '' : '',
      p.status,
      (p.refs || []).join(', '),
      p.text,
      p.negative || '',
    ]);
  }
  return rows;
}

/* -------------------------- character export ----------------------------- */
export function characterSheetBlocks(project, c) {
  const scenes = project.scenes.filter((s) => (s.characterIds || []).includes(c.id));
  const tracks = project.audio.tracks.filter((t) => t.characterId === c.id);
  const rel = (c.relations || []).map((r) => {
    const other = project.characters.find((x) => x.id === r.id);
    return other ? `${other.name} — ${r.type}: ${r.note || ''}` : null;
  }).filter(Boolean);
  const blocks = [
    { type: 'title', text: c.name },
    { type: 'subtitle', text: `${c.role || ''}${c.age ? ` · ${c.age} lat` : ''}${c.district ? ` · ${c.district}` : ''}` },
    { type: 'caption', text: c.epithet || '' },
    { type: 'heading1', text: 'Profil' },
  ];
  const kv = (k, v) => v && blocks.push({ type: 'kv', text: `${k}: ${v}` });
  kv('Osobowość', c.personality);
  kv('Historia', c.backstory);
  kv('Wygląd', c.appearance);
  kv('Ubiór', c.wardrobe);
  kv('Cechy charakterystyczne', c.features);
  kv('Sposób mówienia', c.speech);
  kv('Głos', c.voice);
  kv('Cele', c.goals);
  kv('Motywacje', c.motivations);
  kv('Lęki', c.fears);
  kv('Emocje', (c.emotions || []).join(', '));
  kv('Zachowania', c.behaviors);
  if (rel.length) {
    blocks.push({ type: 'heading2', text: 'Relacje' });
    for (const r of rel) blocks.push({ type: 'list', items: [r] });
  }
  if (scenes.length) {
    blocks.push({ type: 'heading2', text: 'Występuje w scenach' });
    blocks.push({ type: 'table', rows: [['Nr', 'Scena', 'Akt', 'Czas'], ...scenes.map((s) => [s.number, s.title, actName(project, s.actId), fmtClock(s.duration)])], widths: [40, 260, 160, 60] });
  }
  if ((c.refs || []).length) {
    blocks.push({ type: 'heading2', text: 'Materiały referencyjne' });
    blocks.push({ type: 'list', items: c.refs.map((r) => `${r.label} → ${r.src}`) });
  }
  if (tracks.length) {
    blocks.push({ type: 'heading2', text: 'Ścieżki audio' });
    blocks.push({ type: 'table', rows: [['Ścieżka', 'Kategoria', 'Status'], ...tracks.map((t) => [t.name, t.cat, t.status])], widths: [300, 120, 100] });
  }
  return blocks;
}

/* ------------------------------ scene sheet ------------------------------ */
export function sceneSheetBlocks(project, s) {
  const charById = new Map(project.characters.map((c) => [c.id, c]));
  const shots = project.shots.filter((sh) => sh.sceneId === s.id).sort((a, b) => a.number - b.number);
  const assets = project.assets.filter((a) => (a.sceneIds || []).includes(s.id));
  const tracks = project.audio.tracks.filter((t) => t.sceneId === s.id);
  const blocks = [
    { type: 'title', text: `Scena ${s.number} — ${s.title}` },
    { type: 'subtitle', text: `${SCENE_HEADER(s)}` },
    { type: 'caption', text: `${actName(project, s.actId)} · ${project.title}` },
    { type: 'rule' },
  ];
  const kv = (k, v) => v && blocks.push({ type: 'kv', text: `${k}: ${v}` });
  kv('Status', s.status);
  kv('Czas trwania', `${s.duration} s`);
  kv('Lokacja', s.locationName);
  kv('Pora dnia', s.timeOfDay);
  kv('Postacie', (s.characterIds || []).map((id) => charById.get(id)?.name).filter(Boolean).join(', '));
  kv('Emocje', (s.emotions || []).join(', '));
  kv('Ruch postaci', s.movements);
  kv('Logline', s.logline);
  kv('Streszczenie', s.synopsis);
  kv('Opis akcji', s.description);
  if ((s.beats || []).length) blocks.push({ type: 'heading2', text: 'Beaty' }, { type: 'list', items: s.beats });
  if ((s.props || []).length) blocks.push({ type: 'heading2', text: 'Rekwizyty' }, { type: 'list', items: s.props });
  kv('Wymagane grafiki', s.graphicsNeeds);
  kv('Wymagane wideo', s.videoNeeds);
  kv('Muzyka', s.music);
  kv('Efekty dźwiękowe', s.sfx);
  kv('Notatki reżyserskie', s.directorNotes);
  if (shots.length) {
    blocks.push({ type: 'pagebreak' }, { type: 'heading1', text: 'Storyboard / ujęcia' });
    blocks.push({
      type: 'table',
      rows: [['#', 'Ujęcie', 'Kamera', 'Ruch', 'Czas', 'Status'], ...shots.map((x) => [x.number, x.title, x.cameraPosition, x.cameraMove, `${x.duration}s`, x.status])],
      widths: [30, 190, 150, 140, 50, 60],
    });
    for (const sh of shots) {
      blocks.push({ type: 'heading2', text: `Ujęcie ${sh.number} — ${sh.title}` });
      blocks.push({ type: 'kv', text: `Opis kadru: ${sh.description}` });
      blocks.push({ type: 'kv', text: `Emocja: ${sh.emotion} · Światło: ${sh.lighting}` });
      if (sh.dialogue) blocks.push({ type: 'kv', text: `Dialog: ${sh.dialogue}` });
      if (sh.prompt) blocks.push({ type: 'caption', text: `PROMPT: ${sh.prompt}` });
    }
  }
  if (assets.length) {
    blocks.push({ type: 'heading2', text: 'Materiały sceny' });
    blocks.push({ type: 'table', rows: [['Materiał', 'Typ', 'Status', 'Plik'], ...assets.map((a) => [a.name, a.kind, a.status, a.src || 'upload'])], widths: [200, 60, 70, 220] });
  }
  if (tracks.length) {
    blocks.push({ type: 'heading2', text: 'Ścieżki audio' });
    blocks.push({ type: 'table', rows: [['Ścieżka', 'Kategoria', 'Status', 'Czas'], ...tracks.map((t) => [t.name, t.cat, t.status, fmtClock(t.duration)])], widths: [240, 90, 70, 50] });
  }
  if (s.directorNotes) blocks.push({ type: 'heading2', text: 'Notatki reżyserskie' }, { type: 'note', text: s.directorNotes });
  return blocks;
}

/* --------------------------- prompt packing ------------------------------ */
export function promptText(project, p) {
  const lines = [];
  lines.push(`PROMPT · ${p.name}`);
  lines.push(`Typ: ${p.kind} · Status: ${p.status}`);
  if (p.sceneId) {
    const s = project.scenes.find((x) => x.id === p.sceneId);
    if (s) lines.push(`Scena: #${s.number} ${s.title}`);
  }
  if (p.shotId) {
    const sh = project.shots.find((x) => x.id === p.shotId);
    if (sh) lines.push(`Ujęcie: ${sh.number}. ${sh.title}`);
  }
  lines.push('');
  lines.push(p.text || '');
  if (p.negative) {
    lines.push('');
    lines.push(`NEGATIVE: ${p.negative}`);
  }
  if ((p.refs || []).length) {
    lines.push('');
    lines.push(`REFERENCJE: ${p.refs.join(', ')}`);
  }
  return lines.join('\n');
}

export function exportPromptsTxt(project) {
  const parts = project.prompts.map((p) => promptText(project, p));
  download(`${safeName(project.title)}-prompty.txt`, parts.join('\n\n' + '='.repeat(60) + '\n\n'), 'text/plain;charset=utf-8');
}

export function exportPromptsCsv(project) {
  exportCSV(promptRows(project), `${safeName(project.title)}-prompty.csv`);
}
