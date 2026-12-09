/* ==========================================================================
   STORY STUDIO — utility kit
   DOM helpers, escaping, formatting, ids, events, tiny templating.
   ========================================================================== */
import { VIDEO_POSTERS } from '../data/assets.js';

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

export const raw = (s) => ({ __raw: String(s ?? '') });

/**
 * Tagged template for HTML fragments.
 *
 * Interpolations are inserted verbatim so fragments can be composed freely:
 *   html`<ul>${items.map((i) => html`<li>${esc(i)}</li>`)}</ul>`
 * Every user-entered value MUST be escaped at the call site with esc().
 * (This is the convention used across all views; see `esc()` above.)
 */
export function html(strings, ...vals) {
  let out = '';
  for (let i = 0; i < strings.length; i++) {
    out += strings[i];
    if (i < vals.length) {
      const v = vals[i];
      if (v == null || v === false) continue;
      if (Array.isArray(v)) out += v.filter((x) => x != null && x !== false).join('');
      else out += v;
    }
  }
  return out;
}

/** Attribute helper for raw fragments. */
export const attr = (v) => esc(v);

let seq = 0;
export const uid = (prefix = 'id') =>
  `${prefix}_${Date.now().toString(36)}${(seq++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
export const round = (n, d = 0) => Math.round(n * 10 ** d) / 10 ** d;

/* --- DOM ----------------------------------------------------------------- */
export function $(sel, root = document) {
  return root.querySelector(sel);
}
export function $$(sel, root = document) {
  return Array.from(root.querySelectorAll(sel));
}
export function frag(htmlString) {
  const t = document.createElement('template');
  t.innerHTML = htmlString.trim();
  return t.content;
}
export function icon(name, cls = '') {
  return `<svg class="${cls}" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
}
export function mount(target, content) {
  if (typeof content === 'string') target.innerHTML = content;
  else if (content instanceof Node) {
    target.textContent = '';
    target.appendChild(content);
  }
}
export function delegate(root, type, selector, handler, opts) {
  const fn = (ev) => {
    const t = ev.target instanceof Element ? ev.target.closest(selector) : null;
    if (t && root.contains(t)) handler(ev, t);
  };
  root.addEventListener(type, fn, opts);
  return () => root.removeEventListener(type, fn, opts);
}

/* --- async --------------------------------------------------------------- */
export function debounce(fn, wait = 300) {
  let t;
  const wrapped = (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), wait);
  };
  wrapped.cancel = () => clearTimeout(t);
  wrapped.flush = (...args) => {
    clearTimeout(t);
    fn(...args);
  };
  return wrapped;
}
export const tick = () => new Promise((r) => setTimeout(r, 0));
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* --- format -------------------------------------------------------------- */
const nf = new Intl.NumberFormat('pl-PL');
export const fmtNum = (n) => nf.format(n || 0);

export function fmtBytes(bytes) {
  if (!bytes) return '—';
  const units = ['B', 'KB', 'MB', 'GB'];
  let i = 0;
  let n = bytes;
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024;
    i++;
  }
  return `${n.toFixed(n >= 10 || i === 0 ? 0 : 1)} ${units[i]}`;
}

/** 90 → "1:30", 3725 → "1:02:05" */
export function fmtClock(seconds, withH = true) {
  const raw = Number(seconds);
  // streaming sources without headers report Infinity/NaN — show a neutral 0:00
  const s = Number.isFinite(raw) ? Math.max(0, Math.round(raw)) : 0;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h && withH) return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  return `${h ? h * 60 + m : m}:${String(sec).padStart(2, '0')}`;
}
/**
 * Resolve a poster for a media asset. The repository catalogue stores stills
 * under their own extension (.jpg / .png), so the mapping comes from the
 * generated VIDEO_POSTERS table rather than a blind extension swap. Returns ''
 * when no still is known — views then render the film icon instead of a 404.
 */
export function posterFor(asset) {
  if (!asset) return '';
  if (asset.poster) return asset.poster;
  const src = asset.src || '';
  if (VIDEO_POSTERS[src]) return VIDEO_POSTERS[src];
  if (asset.kind !== 'video' && !/\.(mp4|webm|mov)$/i.test(src)) return src;
  return '';
}
export const fmtMinutes = (sec) => `${Math.floor((Number(sec) || 0) / 60)} min ${Math.round((Number(sec) || 0) % 60)} s`;

const dtLong = new Intl.DateTimeFormat('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' });
const dtShort = new Intl.DateTimeFormat('pl-PL', { day: '2-digit', month: '2-digit', year: 'numeric' });
const dtTime = new Intl.DateTimeFormat('pl-PL', { hour: '2-digit', minute: '2-digit' });
const dtStamp = new Intl.DateTimeFormat('pl-PL', {
  day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
});

export const fmtDate = (v) => (v ? dtLong.format(new Date(v)) : '—');
export const fmtDateShort = (v) => (v ? dtShort.format(new Date(v)) : '—');
export const fmtDateTime = (v) => (v ? dtStamp.format(new Date(v)) : '—');
export const fmtTime = (v) => (v ? dtTime.format(new Date(v)) : '—');

export function fmtRelative(v) {
  if (!v) return '—';
  const then = new Date(v).getTime();
  const diff = Date.now() - then;
  const abs = Math.abs(diff);
  const min = 60e3;
  const hour = 60 * min;
  const day = 24 * hour;
  if (abs < 45e3) return 'przed chwilą';
  if (abs < hour) return `${Math.round(abs / min)} min temu`;
  if (abs < day) return `${Math.round(abs / hour)} godz. temu`;
  if (abs < 2 * day) return diff > 0 ? 'wczoraj' : 'jutro';
  if (abs < 30 * day) return `${Math.round(abs / day)} dni temu`;
  return dtShort.format(new Date(v));
}

export function fmtDuration(sec) {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m ? `${m} min ${r}s` : `${r} s`;
}

/** Polish pluralisation: 1 scena, 2 sceny, 5 scen */
export function plural(n, one, few, many) {
  const x = Math.abs(Number(n) || 0);
  if (x === 1) return one;
  const mod10 = x % 10;
  const mod100 = x % 100;
  if (mod10 >= 2 && mod10 <= 4 && !(mod100 >= 12 && mod100 <= 14)) return few;
  return many;
}
export const countLabel = (n, one, few, many) => `${fmtNum(n)} ${plural(n, one, few, many)}`;

/* --- text ---------------------------------------------------------------- */
export const slugify = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/ą/g, 'a').replace(/ć/g, 'c').replace(/ę/g, 'e').replace(/ł/g, 'l')
    .replace(/ń/g, 'n').replace(/ó/g, 'o').replace(/ś/g, 's').replace(/ź/g, 'z').replace(/ż/g, 'z')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);

export const initials = (name) =>
  String(name || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

export function truncate(s, n = 120) {
  const str = String(s || '');
  return str.length > n ? `${str.slice(0, n - 1).trimEnd()}…` : str;
}

export function normalizeQuery(q) {
  return String(q || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ł/g, 'l')
    .trim();
}

/** Simple fuzzy-ish match used by search & palette. */
export function matches(haystack, needle) {
  const q = normalizeQuery(needle);
  if (!q) return true;
  return normalizeQuery(haystack).includes(q);
}

export function highlight(text, query) {
  const t = String(text || '');
  const q = String(query || '').trim();
  if (!q) return esc(t);
  const norm = normalizeQuery(t);
  const nq = normalizeQuery(q);
  const idx = norm.indexOf(nq);
  if (idx < 0) return esc(t);
  // map normalized index back approximately by scanning original string
  let count = 0;
  let start = -1;
  for (let i = 0; i < t.length; i++) {
    if (count === idx) {
      start = i;
      break;
    }
    const c = t[i].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    count += c.length;
  }
  if (start < 0) return esc(t);
  const end = Math.min(t.length, start + q.length);
  return `${esc(t.slice(0, start))}<mark>${esc(t.slice(start, end))}</mark>${esc(t.slice(end))}`;
}

/* --- misc ---------------------------------------------------------------- */
export function download(filename, content, mime = 'application/json') {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (e) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (err) {
      ok = false;
    }
    ta.remove();
    return ok;
  }
}

export function safeJSON(str, fallback = null) {
  try {
    return JSON.parse(str);
  } catch (e) {
    return fallback;
  }
}

export const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
export const modKey = isMac ? '⌘' : 'Ctrl';

export function focusTrap(root) {
  const sel = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  const onKey = (e) => {
    if (e.key !== 'Tab') return;
    const items = $$(sel, root).filter((el) => el.offsetParent !== null || el === document.activeElement);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };
  root.addEventListener('keydown', onKey);
  return () => root.removeEventListener('keydown', onKey);
}

export const isTypingTarget = (el) => {
  if (!el) return false;
  const tag = el.tagName;
  return el.isContentEditable || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
};

/* --- media helpers ------------------------------------------------------- */
export const MIME_BY_EXT = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml',
  mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime',
  mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg', m4a: 'audio/mp4', aac: 'audio/aac', flac: 'audio/flac',
};
export function kindFromMime(mime = '', name = '') {
  const m = String(mime).toLowerCase();
  if (m.startsWith('image/')) return 'image';
  if (m.startsWith('video/')) return 'video';
  if (m.startsWith('audio/')) return 'audio';
  const ext = String(name).split('.').pop().toLowerCase();
  const guess = MIME_BY_EXT[ext] || '';
  if (guess.startsWith('image/')) return 'image';
  if (guess.startsWith('video/')) return 'video';
  if (guess.startsWith('audio/')) return 'audio';
  return 'unknown';
}

/** Thumbnail path for repo artwork (master PNG → assets/thumbs/…webp) */
export function thumbFor(relPath) {
  const m = String(relPath).match(/^\.\.\/assets\/img\/(.+)\.(png|jpg|jpeg)$/i);
  if (!m) return null;
  return `https://adrianmikigo-cloud.github.io/04/assets/thumbs/${m[1]}.webp`;
}
