/* ==========================================================================
   STORY STUDIO — audio engine
   One persistent <audio> transport shared by every module (library player,
   audio studio, timeline preview), plus a multi-track preview mixer and a
   waveform painter. Real HTMLAudio playback — nothing is simulated.
   ========================================================================== */
import { $, esc, icon, fmtClock, clamp } from './utils.js';
import { bus } from './store.js';

let el = null;
let current = null; // { id, src, title, subtitle, peaks, duration }
let queue = [];
let barEl = null;
let hideTimer = null;

function audioEl() {
  if (el) return el;
  el = new Audio();
  el.preload = 'metadata';
  el.addEventListener('timeupdate', () => {
    bus.emit('audio:time', { current, time: el.currentTime, duration: el.duration });
    if (barEl) paintProgress();
  });
  el.addEventListener('loadedmetadata', () => {
    const real = Number.isFinite(el.duration) ? el.duration : 0;
    // some builds expose no MP3 demuxer and report Infinity; keep the known length
    if (current && real && (!current.duration || !Number.isFinite(current.duration))) current.duration = real;
    bus.emit('audio:meta', { current, duration: real || current?.duration || 0 });
    if (barEl) paintProgress();
  });
  el.addEventListener('play', () => {
    bus.emit('audio:play', { current });
    if (barEl) setPlayIcon(true);
  });
  el.addEventListener('pause', () => {
    bus.emit('audio:pause', { current });
    if (barEl) setPlayIcon(false);
  });
  el.addEventListener('ended', () => {
    bus.emit('audio:ended', { current });
    if (queue.length) {
      const next = queue.shift();
      play(next);
    } else if (barEl) setPlayIcon(false);
  });
  el.addEventListener('error', () => {
    bus.emit('audio:error', { current });
    if (barEl) $('#amErr', barEl)?.style.setProperty('display', 'block');
  });
  return el;
}

/** Global transport bar (created once, injected into <body>). */
function ensureBar() {
  if (barEl) return barEl;
  barEl = document.createElement('div');
  barEl.className = 'transport';
  barEl.id = 'transport';
  barEl.hidden = true;
  barEl.innerHTML = `
    <button class="transport__play" type="button" data-t="toggle" aria-label="Play/Pause">${icon('play')}</button>
    <div class="transport__art" data-t="art">${icon('audio')}</div>
    <div class="transport__meta">
      <strong data-t="title">—</strong>
      <span data-t="sub">—</span>
    </div>
    <div class="transport__mid">
      <div class="transport__scrub" data-t="scrub" role="slider" tabindex="0" aria-label="Pozycja odtwarzania">
        <div class="transport__track"><i data-t="fill"></i></div>
      </div>
      <div class="transport__time"><span data-t="cur">0:00</span> / <span data-t="dur">0:00</span></div>
    </div>
    <div class="transport__controls">
      <button class="iconbtn iconbtn--sm" type="button" data-t="back" title="−10 s">${icon('chevron-left')}</button>
      <button class="iconbtn iconbtn--sm" type="button" data-t="fwd" title="+10 s">${icon('chevron-right')}</button>
      <input class="transport__vol" data-t="vol" type="range" min="0" max="1" step="0.01" value="0.85" aria-label="Głośność" />
      <span class="transport__err" id="amErr" style="display:none" title="Nie można odtworzyć pliku">!</span>
      <button class="iconbtn iconbtn--sm" type="button" data-t="close" aria-label="Zamknij odtwarzacz">${icon('x')}</button>
    </div>
  `;
  document.body.appendChild(barEl);

  const q = (k) => $(`[data-t="${k}"]`, barEl);
  q('toggle').addEventListener('click', () => toggle());
  q('back').addEventListener('click', () => seek(el.currentTime - 10));
  q('fwd').addEventListener('click', () => seek(el.currentTime + 10));
  q('vol').addEventListener('input', (e) => setVolume(Number(e.target.value)));
  q('close').addEventListener('click', () => stop());
  q('scrub').addEventListener('click', (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const ratio = clamp((e.clientX - r.left) / r.width, 0, 1);
    const total = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : current?.duration || 0;
    seek(total * ratio);
  });
  q('scrub').addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') seek(el.currentTime + 5);
    if (e.key === 'ArrowLeft') seek(el.currentTime - 5);
  });
  return barEl;
}

function setPlayIcon(playing) {
  if (!barEl) return;
  const btn = $('[data-t="toggle"]', barEl);
  if (btn) btn.innerHTML = icon(playing ? 'pause' : 'play');
}

function paintProgress() {
  if (!barEl || !current) return;
  const q = (k) => $(`[data-t="${k}"]`, barEl);
  const dur = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : current.duration || 0;
  const ratio = dur ? clamp(el.currentTime / dur, 0, 1) : 0;
  q('fill').style.width = `${(ratio * 100).toFixed(2)}%`;
  q('cur').textContent = fmtClock(el.currentTime);
  q('dur').textContent = fmtClock(dur);
}

export function play(item, list = null) {
  if (!item || !item.src) {
    bus.emit('audio:error', { current: item });
    return false;
  }
  ensureBar().hidden = false;
  current = item;
  queue = list ? list.filter((x) => x.id !== item.id && x.src) : [];
  el = audioEl();
  el.src = item.src;
  el.volume = Number($('[data-t="vol"]', barEl)?.value || 0.85);
  const q = (k) => $(`[data-t="${k}"]`, barEl);
  q('title').textContent = item.title || item.name || 'Materiał audio';
  q('sub').textContent = item.subtitle || item.cat || '';
  q('art').innerHTML = icon('audio');
  $('#amErr', barEl).style.display = 'none';
  const p = el.play();
  if (p && p.catch) {
    p.catch(() => {
      bus.emit('audio:blocked', { current });
      setPlayIcon(false);
    });
  }
  setPlayIcon(true);
  paintProgress();
  bus.emit('audio:start', { current: item });
  return true;
}

export function toggle() {
  if (!el || !current) return;
  if (el.paused) {
    el.play().catch(() => {});
  } else el.pause();
}

export function pause() {
  el?.pause();
}
export function seek(t) {
  if (!el) return;
  el.currentTime = clamp(t, 0, el.duration || 0);
  paintProgress();
}
export function setVolume(v) {
  if (el) el.volume = clamp(v, 0, 1);
}
export function stop() {
  if (el) {
    el.pause();
    el.currentTime = 0;
  }
  current = null;
  queue = [];
  if (barEl) barEl.hidden = true;
  bus.emit('audio:stop', {});
}
export function getCurrent() {
  return current;
}
export function isPlaying() {
  return !!el && !el.paused;
}
export function getTime() {
  return el?.currentTime || 0;
}
export function getDuration() {
  return el?.duration || current?.duration || 0;
}
export function setQueue(list) {
  queue = (list || []).filter((x) => x.id !== current?.id && x.src);
}

/* -------------------------------------------------------------------------
   multi-track preview mixer (audio timeline)
   Plays several sources in sync from their offsets for a scene preview.
   ------------------------------------------------------------------------- */
export class PreviewMixer {
  constructor() {
    this.ctx = null;
    this.nodes = new Map();
    this.startedAt = 0;
    this.playing = false;
  }

  async prepare(tracks, { onTime, onEnd } = {}) {
    this.stop();
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) throw new Error('Brak Web Audio API w tej przeglądarce');
    this.ctx = this.ctx || new AC();
    if (this.ctx.state === 'suspended') await this.ctx.resume();
    this.onTime = onTime;
    this.onEnd = onEnd;
    this.tracks = tracks;
    return this.ctx;
  }

  async play() {
    if (!this.ctx || !this.tracks) return;
    this.stopNodes();
    const now = this.ctx.currentTime;
    this.startedAt = now;
    this.playing = true;
    this.maxEnd = 0;
    let pending = 0;
    for (const t of this.tracks) {
      if (!t.src || t.muted) continue;
      pending++;
      try {
        const res = await fetch(t.src);
        const buf = await res.arrayBuffer();
        const decoded = await this.ctx.decodeAudioData(buf);
        const gain = this.ctx.createGain();
        gain.gain.value = Number(t.volume ?? 0.8);
        gain.connect(this.ctx.destination);
        const src = this.ctx.createBufferSource();
        src.buffer = decoded;
        src.connect(gain);
        const offset = Math.max(0, Number(t.start ?? t.offset) || 0);
        const dur = Number(t.duration) || decoded.duration;
        src.start(now + offset, 0, dur);
        this.nodes.set(t.id, { src, gain });
        this.maxEnd = Math.max(this.maxEnd, offset + dur);
      } catch (e) {
        console.warn('[mixer] decode failed', t.src, e);
      }
      pending--;
    }
    if (!this.nodes.size) {
      this.playing = false;
      throw new Error('Żaden materiał audio nie mógł zostać wczytany');
    }
    this.timer = setInterval(() => {
      const t = this.ctx.currentTime - this.startedAt;
      this.onTime?.(t);
      if (t >= this.maxEnd + 0.05) {
        this.stop();
        this.onEnd?.();
      }
    }, 60);
  }

  stopNodes() {
    this.nodes.forEach(({ src }) => {
      try {
        src.stop();
      } catch (e) { /* already stopped */ }
    });
    this.nodes.clear();
    clearInterval(this.timer);
  }

  stop() {
    this.stopNodes();
    this.playing = false;
  }

  position() {
    if (!this.ctx || !this.playing) return 0;
    return this.ctx.currentTime - this.startedAt;
  }

  setVolume(id, v) {
    const n = this.nodes.get(id);
    const val = clamp(v, 0, 1);
    if (n) {
      n.baseVolume = val;
      if (!n.muted) n.gain.gain.value = val;
    }
    const t = this.tracks?.find?.((x) => x.id === id);
    if (t) t.volume = val;
  }

  /** Mute or unmute a single channel without losing its volume. */
  setMuted(id, muted) {
    const n = this.nodes.get(id);
    const t = this.tracks?.find?.((x) => x.id === id);
    if (t) t.muted = !!muted;
    if (!n) return;
    n.muted = !!muted;
    n.gain.gain.value = muted ? 0 : (n.baseVolume ?? t?.volume ?? 0.8);
  }
}

/* -------------------------------------------------------------------------
   waveform rendering
   ------------------------------------------------------------------------- */
export function waveformHTML(peaks, { accent = false, count = null } = {}) {
  const arr = Array.isArray(peaks) && peaks.length ? peaks : synthesize('x');
  let list = arr;
  if (count && arr.length !== count) {
    list = [];
    for (let i = 0; i < count; i++) list.push(arr[Math.floor((i / count) * arr.length)]);
  }
  return `<div class="waveform${accent ? ' waveform--accent' : ''}" aria-hidden="true">${list
    .map((p) => `<i style="height:${Math.round(clamp(p, 0.06, 1) * 100)}%"></i>`)
    .join('')}</div>`;
}

/** Deterministic pseudo-waveform for assets without stored peaks. */
export function synthesize(seed, n = 56) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const out = [];
  let x = h >>> 0;
  for (let i = 0; i < n; i++) {
    x ^= x << 13;
    x >>>= 0;
    x ^= x >> 17;
    x ^= x << 5;
    x >>>= 0;
    const base = 0.2 + ((x % 1000) / 1000) * 0.75;
    const env = Math.sin((Math.PI * (i + 1)) / (n + 1)) ** 0.5;
    out.push(Number((base * env).toFixed(3)));
  }
  return out;
}

/** Decode an uploaded audio file to peaks (best effort; falls back to synth). */
export async function peaksFromFile(file) {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return synthesize(file.name);
    const ctx = new AC();
    const buf = await ctx.decodeAudioData(await file.arrayBuffer());
    const data = buf.getChannelData(0);
    const n = 64;
    const step = Math.floor(data.length / n);
    const peaks = [];
    for (let i = 0; i < n; i++) {
      let max = 0;
      for (let j = 0; j < step; j += 8) {
        const v = Math.abs(data[i * step + j] || 0);
        if (v > max) max = v;
      }
      peaks.push(Number(Math.min(1, max * 1.8).toFixed(3)));
    }
    ctx.close();
    return peaks;
  } catch (e) {
    return synthesize(file.name);
  }
}

export function durationFromFile(file) {
  return new Promise((resolve) => {
    const isVideo = /^video\//.test(file.type);
    const node = document.createElement(isVideo ? 'video' : 'audio');
    node.preload = 'metadata';
    const url = URL.createObjectURL(file);
    node.src = url;
    const done = (d) => {
      URL.revokeObjectURL(url);
      resolve(Number.isFinite(d) ? d : 0);
    };
    node.addEventListener('loadedmetadata', () => done(node.duration));
    node.addEventListener('error', () => done(0));
    setTimeout(() => done(node.duration || 0), 4000);
  });
}

/* transport styles are injected once so any module gets them */
const style = document.createElement('style');
style.textContent = `
.transport{position:fixed;left:calc(var(--rail-w) + 14px);right:14px;bottom:14px;z-index:95;display:grid;
  grid-template-columns:44px 40px minmax(120px,1fr) minmax(180px,2fr) auto;align-items:center;gap:12px;
  padding:9px 13px;border-radius:12px;border:1px solid var(--line-strong);background:color-mix(in srgb,var(--surface-3) 92%,transparent);
  backdrop-filter:blur(14px);box-shadow:var(--shadow-lg);animation:transportin 220ms var(--ease)}
@keyframes transportin{from{transform:translateY(18px);opacity:0}}
.transport[hidden]{display:none}
.transport__play{width:40px;height:40px;border-radius:50%;background:var(--accent);color:var(--accent-ink);display:grid;place-content:center}
.transport__play svg{width:16px;height:16px}
.transport__art{width:38px;height:38px;border-radius:8px;background:var(--surface-4);display:grid;place-content:center;color:var(--accent)}
.transport__art svg{width:17px;height:17px}
.transport__meta{min-width:0}
.transport__meta strong{display:block;font-size:12.5px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.transport__meta span{display:block;font-size:10.5px;color:var(--ink-faint);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.transport__mid{display:flex;align-items:center;gap:10px;min-width:0}
.transport__scrub{flex:1 1 auto;height:22px;display:flex;align-items:center;cursor:pointer;min-width:60px}
.transport__track{position:relative;width:100%;height:4px;border-radius:3px;background:color-mix(in srgb,var(--ink) 15%,transparent);overflow:hidden}
.transport__track i{position:absolute;inset:0 auto 0 0;width:0;background:var(--accent);border-radius:3px}
.transport__time{font-family:var(--font-mono);font-size:10.5px;color:var(--ink-mute);white-space:nowrap;font-variant-numeric:tabular-nums}
.transport__controls{display:flex;align-items:center;gap:4px}
.transport__vol{width:64px;accent-color:var(--accent)}
.transport__err{width:18px;height:18px;border-radius:50%;display:grid;place-content:center;background:var(--danger-soft);color:var(--danger);font-size:11px;font-weight:700}
@media (max-width:900px){.transport{left:10px;right:10px;bottom:10px;grid-template-columns:40px 1fr auto;grid-template-areas:"play meta controls" "mid mid mid";gap:8px}
  .transport__art{display:none}.transport__play{grid-area:play}.transport__meta{grid-area:meta}.transport__mid{grid-area:mid}.transport__controls{grid-area:controls}
  .transport__vol{display:none}}
`;
document.head.appendChild(style);

export const audio = { play, pause, toggle, seek, stop, setVolume, getCurrent, isPlaying, getTime, getDuration, setQueue };
