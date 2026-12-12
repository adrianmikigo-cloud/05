// Ślad dźwięku — application shell.
//
// Wires the sequencer (js/sequencer.js), the instruments and the
// visualisers together: pick a track, pick a picture, play, tweak, export.

import { createRig, Player } from './sequencer.js';
import { TRACKS, TRACK_BY_ID } from './tracks.js';
import { EFFECTS, EFFECT_ORDER, DEFAULT_EFFECT, readBands } from './visuals.js?v=5';
import { renderTrack, download } from './export-wav.js';
import { recordCanvas, downloadBlob } from './export-video.js';
import { newSeed } from './random.js';

const $ = (selector, root = document) => root.querySelector(selector);
const setStatus = (text) => {
  const node = $('[data-status]');
  if (node) node.textContent = text;
};
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

const state = {
  trackId: 'roots',
  background: 'transparent',
  effect: DEFAULT_EFFECT,
  playing: false,
  palette: 'track',
  sensitivity: 1,
  glow: 0.55,
  paused: false,
  // the generative side: same seed = same take, so the WAV matches the listen
  seed: newSeed(),
  improvise: true,
  vary: true,
  humanise: true,
};

const takeLabel = () => `Wariacja ${String((state.seed % 997) + 1)}`;

let ctx = null;
let rig = null;
let player = null;
let analyser = null;
let source = null;
let spectrum = new Uint8Array(1024);
let wave = new Uint8Array(2048);
let bands = {};
let beat = 0;
let punch = 0;
let phase = 0;
let lastFrame = 0;
let visualTime = 0;

/* ------------------------------------------------------------------ setup --- */

function resize(canvas) {
  const rect = canvas.getBoundingClientRect();
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(rect.width * ratio);
  canvas.height = Math.round(rect.height * ratio);
  const pen = canvas.getContext('2d');
  pen.setTransform(ratio, 0, 0, ratio, 0, 0);
  return { pen, w: rect.width, h: rect.height };
}

function buildTrackList() {
  const list = $('[data-tracks]');
  list.innerHTML = TRACKS.map(
    (track) => `
      <button class="track ${track.id === state.trackId ? 'is-active' : ''}" data-track="${track.id}"
              aria-pressed="${track.id === state.trackId}">
        <span class="track__dot track__dot--${track.palette}"></span>
        <span class="track__body">
          <strong>${track.name}</strong>
          <span>${track.bpm} BPM · ${track.key}</span>
        </span>
      </button>`,
  ).join('');
  list.addEventListener('click', (event) => {
    const button = event.target.closest('[data-track]');
    if (button) selectTrack(button.dataset.track);
  });
}

function buildEffectList() {
  const list = $('[data-effects]');
  const packs = ['Klasyczne', 'Kosmos', 'Neon i rytm', 'Żywioły', 'Wymiar 3D', 'Żywe struktury', 'Kosmiczne podróże', 'Głębokie 3D'];
  list.innerHTML = packs.map((pack) => `
    <div class="effect-pack">
      <h3>${pack}</h3>
      <div class="effect-pack__items">${EFFECT_ORDER.filter((key) => (EFFECTS[key].pack || 'Klasyczne') === pack).map((key) => `
        <button class="effect ${key === state.effect ? 'is-active' : ''}" data-effect="${key}"
                aria-pressed="${key === state.effect}" title="${EFFECTS[key].hint}">${EFFECTS[key].name}</button>`).join('')}
      </div>
    </div>`).join('');
  list.addEventListener('click', (event) => {
    const button = event.target.closest('[data-effect]');
    if (button) selectEffect(button.dataset.effect);
  });
}

function describeTrack() {
  const track = TRACK_BY_ID[state.trackId];
  $('[data-track-name]').textContent = track.name;
  $('[data-track-blurb]').textContent = track.blurb;
  $('[data-track-meta]').textContent = `${track.bpm} BPM · ${track.key} · ${track.voices.join(' · ')}`;
  document.documentElement.dataset.track = track.id;
  document.body.dataset.palette = state.palette === 'track' ? track.palette : state.palette;
  // the tricolour frame is a signature of that one track, not a default decoration
  const palette = paletteFor(track);
  document.body.dataset.third = palette.third ? 'on' : 'off';
  if (palette.third) document.body.style.setProperty('--accent-3', palette.third);
  else document.body.style.removeProperty('--accent-3');
}

function describeTake() {
  const take = $('[data-take]');
  if (take) take.textContent = takeLabel();
}

function selectTrack(id) {
  if (id === state.trackId) return;
  const wasPlaying = state.playing;
  const at = performance.now();
  stop();
  state.trackId = id;
  $$('[data-tracks] [data-track]').forEach((button) => {
    const active = button.dataset.track === id;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  describeTrack();
  resize(canvas);
  draw(at);
  if (wasPlaying) play();
}

function selectEffect(key) {
  state.effect = key;
  EFFECTS[key].reset?.();
  $$('[data-effect]').forEach((button) => {
    const active = button.dataset.effect === key;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  $('[data-effect-hint]').textContent = EFFECTS[key].hint;
}

/* ------------------------------------------------------------------- audio --- */

let audioSetup = null;
async function ensureAudio() {
  // First-pointer prewarming and the play button can arrive together. Share
  // their setup promise so the player never sees a half-initialised rig.
  if (!audioSetup) {
    audioSetup = (async () => {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) throw new Error('Ten browser nie obsługuje Web Audio');
      ctx = new Audio({ latencyHint: 'interactive' });
      rig = await createRig(ctx);
      const analyserNode = ctx.createAnalyser();
      analyserNode.fftSize = 2048;
      analyserNode.smoothingTimeConstant = 0.78;
      const input = ctx.createGain();
      input.gain.value = 0.92;
      // Analyser sits on a parallel tap of the master so muting doesn't stop the picture.
      rig.master.connect(input);
      input.connect(analyserNode);
      analyser = analyserNode;
      spectrum = new Uint8Array(analyser.frequencyBinCount);
      wave = new Uint8Array(analyser.fftSize);
    })();
  }
  try { await audioSetup; }
  catch (error) {
    audioSetup = null;
    if (ctx) ctx.close().catch(() => {});
    ctx = rig = analyser = null;
    throw error;
  }
}

async function play() {
  await ensureAudio();
  await ctx.resume();
  stop();
  $('[data-status]').textContent = 'Odtwarzanie…';
  player = new Player(ctx, rig, state.trackId, {
    seed: state.seed,
    improvise: state.improvise,
    vary: state.vary,
    onStep({ local, time }) {
      if (local === 0 || local === 4 || local === 8 || local === 12) {
        beat += 1;
      }
      if (local === 0 || local === 8) punch = 1;
      phase = local / 16;
    },
  });
  // the humanise switch scales the drift written into the composer
  player.track = { ...player.track, humanise: state.humanise ? 1 : 0 };
  player.start();
  state.playing = true;
  $('[data-play]').classList.add('is-playing', 'is-hidden');
  $('[data-play]').setAttribute('aria-label', 'Wstrzymaj');
  $('[data-play]').innerHTML = pauseIcon;
  startLoop();
}

function stop() {
  if (player) {
    player.stop();
    player = null;
  }
  state.playing = false;
  const button = $('[data-play]');
  if (button) {
    button.classList.remove('is-playing');
    button.setAttribute('aria-label', 'Odtwórz');
    button.innerHTML = playIcon;
  }
}

const playIcon = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M8 5l11 7-11 7z" fill="currentColor"/></svg>`;
const pauseIcon = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M7 5h3.4v14H7zM13.6 5H17v14h-3.4z" fill="currentColor"/></svg>`;

/* ----------------------------------------------------------------- drawing --- */

const canvas = $('[data-canvas]');
let view = resize(canvas);
let backdrop = null;
let pendingBackdrop = null;
let backgroundLoop = true;

function disposeBackdrop(item) {
  if (!item) return;
  item.element.onload = null;
  item.element.onerror = null;
  item.element.onloadeddata = null;
  if (item.type === 'video') {
    item.element.pause();
    item.element.removeAttribute('src');
    item.element.load();
  } else {
    item.element.removeAttribute('src');
  }
  URL.revokeObjectURL(item.url);
}

function activateBackdrop(item) {
  if (pendingBackdrop !== item) return;
  disposeBackdrop(backdrop);
  backdrop = item;
  pendingBackdrop = null;
  state.background = item.type;
  document.body.dataset.background = item.type;
  $$('[data-background]').forEach((button) => {
    const active = button.dataset.background === item.type;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  setStatus(item.playFailed ? 'Nie udało się uruchomić wideo w tle. Spróbuj wybrać plik ponownie.' : `Tło: ${item.name}.`);
}

function clearBackdrop() {
  disposeBackdrop(pendingBackdrop);
  disposeBackdrop(backdrop);
  pendingBackdrop = backdrop = null;
  state.background = 'transparent';
  document.body.dataset.background = 'transparent';
  $$('[data-background]').forEach((button) => {
    const active = button.dataset.background === 'transparent';
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });
}

function loadBackdrop(file, type) {
  disposeBackdrop(pendingBackdrop);
  const element = type === 'image' ? new Image() : document.createElement('video');
  const item = { element, type, url: URL.createObjectURL(file), name: file.name };
  pendingBackdrop = item;
  const fail = () => {
    if (pendingBackdrop !== item) return;
    disposeBackdrop(item);
    pendingBackdrop = null;
    setStatus(`Nie udało się wczytać ${type === 'video' ? 'wideo' : 'obrazu'} — sprawdź format pliku.`);
  };
  element.onerror = fail;
  if (type === 'image') {
    element.onload = () => activateBackdrop(item);
  } else {
    element.muted = true;
    element.defaultMuted = true;
    element.playsInline = true;
    element.loop = backgroundLoop;
    element.preload = 'auto';
    element.onloadeddata = () => activateBackdrop(item);
  }
  element.src = item.url;
  if (type === 'video') {
    element.play().catch(() => {
      if (pendingBackdrop === item || backdrop === item) {
        item.playFailed = true;
        setStatus('Nie udało się uruchomić wideo w tle. Spróbuj wybrać plik ponownie.');
      }
    });
  }
}

function draw(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000 || 0.016);
  lastFrame = now;
  visualTime += dt;
  punch *= Math.pow(0.0025, dt); // fast decay, feels like a kick envelope
  if (!state.playing) phase = (phase + dt * 0.08) % 1;

  if (analyser) {
    analyser.getByteFrequencyData(spectrum);
    analyser.getByteTimeDomainData(wave);
    bands = readBands(spectrum, bands);
  } else {
    bands = { bass: 0, mid: 0, high: 0 };
  }

  const track = TRACK_BY_ID[state.trackId];
  const palette = paletteFor(track);
  const { pen, w, h } = view;
  pen.clearRect(0, 0, w, h);

  if (backdrop) {
    const media = backdrop.element;
    const width = backdrop.type === 'image' ? media.naturalWidth : media.videoWidth;
    const height = backdrop.type === 'image' ? media.naturalHeight : media.videoHeight;
    if (width && height && (backdrop.type === 'image' || media.readyState >= 2)) {
      // Cover-fit and dim either type; drawing into the canvas includes it in exports.
      const ratio = Math.max(w / width, h / height);
      const dw = width * ratio;
      const dh = height * ratio;
      pen.globalAlpha = 0.55;
      pen.drawImage(media, (w - dw) / 2, (h - dh) / 2, dw, dh);
      pen.globalAlpha = 0.45;
      pen.fillStyle = '#05070c';
      pen.fillRect(0, 0, w, h);
      pen.globalAlpha = 1;
    }
  }

  const effect = EFFECTS[state.effect] ?? EFFECTS[DEFAULT_EFFECT];
  pen.save();
  pen.globalCompositeOperation = state.glow > 0.2 ? 'screen' : 'source-over';
  effect.draw({
    pen, w, h, dt, time: visualTime,
    accent: palette.accent,
    secondary: palette.secondary,
    third: palette.third ?? palette.secondary,
    bass: Math.min(1, bands.bass * state.sensitivity * 1.35),
    mid: Math.min(1, bands.mid * state.sensitivity * 1.4),
    high: Math.min(1, bands.high * state.sensitivity * 1.6),
    wave, spectrum,
    beat, phase, punch: state.playing ? punch : 0.12,
    playing: state.playing,
  });
  pen.restore();
  pen.globalAlpha = 1;
}

function loop(now) {
  draw(now);
  frame = requestAnimationFrame(loop);
}

let frame = null;
function startLoop() {
  if (frame === null) frame = requestAnimationFrame(loop);
}

/* ----------------------------------------------------------------- palette --- */

const PALETTES = {
  // Two colours per track; the reggae palettes add the third.
  roots: { accent: '#e8b931', secondary: '#2f9e5b', third: '#d94a33' },
  tricolour: { accent: '#e8b931', secondary: '#2f9e5b', third: '#d94a33' },
  dub: { accent: '#4ad4ff', secondary: '#8f7bff' },
  afro: { accent: '#ff8a3c', secondary: '#ffd166' },
  lofi: { accent: '#d3a9ff', secondary: '#ffb38a' },
  drill: { accent: '#7cf5c8', secondary: '#4ad4ff' },
  ambient: { accent: '#b9e6ff', secondary: '#ffd6f2' },
  soul: { accent: '#ffcf5c', secondary: '#ff7a8a' },
  cinema: { accent: '#f2e8d0', secondary: '#d94a33' },
  skank: { accent: '#ffd23f', secondary: '#ff6b35' },
  trip: { accent: '#b8a6ff', secondary: '#7fb3ff' },
  rave: { accent: '#6bffb8', secondary: '#b06bff' },
  jazz: { accent: '#ffc9a3', secondary: '#a3d5ff' },
  mono: { accent: '#efe7d6', secondary: '#8f8778' },
  neon: { accent: '#39ffd4', secondary: '#ff3fb4' },
  gold: { accent: '#e8b931', secondary: '#f6d77a' },
  ice: { accent: '#9be8ff', secondary: '#d8f3ff' },
  reggae: { accent: '#e8b931', secondary: '#2f9e5b', third: '#d94a33' },
};

function paletteFor(track) {
  if (state.palette === 'track') return PALETTES[track.palette] ?? PALETTES.roots;
  return PALETTES[state.palette] ?? PALETTES.neon;
}

function buildPaletteList() {
  const list = $('[data-palettes]');
  const entries = [
    ['track', 'Z utworu'],
    ['reggae', 'Żółty · zielony · czerwony'],
    ['gold', 'Złoto'],
    ['neon', 'Neon'],
    ['ice', 'Lód'],
    ['mono', 'Mono'],
  ];
  list.innerHTML = entries
    .map(
      ([key, label]) => `
      <button class="palette ${key === state.palette ? 'is-active' : ''}" data-palette="${key}" aria-pressed="${key === state.palette}">
        <span class="palette__swatch palette__swatch--${key}"></span>${label}
      </button>`,
    )
    .join('');
  list.addEventListener('click', (event) => {
    const button = event.target.closest('[data-palette]');
    if (!button) return;
    state.palette = button.dataset.palette;
    $$('[data-palette]').forEach((item) => {
      item.classList.toggle('is-active', item.dataset.palette === state.palette);
      item.setAttribute('aria-pressed', String(item.dataset.palette === state.palette));
    });
    describeTrack();
  });
}

/* ------------------------------------------------------------- interactions --- */

function bindControls() {
  $('[data-play]').addEventListener('click', async () => {
    if (state.playing) {
      stop();
      $('[data-play]').classList.remove('is-hidden');
      $('[data-status]').textContent = 'Wstrzymane.';
    } else {
      try {
        await play();
      } catch (error) {
        $('[data-status]').textContent = `Nie udało się uruchomić dźwięku: ${error.message}`;
      }
    }
  });

  $('[data-sensitivity]').addEventListener('input', (event) => {
    state.sensitivity = Number(event.target.value) / 100;
    $('[data-sensitivity-out]').textContent = `${event.target.value}%`;
  });
  $('[data-glow]').addEventListener('input', (event) => {
    state.glow = Number(event.target.value) / 100;
    $('[data-glow-out]').textContent = `${event.target.value}%`;
  });

  // Background files stay on this device; video is intentionally silent.
  const fileInput = $('[data-background-file]');
  const videoInput = $('[data-background-video-file]');
  $('[data-background-pick]')?.addEventListener('click', () => fileInput?.click());
  $('[data-background-video-pick]')?.addEventListener('click', () => videoInput?.click());
  for (const [input, type] of [[fileInput, 'image'], [videoInput, 'video']]) {
    input?.addEventListener('change', () => {
      const file = input.files?.[0];
      input.value = ''; // permit choosing the same file again
      if (!file) return;
      if (file.type && !file.type.startsWith(`${type}/`)) {
        setStatus(type === 'image' ? 'To nie jest plik obrazu.' : 'To nie jest plik wideo.');
        return;
      }
      loadBackdrop(file, type);
    });
  }
  $('[data-background-loop]')?.addEventListener('change', (event) => {
    backgroundLoop = event.target.checked;
    for (const item of [backdrop, pendingBackdrop]) {
      if (item?.type !== 'video') continue;
      const wasEnded = item.element.ended;
      item.element.loop = backgroundLoop;
      if (backgroundLoop && wasEnded) {
        item.element.currentTime = 0;
        item.element.play().catch(() => setStatus('Nie udało się wznowić wideo w tle.'));
      }
    }
  });
  $('[data-background-clear]')?.addEventListener('click', () => {
    clearBackdrop();
    setStatus('Tło przezroczyste — w wideo zobaczysz czarne tło, a w PNG alfa.');
  });
  window.addEventListener('pagehide', (event) => {
    if (event.persisted) return;
    disposeBackdrop(pendingBackdrop);
    disposeBackdrop(backdrop);
    pendingBackdrop = backdrop = null;
  });

  const random = $('[data-random]');
  random.addEventListener('click', () => {
    const track = TRACKS[Math.floor(Math.random() * TRACKS.length)];
    const effect = EFFECT_ORDER[Math.floor(Math.random() * EFFECT_ORDER.length)];
    selectTrack(track.id);
    selectEffect(effect);
    if (!state.playing) $('[data-play]').click();
  });

  // --- the generative switches -------------------------------------------------
  const applySeed = (restart) => {
    const take = $('[data-take]');
    if (take) take.textContent = takeLabel();
    if (restart && state.playing) {
      play();
    }
  };

  $$('[data-toggle]').forEach((button) => {
    button.addEventListener('click', () => {
      const key = button.dataset.toggle;
      state[key] = !state[key];
      const on = state[key];
      button.classList.toggle('is-on', on);
      button.setAttribute('aria-pressed', String(on));
      // toggling changes the arrangement, so restart the take from the top
      if (state.playing) {
        play();
      } else {
        $('[data-status]').textContent = on
          ? `${button.textContent.trim()} — włączone.`
          : `${button.textContent.trim()} — wyłączone.`;
      }
    });
  });

  $('[data-reroll]')?.addEventListener('click', () => {
    state.seed = newSeed();
    applySeed(true);
    if (!state.playing) $('[data-status]').textContent = `${takeLabel()} — nowa melodia i nowe bicia.`;
  });

  $('[data-export]').addEventListener('click', async (event) => {
    const button = event.currentTarget;
    const bars = Number($('[data-bars]').value);
    button.disabled = true;
    const label = button.textContent;
    button.textContent = 'Renderuję WAV…';
    $('[data-status]').textContent = 'Renderuję plik WAV w przeglądarce…';
    try {
      const blob = await renderTrack(state.trackId, {
        bars,
        seed: state.seed,
        improvise: state.improvise,
        vary: state.vary,
        humanise: state.humanise,
      });
      download(blob, `slad-dzwieku-${state.trackId}-${bars}takty.wav`);
      $('[data-status]').textContent = `Gotowe — ${(blob.size / 1048576).toFixed(1)} MB WAV.`;
    } catch (error) {
      $('[data-status]').textContent = `Eksport nie wyszedł: ${error.message}`;
    } finally {
      button.disabled = false;
      button.textContent = label;
    }
  });

  // Single frame as a transparent PNG — the stage canvas keeps its alpha.
  $('[data-frame-png]')?.addEventListener('click', () => {
    try {
      canvas.toBlob((blob) => {
        if (!blob) {
          setStatus('Nie udało się zapisać klatki.');
          return;
        }
        downloadBlob(blob, `slad-dzwieku-${state.trackId}-${state.effect}.png`);
        setStatus(`Klatka zapisana — ${(blob.size / 1024).toFixed(0)} KB PNG${state.background === 'transparent' ? ' z alfą' : ' z tłem'}.`);
      }, 'image/png');
    } catch (error) {
      setStatus(`Zapis klatki nie wyszedł: ${error.message}`);
    }
  });

  $('[data-video]').addEventListener('click', async (event) => {
    const button = event.currentTarget;
    const seconds = Number($('[data-video-length]').value);
    const label = button.textContent;
    button.disabled = true;
    try {
      if (!state.playing) await play();
      await ensureAudio();
      const { blob, extension, seconds: actual } = await recordCanvas(canvas, ctx, rig.recordDest, {
        seconds,
        fps: Number($('[data-video-fps]').value),
        onProgress: (progress) => {
          button.textContent = `Nagrywam… ${Math.round(progress * 100)}%`;
        },
      });
      const size = (blob.size / 1048576).toFixed(1);
      downloadBlob(blob, `slad-dzwieku-${state.trackId}-${Math.round(actual)}s.${extension}`);
      setStatus(`Wideo gotowe — ${size} MB, ${Math.round(actual)} s (${extension.toUpperCase()}).`);
    } catch (error) {
      setStatus(`Eksport wideo nie wyszedł: ${error.message}`);
    } finally {
      button.disabled = false;
      button.textContent = label;
    }
  });

  $('[data-fullscreen]').addEventListener('click', async () => {
    const stage = $('[data-stage]');
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await stage.requestFullscreen();
    } catch {
      /* iOS Safari refuses; the page still works */
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.target.matches('input, select, textarea')) return;
    if (event.key === 'f' || event.key === 'F') {
      $('[data-fullscreen]').click();
      return;
    }
    if (event.code === 'Space') {
      event.preventDefault();
      $('[data-play]').click();
    }
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      const index = EFFECT_ORDER.indexOf(state.effect);
      const next = (index + (event.key === 'ArrowRight' ? 1 : EFFECT_ORDER.length - 1)) % EFFECT_ORDER.length;
      selectEffect(EFFECT_ORDER[next]);
    }
  });

  const stage = $('[data-stage]');
  let dragged = false;
  stage.addEventListener('pointerdown', () => {
    dragged = false;
  });
  stage.addEventListener('pointerup', (event) => {
    if (dragged || event.target.closest('[data-play]')) return;
    if (state.playing) stop();
    else $('[data-play]').click();
  });
  stage.addEventListener('pointercancel', () => {
    dragged = true;
  });

  window.addEventListener('resize', () => {
    view = resize(canvas);
  });
}

/* -------------------------------------------------------------------- boot --- */

async function warmAudio() {
  // Prepare the context on the first gesture so the play button feels instant.
  try {
    await ensureAudio();
  } catch {
    /* unsupported browser — the button reports it */
  }
}
document.addEventListener('pointerdown', warmAudio, { once: true });

buildTrackList();
buildEffectList();
// counters come from the data, so they can never drift again
const navTracks = $('[data-count-tracks]');
const navEffects = $$('[data-count-effects]');
if (navTracks) navTracks.textContent = String(TRACKS.length);
navEffects.forEach((counter) => { counter.textContent = String(EFFECT_ORDER.length); });
buildPaletteList();
bindControls();
describeTrack();
describeTake();
document.body.dataset.background = 'transparent';
const hashEffect = location.hash.replace(/^#/, '');
selectEffect(EFFECTS[hashEffect] ? hashEffect : DEFAULT_EFFECT);
startLoop();

// Expose a tiny API for the QA harness and for deep links.
window.slad = {
  get state() {
    return { ...state };
  },
  play,
  stop,
  selectTrack,
  selectEffect,
  renderTrack,
  effects: EFFECT_ORDER,
  tracks: TRACKS.map((track) => track.id),
  reroll: () => $('[data-reroll]').click(),
  setSeed: (value) => {
    state.seed = value >>> 0;
    describeTake();
    if (state.playing) play();
  },
  take: () => ({ seed: state.seed, improvise: state.improvise, vary: state.vary, humanise: state.humanise }),
};
