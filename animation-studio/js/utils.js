// Small deterministic-ish helpers shared by the generator views.

export function newSeed() {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  return bytes.reduce((acc, b) => acc * 256 + b, 0) % 1_000_000;
}

/** mulberry32 — the same seed always yields the same sequence. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const pick = (random, list) => list[Math.floor(random() * list.length) % list.length];

export function shuffle(random, list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export const pad2 = (n) => String(n).padStart(2, '0');

export const pad3 = (n) => String(n).padStart(3, '0');

export function slug(text, fallback = 'item') {
  const s = String(text ?? '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 48);
  return s || fallback;
}

export function titleCase(text) {
  return String(text ?? '').replace(/\b[a-z]/g, (c) => c.toUpperCase());
}

/** Split a comma/newline list into trimmed, unique entries. */
export function parseList(text) {
  return [...new Set(String(text ?? '').split(/[,\n]/).map((s) => s.trim()).filter(Boolean))];
}

export function formatDuration(seconds) {
  const total = Math.max(0, Math.round(Number(seconds) || 0));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${pad2(s)}`;
}

export function formatBytes(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function timeAgo(value) {
  if (!value) return 'never';
  const ms = Date.now() - new Date(value).getTime();
  if (!Number.isFinite(ms)) return 'never';
  const minutes = Math.round(ms / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.round(hours / 24)} d ago`;
}

/** SRT timestamp: 00:00:01,500 */
export function srtTime(seconds) {
  const ms = Math.max(0, Math.round(Number(seconds) * 1000));
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const rest = ms % 1000;
  return `${String(h).padStart(2, '0')}:${pad2(m)}:${pad2(s)},${String(rest).padStart(3, '0')}`;
}

/** Fill {placeholders} in a prompt template. Missing keys stay visible. */
export function fillTemplate(template, values) {
  return String(template ?? '').replace(/\{(\w+)\}/g, (match, key) => {
    const value = values[key];
    return value == null || value === '' ? match : String(value);
  });
}

export function templateVars(template) {
  return [...new Set([...String(template ?? '').matchAll(/\{(\w+)\}/g)].map((m) => m[1]))];
}

/** Download a blob or string as a file. */
export function download(filename, content, type = 'application/json') {
  const blob = content instanceof Blob ? content : new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function toCsv(rows) {
  return rows.map((row) => row.map((cell) => {
    const text = cell == null ? '' : String(cell);
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  }).join(',')).join('\r\n');
}
