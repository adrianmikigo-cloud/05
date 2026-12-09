/* ==========================================================================
   WARSZAWA MAPA — Interactive Illustrated Book Engine
   Uses vendored GSAP 3.15.1 + PixiJS 8.23.0 + Procedural Web Audio API
   ========================================================================== */
(function () {
  'use strict';

  const SPREADS = window.BOOK_SPREADS || [];
  if (!SPREADS.length) return;

  const hasGSAP = typeof window.gsap !== 'undefined';
  const prefersReduced =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const STORAGE_KEY_IDX = 'wf-book-spread';
  const STORAGE_KEY_THEME = 'wf-book-theme';
  const STORAGE_KEY_FONT = 'wf-book-font';

  const MOODS = {
    'amber-dust': { glow1: '229, 163, 64', glow2: '78, 157, 149', colors: [0xe5a340, 0xf7d894, 0xc5a24a], mode: 'dust', count: 56 },
    mist:         { glow1: '78, 157, 149', glow2: '122, 162, 174', colors: [0x6bb5ad, 0xdce6e4, 0x4e9d95], mode: 'mist', count: 32 },
    sparks:       { glow1: '240, 154, 48', glow2: '186, 72, 38', colors: [0xf5b349, 0xffd782, 0xd46032], mode: 'sparks', count: 64 },
    rain:         { glow1: '86, 138, 152', glow2: '46, 86, 102', colors: [0x8cc0ce, 0xcfe4ea, 0x5c8fa0], mode: 'rain', count: 80 },
    'ink-glow':   { glow1: '229, 163, 64', glow2: '46, 110, 106', colors: [0xe9a03c, 0x4e9d95, 0xf5e6c8], mode: 'dust', count: 62 },
    crimson:      { glow1: '188, 52, 58', glow2: '229, 163, 64', colors: [0xd94b50, 0xe5a340, 0xf2d7a0], mode: 'sparks', count: 52 },
    snow:         { glow1: '165, 198, 214', glow2: '229, 163, 64', colors: [0xf4f7fa, 0xdfe8ee, 0xf7e6c4], mode: 'snow', count: 74 },
    dawn:         { glow1: '240, 184, 116', glow2: '108, 168, 164', colors: [0xf6cfa0, 0xffeacc, 0x7bc2bc], mode: 'dust', count: 58 },
  };

  /* ================= DOM REFERENCES ================= */
  const $ = (id) => document.getElementById(id);
  const html = document.documentElement;
  const bookShell = $('bookShell');
  const bookViewport = $('bookViewport');
  const spreadCurrent = $('spreadCurrent');
  const flipStage = $('flipStage');
  const flipUnderlay = $('flipUnderlay');
  const flipShadowCast = $('flipShadowCast');
  const flipLeaf = $('flipLeaf');
  const flipFrontInner = $('flipFrontInner');
  const flipBackInner = $('flipBackInner');
  const flipSheenFront = $('flipSheenFront');
  const flipSheenBack = $('flipSheenBack');
  const scrollBook = $('scrollBook');
  const stageHint = $('stageHint');

  const topChapterLabel = $('topChapterLabel');
  const topActPill = $('topActPill');
  const topCounter = $('topCounter');
  const progressFill = $('progressFill');
  const dockPages = $('dockPages');
  const spreadRange = $('spreadRange');
  const dockTicks = $('dockTicks');
  const thumbStrip = $('thumbStrip');

  const btnPrev = $('btnPrev');
  const btnNext = $('btnNext');
  const btnPrevSm = $('btnPrevSm');
  const btnNextSm = $('btnNextSm');
  const btnFirst = $('btnFirst');
  const curlPrev = $('curlPrev');
  const curlNext = $('curlNext');
  const btnStripToggle = $('btnStripToggle');

  const btnGame = $('btnGame');
  const storyGame = $('storyGame');
  const gameClose = $('gameClose');
  const gameTitle = $('gameTitle');
  const gameFrameA = $('gameFrameA');
  const gameFrameB = $('gameFrameB');
  const gameProgress = $('gameProgress');
  const gameScene = $('gameScene');
  const gameText = $('gameText');
  const gameChoices = $('gameChoices');
  const gameStatus = $('gameStatus');
  const gameAudio = $('gameAudio');
  const gameRate = $('gameRate');
  const gameAmbience = $('gameAmbience');
  const gameBack = $('gameBack');
  const gameReadSpread = $('gameReadSpread');
  const gameTime = $('gameTime');
  const gameClues = $('gameClues');
  const gameTrust = $('gameTrust');
  const gameInventory = $('gameInventory');
  const gameShotsPanel = $('gameShotsPanel');
  const gameShotImage = $('gameShotImage');
  const gameShotCaption = $('gameShotCaption');
  const gameShotCounter = $('gameShotCounter');
  const gameShotStrip = $('gameShotStrip');
  const gameShotFeedback = $('gameShotFeedback');
  const gameShotPrev = $('gameShotPrev');
  const gameShotNext = $('gameShotNext');
  const gameShotInspect = $('gameShotInspect');
  const gameShotZoom = $('gameShotZoom');
  const gameRestart = $('gameRestart');

  const btnToc = $('btnToc');
  const btnTocClose = $('btnTocClose');
  const tocDrawer = $('tocDrawer');
  const tocBackdrop = $('tocBackdrop');
  const tocList = $('tocList');
  const tocResume = $('tocResume');
  const btnResumeBookmark = $('btnResumeBookmark');

  const btnMode = $('btnMode');
  const lblMode = $('lblMode');
  const btnTheme = $('btnTheme');
  const lblTheme = $('lblTheme');
  const btnFont = $('btnFont');
  const btnSound = $('btnSound');
  const lblSound = $('lblSound');
  const iconSoundOff = $('iconSoundOff');
  const iconSoundOn = $('iconSoundOn');
  const btnFx = $('btnFx');
  const btnFullscreen = $('btnFullscreen');
  const brandHome = $('brandHome');

  const notePopover = $('notePopover');
  const noteClose = $('noteClose');
  const noteTag = $('noteTag');
  const noteTitle = $('noteTitle');
  const noteBody = $('noteBody');

  const lightbox = $('lightbox');
  const lbImg = $('lbImg');
  const lbTitle = $('lbTitle');
  const lbCaption = $('lbCaption');
  const lbDownload = $('lbDownload');
  const lbClose = $('lbClose');
  const toastEl = $('toast');
  const fxCanvas = $('fxCanvas');

  /* ================= STATE ================= */
  let currentIdx = 0;
  let isFlipping = false;
  let isScrollBuilt = false;
  let fxEnabled = !prefersReduced;
  let currentMood = 'amber-dust';
  let activeClueStop = null;
  let toastTimer = null;
  let savedStrokes = [];
  let hasTurnedOnce = false;

  const esc = (str) =>
    String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    if (hasGSAP) {
      window.gsap.fromTo(toastEl, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.25 });
    }
    toastTimer = setTimeout(() => {
      if (hasGSAP) {
        window.gsap.to(toastEl, { opacity: 0, y: 8, duration: 0.25, onComplete: () => (toastEl.hidden = true) });
      } else {
        toastEl.hidden = true;
      }
    }, 2200);
  }

  /* ================= PROCEDURAL WEB AUDIO ENGINE ================= */
  const SoundFX = {
    ctx: null,
    enabled: false,
    ambGain: null,
    ambNodes: [],

    ensureCtx() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
        return this.ctx;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        this.ctx = new AC();
      } catch {
        return null;
      }
      return this.ctx;
    },

    makeNoiseBuffer(ctx, seconds) {
      const len = Math.floor(ctx.sampleRate * seconds);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        last = (last + 0.06 * w) / 1.06;
        data[i] = last * 2.4 + w * 0.18;
      }
      return buf;
    },

    toggle() {
      const ctx = this.ensureCtx();
      if (!ctx) {
        showToast('Audio niedostępne w tej przeglądarce');
        return;
      }
      this.enabled = !this.enabled;
      btnSound.setAttribute('aria-pressed', String(this.enabled));
      iconSoundOff.hidden = this.enabled;
      iconSoundOn.hidden = !this.enabled;
      lblSound.textContent = this.enabled ? 'Dźwięk' : 'Cisza';

      if (this.enabled) {
        this.startAmbient();
        this.playFlip(0.45);
        showToast('Włączono dźwięk kartek i nocną Warszawę');
      } else {
        this.stopAmbient();
        showToast('Wyciszono dźwięk');
      }
    },

    startAmbient() {
      const ctx = this.ensureCtx();
      if (!ctx || this.ambGain) return;
      const now = ctx.currentTime;
      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, now);
      master.gain.linearRampToValueAtTime(0.065, now + 1.4);
      master.connect(ctx.destination);
      this.ambGain = master;

      // Soft Warsaw distant night rain / river breeze
      const src = ctx.createBufferSource();
      src.buffer = this.makeNoiseBuffer(ctx, 4.0);
      src.loop = true;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 390;
      src.connect(lp).connect(master);
      src.start();

      // Subtle warm tram hum drone
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = 62;
      const og = ctx.createGain();
      og.gain.value = 0.22;
      osc.connect(og).connect(master);
      osc.start();

      this.ambNodes = [src, osc];
    },

    stopAmbient() {
      if (!this.ambGain || !this.ctx) return;
      const g = this.ambGain;
      const nodes = this.ambNodes;
      this.ambGain = null;
      this.ambNodes = [];
      const now = this.ctx.currentTime;
      g.gain.cancelScheduledValues(now);
      g.gain.linearRampToValueAtTime(0.0001, now + 0.45);
      setTimeout(() => {
        nodes.forEach((n) => { try { n.stop(); } catch {} });
      }, 500);
    },

    playFlip(volume = 0.34) {
      if (!this.enabled) return;
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const dur = 0.42;
      const src = ctx.createBufferSource();
      src.buffer = this.makeNoiseBuffer(ctx, dur);

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 1.3;
      bp.frequency.setValueAtTime(750, now);
      bp.frequency.exponentialRampToValueAtTime(2150, now + 0.16);
      bp.frequency.exponentialRampToValueAtTime(520, now + dur);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.001, now);
      env.gain.linearRampToValueAtTime(volume, now + 0.08);
      env.gain.exponentialRampToValueAtTime(0.001, now + dur);

      src.connect(bp).connect(env).connect(ctx.destination);
      src.start(now);
      src.stop(now + dur);
    },

    playClue(kind, btn) {
      if (activeClueStop) {
        const wasSame = btn.classList.contains('is-playing');
        activeClueStop();
        if (wasSame) return;
      }
      const ctx = this.ensureCtx();
      if (!ctx) {
        showToast('Brak obsługi Web Audio');
        return;
      }
      const now = ctx.currentTime;
      const timers = [];
      const liveNodes = [];
      btn.classList.add('is-playing');
      const playGlyph = btn.querySelector('.clue-play');
      if (playGlyph) playGlyph.textContent = '■';

      const stop = () => {
        timers.forEach((t) => clearTimeout(t));
        liveNodes.forEach((n) => { try { n.stop(); } catch {} });
        btn.classList.remove('is-playing');
        if (playGlyph) playGlyph.textContent = '▶';
        if (activeClueStop === stop) activeClueStop = null;
      };
      activeClueStop = stop;

      if (kind === 'knock') {
        // 3 knocks, pause, 2 knocks, pause, 4 knocks — hollow underground steel/wood
        const pattern = [0.1, 0.42, 0.74, 1.48, 1.82, 2.58, 2.88, 3.18, 3.48];
        pattern.forEach((offset) => {
          const t = now + offset;
          const osc = ctx.createOscillator();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(145, t);
          osc.frequency.exponentialRampToValueAtTime(52, t + 0.14);
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.001, t);
          g.gain.linearRampToValueAtTime(0.45, t + 0.01);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
          osc.connect(g).connect(ctx.destination);
          osc.start(t);
          osc.stop(t + 0.24);
          liveNodes.push(osc);
        });
        timers.push(setTimeout(stop, 4100));
      } else if (kind === 'tape41') {
        // Cassette click + lo-fi magnetic hiss + fading melancholic minor chord & bell
        const dur = 6.2;
        const click = ctx.createOscillator();
        click.type = 'square';
        click.frequency.setValueAtTime(920, now);
        click.frequency.exponentialRampToValueAtTime(180, now + 0.03);
        const cg = ctx.createGain();
        cg.gain.setValueAtTime(0.18, now);
        cg.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
        click.connect(cg).connect(ctx.destination);
        click.start(now);
        click.stop(now + 0.045);

        const hiss = ctx.createBufferSource();
        hiss.buffer = this.makeNoiseBuffer(ctx, dur);
        const hp = ctx.createBiquadFilter();
        hp.type = 'bandpass';
        hp.frequency.value = 1850;
        hp.Q.value = 0.7;
        const hg = ctx.createGain();
        hg.gain.setValueAtTime(0.001, now + 0.08);
        hg.gain.linearRampToValueAtTime(0.09, now + 0.4);
        hg.gain.linearRampToValueAtTime(0.001, now + dur);
        hiss.connect(hp).connect(hg).connect(ctx.destination);
        hiss.start(now + 0.08);
        hiss.stop(now + dur);
        liveNodes.push(hiss);

        [220, 261.63, 329.63, 392].forEach((freq, i) => {
          const o = ctx.createOscillator();
          o.type = 'sine';
          o.frequency.value = freq;
          const g = ctx.createGain();
          const st = now + 0.45 + i * 0.6;
          g.gain.setValueAtTime(0.0001, st);
          g.gain.linearRampToValueAtTime(0.045, st + 0.9);
          g.gain.exponentialRampToValueAtTime(0.0001, now + dur - 0.3);
          o.connect(g).connect(ctx.destination);
          o.start(st);
          o.stop(now + dur);
          liveNodes.push(o);
        });
        timers.push(setTimeout(stop, dur * 1000 + 80));
      } else if (kind === 'tapeRoza') {
        // 1948 brass tram bell + soft rail cadence
        const dur = 5.0;
        const hiss = ctx.createBufferSource();
        hiss.buffer = this.makeNoiseBuffer(ctx, dur);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1400;
        const hg = ctx.createGain();
        hg.gain.setValueAtTime(0.06, now);
        hg.gain.linearRampToValueAtTime(0.001, now + dur);
        hiss.connect(bp).connect(hg).connect(ctx.destination);
        hiss.start(now);
        hiss.stop(now + dur);
        liveNodes.push(hiss);

        // Two-tone warm brass tram bell
        [0.35, 0.72, 2.55, 2.92].forEach((off, i) => {
          const t = now + off;
          const base = i % 2 === 0 ? 660 : 523.25;
          [1, 2.02, 3.01].forEach((mult, hi) => {
            const o = ctx.createOscillator();
            o.type = 'sine';
            o.frequency.value = base * mult;
            const g = ctx.createGain();
            g.gain.setValueAtTime(0.001, t);
            g.gain.linearRampToValueAtTime(0.09 / (hi + 1), t + 0.008);
            g.gain.exponentialRampToValueAtTime(0.0001, t + 1.35 / (hi + 1));
            o.connect(g).connect(ctx.destination);
            o.start(t);
            o.stop(t + 1.4);
            liveNodes.push(o);
          });
        });
        timers.push(setTimeout(stop, dur * 1000 + 80));
      }
    },
  };

  /* ================= PIXIJS v8 ATMOSPHERIC MOOD ENGINE ================= */
  let fxParticles = [];
  let fxPixiApp = null;
  let fxPixiGfx = null;

  function applyMoodGlow(moodKey) {
    currentMood = MOODS[moodKey] ? moodKey : 'amber-dust';
    const m = MOODS[currentMood];
    html.style.setProperty('--glow-rgb', m.glow1);
    html.style.setProperty('--glow2-rgb', m.glow2);
    seedParticles(window.innerWidth || 1280, window.innerHeight || 720);
  }

  function seedParticles(w, h) {
    const m = MOODS[currentMood] || MOODS['amber-dust'];
    fxParticles = [];
    for (let i = 0; i < m.count; i++) {
      const col = m.colors[i % m.colors.length];
      if (m.mode === 'rain') {
        fxParticles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: -1.4 - Math.random() * 0.9,
          vy: 7 + Math.random() * 6,
          r: 9 + Math.random() * 14,
          a: 0.08 + Math.random() * 0.16,
          col,
          phase: Math.random() * Math.PI * 2,
        });
      } else if (m.mode === 'mist') {
        fxParticles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: 0.14 + Math.random() * 0.28,
          vy: (Math.random() - 0.5) * 0.12,
          r: 16 + Math.random() * 44,
          a: 0.02 + Math.random() * 0.035,
          col,
          phase: Math.random() * Math.PI * 2,
        });
      } else if (m.mode === 'sparks') {
        fxParticles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.25) * 0.55,
          vy: -0.45 - Math.random() * 0.95,
          r: 1.0 + Math.random() * 2.2,
          a: 0.2 + Math.random() * 0.5,
          col,
          phase: Math.random() * Math.PI * 2,
        });
      } else if (m.mode === 'snow') {
        fxParticles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.45,
          vy: 0.55 + Math.random() * 1.15,
          r: 1.4 + Math.random() * 3.1,
          a: 0.24 + Math.random() * 0.46,
          col,
          phase: Math.random() * Math.PI * 2,
        });
      } else {
        fxParticles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.45) * 0.26,
          vy: -0.18 - Math.random() * 0.34,
          r: 1.1 + Math.random() * 2.6,
          a: 0.14 + Math.random() * 0.38,
          col,
          phase: Math.random() * Math.PI * 2,
        });
      }
    }
  }

  function stepParticles(w, h, t) {
    for (let i = 0; i < fxParticles.length; i++) {
      const p = fxParticles[i];
      p.x += p.vx;
      p.y += p.vy;
      if (MOODS[currentMood]?.mode === 'dust' || MOODS[currentMood]?.mode === 'snow') {
        p.x += Math.sin(t * 0.0012 + p.phase) * (MOODS[currentMood]?.mode === 'snow' ? 0.42 : 0.16);
      }
      if (p.x < -60) p.x = w + 50;
      if (p.x > w + 60) p.x = -50;
      if (p.y < -60) p.y = h + 50;
      if (p.y > h + 60) p.y = -50;
    }
  }

  async function initMoodFX() {
    if (!fxCanvas) return;
    fxCanvas.classList.toggle('is-off', !fxEnabled);
    seedParticles(window.innerWidth || 1280, window.innerHeight || 720);

    // Attempt GPU-accelerated PixiJS v8 WebGL stage first
    if (window.PIXI && typeof window.PIXI.Application === 'function') {
      try {
        const app = new window.PIXI.Application();
        await app.init({
          canvas: fxCanvas,
          resizeTo: window,
          backgroundAlpha: 0,
          antialias: true,
          autoDensity: true,
          resolution: Math.min(window.devicePixelRatio || 1, 2),
        });
        const gfx = new window.PIXI.Graphics();
        app.stage.addChild(gfx);
        fxPixiApp = app;
        fxPixiGfx = gfx;

        app.ticker.add(() => {
          if (!fxEnabled) return;
          const w = app.screen.width;
          const h = app.screen.height;
          const now = performance.now();
          stepParticles(w, h, now);
          gfx.clear();
          const mode = MOODS[currentMood]?.mode || 'dust';
          for (let i = 0; i < fxParticles.length; i++) {
            const p = fxParticles[i];
            const tw = 0.65 + 0.35 * Math.sin(now * 0.002 + p.phase);
            if (mode === 'rain') {
              gfx.moveTo(p.x, p.y).lineTo(p.x + p.vx * 1.9, p.y + p.r).stroke({ width: 1, color: p.col, alpha: p.a });
            } else {
              gfx.circle(p.x, p.y, p.r).fill({ color: p.col, alpha: p.a * tw });
            }
          }
        });
        return;
      } catch {
        // Gracefully fall back to 2D canvas below
      }
    }

    // Fallback 2D canvas loop (handles non-WebGL browsers seamlessly)
    let ctx2d = null;
    try {
      ctx2d = fxCanvas.getContext('2d');
    } catch {
      ctx2d = null;
    }
    if (!ctx2d) return;

    const resize = () => {
      fxCanvas.width = window.innerWidth || 1280;
      fxCanvas.height = window.innerHeight || 720;
    };
    resize();
    window.addEventListener('resize', resize);

    const draw2d = (now) => {
      requestAnimationFrame(draw2d);
      if (!fxEnabled) return;
      const w = fxCanvas.width;
      const h = fxCanvas.height;
      ctx2d.clearRect(0, 0, w, h);
      stepParticles(w, h, now);
      const mode = MOODS[currentMood]?.mode || 'dust';
      for (let i = 0; i < fxParticles.length; i++) {
        const p = fxParticles[i];
        const r = (p.col >> 16) & 255;
        const g = (p.col >> 8) & 255;
        const b = p.col & 255;
        const tw = 0.65 + 0.35 * Math.sin(now * 0.002 + p.phase);
        if (mode === 'rain') {
          ctx2d.strokeStyle = `rgba(${r},${g},${b},${p.a})`;
          ctx2d.lineWidth = 1;
          ctx2d.beginPath();
          ctx2d.moveTo(p.x, p.y);
          ctx2d.lineTo(p.x + p.vx * 1.9, p.y + p.r);
          ctx2d.stroke();
        } else {
          ctx2d.fillStyle = `rgba(${r},${g},${b},${p.a * tw})`;
          ctx2d.beginPath();
          ctx2d.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx2d.fill();
        }
      }
    };
    requestAnimationFrame(draw2d);
  }

  /* ================= SPREAD HTML BUILDER ================= */
  function folioPair(idx) {
    if (idx === 0) return ['', ''];
    const l = String(idx * 2).padStart(2, '0');
    const r = String(idx * 2 + 1).padStart(2, '0');
    return [l, r];
  }

  function renderPlate(plate) {
    if (!plate) return '';
    return `
      <figure class="plate-box" data-zoom="${esc(plate.src)}" data-title="${esc(plate.title)}" data-cap="${esc(plate.cap)}">
        <img src="${esc(plate.src)}" alt="${esc(plate.title)}" loading="lazy" decoding="async" />
        <button class="zoom-badge" type="button" aria-label="Powiększ ilustrację">⤢</button>
        <figcaption><span>${esc(plate.cap)}</span></figcaption>
      </figure>
    `;
  }

  function renderHotspots(list) {
    if (!list || !list.length) return '';
    return list
      .map(
        (h) => `
        <button
          class="hotspot-pin"
          type="button"
          style="left:${h.x}%;top:${h.y}%;"
          data-hs-tag="${esc(h.tag)}"
          data-hs-title="${esc(h.title)}"
          data-hs-body="${esc(h.body)}"
          aria-label="Otwórz notatkę: ${esc(h.title)}"
          title="${esc(h.title)}"
        >${esc(h.label || '✦')}</button>`
      )
      .join('');
  }

  function renderSpreadHTML(s, idx, { staticClone = false } = {}) {
    const [fl, fr] = folioPair(idx);

    if (s.type === 'cover') {
      return `
        <div class="spread spread--single" data-spread-id="${esc(s.id)}">
          <div class="cover-wrap">
            <img class="cover-bg-img" src="${esc(s.bg)}" alt="" decoding="async" />
            <div class="cover-frame" aria-hidden="true"></div>
            <span class="cover-corner cover-corner--tl" aria-hidden="true"></span>
            <span class="cover-corner cover-corner--tr" aria-hidden="true"></span>
            <span class="cover-corner cover-corner--bl" aria-hidden="true"></span>
            <span class="cover-corner cover-corner--br" aria-hidden="true"></span>

            <div class="cover-top">
              <p class="cover-kicker">${esc(s.kicker)}</p>
              <p class="cover-edition">${esc(s.edition)}</p>
            </div>

            <div class="cover-mid">
              <img class="cover-logo" src="${esc(s.logo)}" alt="WARSZAWA MAPA — logo serialu" />
              <div class="cover-plate-window">
                <img src="${esc(s.bg)}" alt="Panorama Warszawy o zmierzchu" />
              </div>
              <h1 class="cover-subtitle">${esc(s.subtitle)}</h1>
              <p class="cover-tagline">${esc(s.tagline)}</p>
            </div>

            <div class="cover-bot">
              <button class="cover-open-btn" type="button" data-action="open-book">
                <span>Otwórz księgę</span>
                <span aria-hidden="true">→</span>
              </button>
              <p class="cover-imprint">${esc(s.imprint)}</p>
            </div>
          </div>
        </div>
      `;
    }

    if (s.type === 'fullbleed') {
      const vigClass =
        s.vignette === 'top'
          ? 'fullbleed-vignette fullbleed-vignette--top'
          : s.vignette === 'split'
            ? 'fullbleed-vignette fullbleed-vignette--split'
            : 'fullbleed-vignette';
      const capClass =
        s.captionPos === 'right'
          ? 'fullbleed-caption fullbleed-caption--right'
          : s.captionPos === 'center'
            ? 'fullbleed-caption fullbleed-caption--center'
            : s.captionPos === 'top'
              ? 'fullbleed-caption fullbleed-caption--top'
              : s.captionPos === 'leftcol'
                ? 'fullbleed-caption fullbleed-caption--leftcol'
                : 'fullbleed-caption';

      return `
        <div class="spread spread--single" data-spread-id="${esc(s.id)}">
          <div class="fullbleed-wrap" data-parallax-box>
            <img class="fullbleed-img" src="${esc(s.img)}" alt="${esc(s.title)}" decoding="async" />
            <div class="${vigClass}"></div>
            <div class="fullbleed-frame" aria-hidden="true"></div>
            <button class="bleed-zoom" type="button" data-zoom="${esc(s.img)}" data-title="${esc(s.title)}" data-cap="${esc(s.quote)}" aria-label="Powiększ pełny obraz">⤢</button>
            <div class="fullbleed-topbar">
              <span>${esc(s.topLeft)}</span>
              <span>${esc(s.topRight)}</span>
            </div>
            ${staticClone ? '' : renderHotspots(s.hotspots)}
            <div class="${capClass}">
              <p class="fullbleed-kicker anim-in">${esc(s.kicker)}</p>
              <h2 class="fullbleed-quote anim-in">${esc(s.quote)}</h2>
              <p class="fullbleed-whisper anim-in">${esc(s.whisper)}</p>
            </div>
            ${
              s.inset
                ? `<div class="fullbleed-inset" data-zoom="${esc(s.inset.src)}" data-title="${esc(s.inset.title)}" data-cap="${esc(s.inset.label)}">
                     <img src="${esc(s.inset.src)}" alt="${esc(s.inset.title)}" loading="lazy" />
                     <span>${esc(s.inset.label)}</span>
                   </div>`
                : ''
            }
            <div class="fullbleed-folios"><span>${fl}</span><span>${fr}</span></div>
          </div>
        </div>
      `;
    }

    if (s.type === 'motion-plate') {
      const mediaHTML = staticClone
        ? `<img class="motion-video" src="${esc(s.poster)}" alt="${esc(s.title)}" />`
        : `<video class="motion-video" src="${esc(s.video)}" poster="${esc(s.poster)}" autoplay loop muted playsinline preload="metadata"></video>`;
      return `
        <div class="spread spread--single" data-spread-id="${esc(s.id)}">
          <div class="motion-wrap">
            ${mediaHTML}
            <div class="fullbleed-vignette"></div>
            <div class="fullbleed-frame" aria-hidden="true"></div>
            <div class="motion-badge"><i></i><span>${esc(s.badge)}</span></div>
            ${
              staticClone
                ? ''
                : `<div class="motion-controls">
                     <button class="motion-btn" type="button" data-video-toggle>❚❚ Pauza</button>
                     <button class="motion-btn" type="button" data-zoom="${esc(s.poster)}" data-title="${esc(s.title)}" data-cap="${esc(s.quote)}">⤢ Kadr</button>
                   </div>`
            }
            <div class="fullbleed-caption fullbleed-caption--center">
              <p class="fullbleed-kicker anim-in">${esc(s.kicker)}</p>
              <h2 class="fullbleed-quote anim-in">${esc(s.quote)}</h2>
              <p class="fullbleed-whisper anim-in">${esc(s.whisper)}</p>
            </div>
            <div class="fullbleed-folios"><span>${fl}</span><span>${fr}</span></div>
          </div>
        </div>
      `;
    }

    if (s.type === 'act-divider') {
      return `
        <div class="spread spread--single" data-spread-id="${esc(s.id)}">
          <div class="act-wrap" data-parallax-box>
            <img class="act-bg" src="${esc(s.bg)}" alt="" decoding="async" />
            <div class="act-scrim"></div>
            <div class="fullbleed-frame" aria-hidden="true"></div>
            <div class="act-content">
              <div class="act-roman anim-in">${esc(s.roman)}</div>
              <p class="act-label anim-in">${esc(s.label)}</p>
              <h2 class="act-title anim-in">${esc(s.heading)}</h2>
              <div class="act-rule anim-rule"></div>
              <p class="act-epigraph anim-in">${esc(s.epigraph)}</p>
              <p class="act-summary anim-in">${esc(s.summary)}</p>
              <div class="act-motifs anim-in">
                ${(s.motifs || []).map((m) => `<span>${esc(m)}</span>`).join('')}
              </div>
            </div>
            <div class="fullbleed-folios"><span>${fl}</span><span>${fr}</span></div>
          </div>
        </div>
      `;
    }

    if (s.type === 'hero-left' || s.type === 'hero-right') {
      const artCol = s.stackImgs
        ? `<div class="page page--bleed">
             <div class="hero-stack">
               ${s.stackImgs.map((p) => renderPlate(p)).join('')}
             </div>
           </div>`
        : `<div class="page page--bleed">
             <div class="hero-art-page" data-zoom="${esc(s.heroImg)}" data-title="${esc(s.title)}" data-cap="${esc(s.heroCaption)}">
               <img class="hero-main-img" src="${esc(s.heroImg)}" alt="${esc(s.title)}" decoding="async" />
               <button class="zoom-badge" type="button" style="opacity:.85" aria-label="Powiększ">⤢</button>
               <div class="hero-art-overlay">
                 <small>${esc(s.heroKicker)}</small>
                 <p>${esc(s.heroCaption)}</p>
               </div>
             </div>
           </div>`;

      const isLeftArt = s.type === 'hero-left';
      const textCol = `
        <article class="page ${isLeftArt ? 'page--right' : 'page--left'}">
          <div class="page-running">
            <span>${esc(isLeftArt ? s.runningRight : s.runningLeft)}</span>
            <span class="run-stamp">${esc(s.act)}</span>
          </div>
          ${s.stamp ? `<div><span class="archival-stamp">${esc(s.stamp)}</span></div>` : ''}
          <p class="ch-kicker anim-in">${esc(s.kicker)}</p>
          <h2 class="ch-title anim-in">${esc(s.heading)}</h2>
          <p class="ch-sub anim-in">${esc(s.sub)}</p>
          <div class="prose anim-in">${s.body}</div>
          ${s.zosiaNote ? `<aside class="zosia-note"><p>${esc(s.zosiaNote)}</p></aside>` : ''}
          ${s.footnote ? `<div class="antek-footnote">${s.footnote}</div>` : ''}
          <div class="page-folio">
            <span>WARSZAWA MAPA · TOM I</span>
            <span class="folio-num">${isLeftArt ? fr : fl}</span>
          </div>
        </article>
      `;
      return `<div class="spread" data-spread-id="${esc(s.id)}">${isLeftArt ? artCol + textCol : textCol + artCol}</div>`;
    }

    if (s.type === 'split-cinema') {
      return `
        <div class="spread" data-spread-id="${esc(s.id)}">
          <article class="page page--left">
            <div class="page-running">
              <span>${esc(s.runningLeft)}</span>
              ${s.stamp ? `<span class="run-stamp">${esc(s.stamp)}</span>` : ''}
            </div>
            <p class="ch-kicker anim-in">${esc(s.kicker)}</p>
            <h2 class="ch-title anim-in">${esc(s.heading)}</h2>
            <p class="ch-sub anim-in">${esc(s.sub)}</p>
            ${renderPlate(s.leftPlate)}
            <div class="prose anim-in">${s.leftBody}</div>
            <div class="page-folio">
              <span class="folio-num">${fl}</span>
              <span>${esc(s.act)}</span>
            </div>
          </article>
          <article class="page page--right">
            <div class="page-running">
              <span>${esc(s.runningRight)}</span>
              <span class="run-stamp">TOM I</span>
            </div>
            ${renderPlate(s.rightPlate)}
            <div class="prose anim-in">${s.rightBody}</div>
            ${s.zosiaNote ? `<aside class="zosia-note"><p>${esc(s.zosiaNote)}</p></aside>` : ''}
            ${s.footnote ? `<div class="antek-footnote">${s.footnote}</div>` : ''}
            <div class="page-folio">
              <span>WARSZAWA MAPA</span>
              <span class="folio-num">${fr}</span>
            </div>
          </article>
        </div>
      `;
    }

    if (s.type === 'sequence') {
      const renderPanel = (p) => `
        <figure class="seq-panel anim-in" data-zoom="${esc(p.img)}" data-title="${esc(p.label)}" data-cap="${esc(p.text)}">
          <span class="seq-num">${esc(p.num)}</span>
          <img src="${esc(p.img)}" alt="${esc(p.label)}" loading="lazy" decoding="async" />
          <figcaption class="seq-cap"><strong>${esc(p.label)}</strong>${esc(p.text)}</figcaption>
        </figure>
      `;
      return `
        <div class="spread" data-spread-id="${esc(s.id)}">
          <section class="page page--left">
            <div class="page-running"><span>${esc(s.runningLeft)}</span><span class="run-stamp">${esc(s.act)}</span></div>
            <h2 class="ch-title" style="font-size:24px;margin-bottom:4px;">${esc(s.title)}</h2>
            <p class="ch-sub" style="margin-bottom:10px;">${esc(s.leftIntro)}</p>
            <div class="seq-grid">${s.leftPanels.map(renderPanel).join('')}</div>
            <div class="page-folio"><span class="folio-num">${fl}</span><span>SEKWENCJA</span></div>
          </section>
          <section class="page page--right">
            <div class="page-running"><span>${esc(s.runningRight)}</span><span class="run-stamp">KLATKI 03–04</span></div>
            <p class="ch-sub" style="margin:0 0 10px;">${esc(s.rightIntro)}</p>
            <div class="seq-grid">${s.rightPanels.map(renderPanel).join('')}</div>
            <div class="page-folio"><span>WARSZAWA MAPA</span><span class="folio-num">${fr}</span></div>
          </section>
        </div>
      `;
    }

    if (s.type === 'cast-main') {
      const card = (c) => `
        <div class="cast-card anim-in">
          <div class="cast-portrait" data-zoom="${esc(c.img)}" data-title="${esc(c.name)}" data-cap="${esc(c.meta + ' — ' + c.desc)}">
            <img src="${esc(c.img)}" alt="${esc(c.name)}" loading="lazy" decoding="async" />
            <span class="cast-tag">${esc(c.tag)}</span>
          </div>
          <div class="cast-body">
            <h4>${esc(c.name)}</h4>
            <div class="cast-meta">${esc(c.meta)}</div>
            <p>${esc(c.desc)}</p>
            <div class="swatches">${c.palette.map((hex) => `<i style="background:${hex}" title="${hex}"></i>`).join('')}</div>
          </div>
        </div>
      `;
      return `
        <div class="spread" data-spread-id="${esc(s.id)}">
          <section class="page page--left">
            <div class="page-running"><span>OBSADA · STYL ZABLOKOWANY</span><span class="run-stamp">TUSZ 3D · 5/5</span></div>
            <p class="ch-kicker">DRAMATIS PERSONAE</p>
            <h2 class="ch-title" style="font-size:26px;">Piątka z Warszawy</h2>
            <p class="ch-sub">${esc(s.introLeft)}</p>
            <div class="cast-grid-main">${s.leftChars.map(card).join('')}</div>
            <div class="page-folio"><span class="folio-num">${fl}</span><span>STYL FINALNY: TUSZ 3D</span></div>
          </section>
          <section class="page page--right">
            <div class="page-running"><span>SKALA WZROSTU &amp; DWOJE POZOSTAŁYCH</span><span class="run-stamp">151–176 CM</span></div>
            <div class="cast-grid-main cast-grid-main--2">${s.rightChars.map(card).join('')}</div>
            <figure class="plate-box" style="margin-top:12px;" data-zoom="${esc(s.boardImg)}" data-title="Plansza Master — Główna Piątka (Tusz 3D)" data-cap="${esc(s.boardCap)}">
              <img src="${esc(s.boardImg)}" alt="Plansza zbiorcza Głównej Piątki Tusz 3D" loading="lazy" />
              <button class="zoom-badge" type="button" aria-label="Powiększ">⤢</button>
              <figcaption><span>${esc(s.boardCap)}</span></figcaption>
            </figure>
            <div class="page-folio"><span>WARSZAWA MAPA</span><span class="folio-num">${fr}</span></div>
          </section>
        </div>
      `;
    }

    if (s.type === 'cast-supporting') {
      const supp = (c) => `
        <div class="supp-card anim-in">
          <img src="${esc(c.img)}" alt="${esc(c.name)}" loading="lazy" data-zoom="${esc(c.img)}" data-title="${esc(c.name)}" data-cap="${esc(c.role + ' — ' + c.desc)}" />
          <div>
            <h4>${esc(c.name)}</h4>
            <small>${esc(c.role)}</small>
            <p>${esc(c.desc)}</p>
          </div>
        </div>
      `;
      return `
        <div class="spread" data-spread-id="${esc(s.id)}">
          <section class="page page--left">
            <div class="page-running"><span>OBSADA II · DOROŚLI</span><span class="run-stamp">08 POSTACI</span></div>
            <p class="ch-kicker">CI, KTÓRZY PAMIĘTAJĄ</p>
            <h2 class="ch-title" style="font-size:25px;">${esc(s.leftTitle)}</h2>
            <p class="ch-sub">${esc(s.leftSub)}</p>
            <div class="cast-grid-supp" style="grid-template-columns:1fr;">${s.leftList.map(supp).join('')}</div>
            <div class="page-folio"><span class="folio-num">${fl}</span><span>STRAŻNICY</span></div>
          </section>
          <section class="page page--right">
            <div class="page-running"><span>ŚWIADKOWIE I SPADKOBIERCA</span><span class="run-stamp">TOM I</span></div>
            <p class="ch-kicker">DRUGI PLAN</p>
            <h2 class="ch-title" style="font-size:25px;">${esc(s.rightTitle)}</h2>
            <p class="ch-sub">${esc(s.rightSub)}</p>
            <div class="cast-grid-supp" style="grid-template-columns:1fr;">${s.rightList.map(supp).join('')}</div>
            <div class="page-folio"><span>WARSZAWA MAPA</span><span class="folio-num">${fr}</span></div>
          </section>
        </div>
      `;
    }

    if (s.type === 'artifacts') {
      const item = (a) => `
        <figure class="artifact-card anim-in" style="margin:0" data-zoom="${esc(a.img)}" data-title="${esc(a.name)}" data-cap="${esc(a.desc)}">
          <img src="${esc(a.img)}" alt="${esc(a.name)}" loading="lazy" decoding="async" />
          <div><strong>${esc(a.name)}</strong><span>${esc(a.desc)}</span></div>
        </figure>
      `;
      return `
        <div class="spread" data-spread-id="${esc(s.id)}">
          <section class="page page--left">
            <div class="page-running"><span>TECZKA DOWODÓW</span><span class="run-stamp">POZ. 01–04</span></div>
            <p class="ch-kicker">ARCHIWUM PRZEDMIOTÓW</p>
            <h2 class="ch-title" style="font-size:25px;">Siedem artefaktów</h2>
            <p class="ch-sub">Rzeczy, które przeżyły wymazywanie.</p>
            <div class="artifact-grid">${s.leftItems.map(item).join('')}</div>
            <div class="page-folio"><span class="folio-num">${fl}</span><span>REKWIZYTY</span></div>
          </section>
          <section class="page page--right">
            <div class="page-running"><span>TECZKA DOWODÓW · CD.</span><span class="run-stamp">POZ. 05–07</span></div>
            <div class="artifact-grid">${s.rightItems.map(item).join('')}</div>
            <aside class="zosia-note" style="margin-top:14px;"><p>${esc(s.rightNote)}</p></aside>
            <div class="page-folio"><span>WARSZAWA MAPA</span><span class="folio-num">${fr}</span></div>
          </section>
        </div>
      `;
    }

    if (s.type === 'sketchpad-back') {
      return `
        <div class="spread" data-spread-id="${esc(s.id)}">
          <section class="page page--left">
            <div class="page-running"><span>INTERAKTYWNA KARTA FINAŁOWA</span><span class="run-stamp">SZKICOWNIK</span></div>
            <p class="ch-kicker">TWOJA KOLEJ</p>
            <h2 class="ch-title" style="font-size:25px;">Czysta strona Zosi</h2>
            <p class="ch-sub">„To narysujmy adres, a nie dziurę.” — Narysuj myszką lub palcem brakującą ulicę nad Wisłą.</p>
            <div class="sketch-box" data-sketch-box>
              <canvas data-sketch-canvas></canvas>
              <div class="sketch-watermark" data-sketch-wm>Przeciągnij tutaj, aby narysować<br/>świecącą ulicę na mapie Warszawy ✎</div>
            </div>
            ${
              staticClone
                ? ''
                : `<div class="sketch-tools">
                     <button class="ink-dot is-active" type="button" data-ink="#e5a340" style="background:#e5a340" title="Bursztynowy tusz mapy"></button>
                     <button class="ink-dot" type="button" data-ink="#efe5cc" style="background:#efe5cc" title="Grafit / kreda"></button>
                     <button class="ink-dot" type="button" data-ink="#4e9d95" style="background:#4e9d95" title="Turkus Wisły"></button>
                     <button class="ink-dot" type="button" data-ink="#d94b50" style="background:#d94b50" title="Czerwony stempel archiwum"></button>
                     <button class="sketch-btn" type="button" data-sketch-undo>Cofnij</button>
                     <button class="sketch-btn" type="button" data-sketch-clear>Wyczyść</button>
                     <button class="sketch-btn" type="button" data-sketch-save>Zapisz PNG</button>
                   </div>`
            }
            <div class="page-folio"><span class="folio-num">${fl}</span><span>KARTKA OTWARTA</span></div>
          </section>
          <section class="page page--right">
            <div class="page-running"><span>KOLOFON &amp; ZAPOWIEDŹ</span><span class="run-stamp">KONIEC TOMU I</span></div>
            <img src="https://adrianmikigo-cloud.github.io/04/assets/studio/thumbs/assets/media/logos/logo-pl-02b-transparent@2x.webp" alt="WARSZAWA MAPA" style="width:200px;margin:4px 0 12px;filter:drop-shadow(0 6px 18px rgba(0,0,0,0.45));" />
            <h2 class="ch-title" style="font-size:27px;">Koniec Tomu Pierwszego</h2>
            <div class="prose">
              <p><em>„Siedemdziesiąt lat tuszu”</em> zamyka pierwszy sezon opowieści o piątce nastolatków i ośmiorgu dorosłych, którzy nie pozwolili Warszawie zapomnieć własnych adresów. Druga mapa jest otwarta — a <strong>Tom II</strong> rozpocznie się dokładnie za ścianą warsztatu dziadka Kuby, za odsuniętym regałem.</p>
              <table class="index-table">
                <tr><td>Rozkładówki / strony</td><td>${SPREADS.length} / ${SPREADS.length * 2}</td></tr>
                <tr><td>Silnik animacji &amp; przewracania 3D</td><td>GSAP 3.15.1</td></tr>
                <tr><td>Cząsteczki i nastrój WebGL</td><td>PixiJS 8.23.0</td></tr>
                <tr><td>Dźwięk kartek i taśmy Niny</td><td>Web Audio API (proceduralny)</td></tr>
                <tr><td>Styl finalny postaci</td><td>Tusz 3D (Ink-3D / 2.5D)</td></tr>
                <tr><td>Rok wydania online</td><td>2026 · Adrian Miki Studio</td></tr>
              </table>
            </div>
            <div class="colophon-links">
              <button type="button" data-action="go-cover">↺ Wróć na okładkę</button>
              <a href="../index.html">Portfolio projektu</a>
              <a href="../catalog.html?source=characters&deck=characters">Katalog &amp; Tusz 3D →</a>
            </div>
            <aside class="zosia-note"><p>Dziękuję, że przeczytałeś do końca. Jeśli kiedyś zobaczysz o 01:00 w nocy tramwaj z cyfrą 4 i bez kasowników — sprawdź, czy masz przy sobie ołówek. — Zosia</p></aside>
            <div class="page-folio"><span>WARSZAWA MAPA · SEZON 01</span><span class="folio-num">${fr}</span></div>
          </section>
        </div>
      `;
    }

    return '';
  }

  /* ================= INTERACTIVE SKETCHPAD ================= */
  function drawMapWatermark(ctx, w, h) {
    ctx.save();
    // Delicate river curve (Wisła)
    ctx.strokeStyle = 'rgba(78, 157, 149, 0.24)';
    ctx.lineWidth = Math.max(14, w * 0.045);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(w * 0.56, -10);
    ctx.bezierCurveTo(w * 0.44, h * 0.34, w * 0.66, h * 0.65, w * 0.52, h + 10);
    ctx.stroke();

    // Subtle river bank hairline
    ctx.strokeStyle = 'rgba(78, 157, 149, 0.42)';
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.moveTo(w * 0.56, -10);
    ctx.bezierCurveTo(w * 0.44, h * 0.34, w * 0.66, h * 0.65, w * 0.52, h + 10);
    ctx.stroke();
    ctx.setLineDash([]);

    // Faint compass rose bottom-right
    const cx = w - 42;
    const cy = h - 42;
    ctx.strokeStyle = 'rgba(229, 163, 64, 0.36)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, 18, 0, Math.PI * 2);
    ctx.moveTo(cx, cy - 24); ctx.lineTo(cx, cy + 24);
    ctx.moveTo(cx - 24, cy); ctx.lineTo(cx + 24, cy);
    ctx.stroke();
    ctx.fillStyle = 'rgba(229, 163, 64, 0.65)';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('N', cx, cy - 27);
    ctx.fillStyle = 'rgba(155, 224, 217, 0.45)';
    ctx.fillText('WISŁA', w * 0.54, h * 0.16);
    ctx.restore();
  }

  function initSketchpad(root) {
    const box = root.querySelector('[data-sketch-box]');
    const canvas = root.querySelector('[data-sketch-canvas]');
    if (!box || !canvas) return;
    let ctx = null;
    try { ctx = canvas.getContext('2d'); } catch { return; }
    if (!ctx) return;

    const wm = box.querySelector('[data-sketch-wm]');
    let color = '#e5a340';
    let drawing = false;
    let activeStroke = null;

    const redraw = () => {
      const rect = box.getBoundingClientRect();
      const w = Math.max(260, Math.floor(rect.width));
      const h = Math.max(240, Math.floor(rect.height));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      ctx.clearRect(0, 0, w, h);
      drawMapWatermark(ctx, w, h);
      for (const st of savedStrokes) {
        if (!st.pts.length) continue;
        ctx.save();
        ctx.strokeStyle = st.color;
        ctx.lineWidth = 2.8;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.shadowColor = st.color;
        ctx.shadowBlur = st.color === '#e5a340' ? 12 : 6;
        ctx.beginPath();
        ctx.moveTo(st.pts[0][0] * w, st.pts[0][1] * h);
        for (let i = 1; i < st.pts.length; i++) {
          ctx.lineTo(st.pts[i][0] * w, st.pts[i][1] * h);
        }
        ctx.stroke();
        ctx.restore();
      }
      if (wm) wm.classList.toggle('is-gone', savedStrokes.length > 0);
    };

    requestAnimationFrame(redraw);

    const pos = (ev) => {
      const rect = canvas.getBoundingClientRect();
      return [
        Math.max(0, Math.min(1, (ev.clientX - rect.left) / (rect.width || 1))),
        Math.max(0, Math.min(1, (ev.clientY - rect.top) / (rect.height || 1))),
      ];
    };

    canvas.addEventListener('pointerdown', (ev) => {
      ev.stopPropagation();
      drawing = true;
      activeStroke = { color, pts: [pos(ev)] };
      savedStrokes.push(activeStroke);
      if (canvas.setPointerCapture) try { canvas.setPointerCapture(ev.pointerId); } catch {}
      redraw();
    });
    canvas.addEventListener('pointermove', (ev) => {
      if (!drawing || !activeStroke) return;
      ev.stopPropagation();
      activeStroke.pts.push(pos(ev));
      redraw();
    });
    const endDraw = () => { drawing = false; activeStroke = null; };
    canvas.addEventListener('pointerup', endDraw);
    canvas.addEventListener('pointercancel', endDraw);

    root.querySelectorAll('[data-ink]').forEach((dot) => {
      dot.addEventListener('click', () => {
        color = dot.getAttribute('data-ink') || '#e5a340';
        root.querySelectorAll('[data-ink]').forEach((d) => d.classList.toggle('is-active', d === dot));
      });
    });

    root.querySelector('[data-sketch-undo]')?.addEventListener('click', () => {
      savedStrokes.pop();
      redraw();
    });
    root.querySelector('[data-sketch-clear]')?.addEventListener('click', () => {
      savedStrokes = [];
      redraw();
    });
    root.querySelector('[data-sketch-save]')?.addEventListener('click', () => {
      const out = document.createElement('canvas');
      out.width = canvas.width;
      out.height = canvas.height;
      const octx = out.getContext('2d');
      octx.fillStyle = '#0d141b';
      octx.fillRect(0, 0, out.width, out.height);
      octx.drawImage(canvas, 0, 0);
      const a = document.createElement('a');
      a.download = 'warszawa-mapa-czysta-strona-zosi.png';
      a.href = out.toDataURL('image/png');
      a.click();
      showToast('Zapisano Twoją ulicę jako PNG');
    });
  }

  /* ================= BIND SPREAD INTERACTIONS ================= */
  function animateEntrance(container) {
    if (!hasGSAP || prefersReduced) return;
    const els = container.querySelectorAll('.anim-in');
    if (els.length) {
      window.gsap.fromTo(
        els,
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.48, stagger: 0.045, ease: 'power2.out', clearProps: 'transform,opacity' }
      );
    }
    const rule = container.querySelector('.anim-rule');
    if (rule) {
      window.gsap.fromTo(rule, { scaleX: 0 }, { scaleX: 1, duration: 0.7, ease: 'power3.out' });
    }
  }

  function bindSpread(container) {
    // Cover CTA & back-to-cover button
    container.querySelectorAll('[data-action="open-book"]').forEach((b) =>
      b.addEventListener('click', () => goTo(1, { animate: true, dir: 'next' }))
    );
    container.querySelectorAll('[data-action="go-cover"]').forEach((b) =>
      b.addEventListener('click', () => goTo(0, { animate: true, dir: 'prev' }))
    );

    // Zoom lightbox triggers
    container.querySelectorAll('[data-zoom]').forEach((el) => {
      el.addEventListener('click', (ev) => {
        if (ev.target.closest('.hotspot-pin') || ev.target.closest('[data-video-toggle]')) return;
        ev.stopPropagation();
        openLightbox(
          el.getAttribute('data-zoom'),
          el.getAttribute('data-title') || '',
          el.getAttribute('data-cap') || ''
        );
      });
    });

    // Interactive hotspot pins
    container.querySelectorAll('.hotspot-pin').forEach((pin) => {
      pin.addEventListener('click', (ev) => {
        ev.stopPropagation();
        openNotePopover(pin);
      });
    });

    // Interactive audio clues
    container.querySelectorAll('[data-clue]').forEach((btn) => {
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        SoundFX.playClue(btn.getAttribute('data-clue'), btn);
      });
    });

    // Motion plate video play/pause
    container.querySelectorAll('[data-video-toggle]').forEach((btn) => {
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const vid = container.querySelector('video.motion-video');
        if (!vid) return;
        if (vid.paused) {
          vid.play().catch(() => {});
          btn.textContent = '❚❚ Pauza';
        } else {
          vid.pause();
          btn.textContent = '▶ Odtwórz';
        }
      });
    });

    // Subtle mouse parallax on full-bleed plates
    if (hasGSAP && !prefersReduced) {
      container.querySelectorAll('[data-parallax-box]').forEach((box) => {
        const img = box.querySelector('.fullbleed-img, .act-bg');
        if (!img) return;
        box.addEventListener('mousemove', (ev) => {
          const r = box.getBoundingClientRect();
          const dx = ((ev.clientX - r.left) / (r.width || 1) - 0.5) * -18;
          const dy = ((ev.clientY - r.top) / (r.height || 1) - 0.5) * -12;
          window.gsap.to(img, { x: dx, y: dy, duration: 1.0, ease: 'power2.out', overwrite: 'auto' });
        });
        box.addEventListener('mouseleave', () => {
          window.gsap.to(img, { x: 0, y: 0, duration: 1.2, ease: 'power2.out', overwrite: 'auto' });
        });
      });
    }

    // Zosia's interactive blank sketchbook
    initSketchpad(container);
  }

  /* ================= PRELOAD NEIGHBORS ================= */
  const preloaded = new Set();
  function preloadSpread(idx) {
    const s = SPREADS[idx];
    if (!s) return;
    const urls = [s.img, s.bg, s.heroImg, s.poster, s.leftPlate?.src, s.rightPlate?.src, s.boardImg].filter(Boolean);
    urls.forEach((u) => {
      if (preloaded.has(u)) return;
      preloaded.add(u);
      const im = new Image();
      im.src = u;
    });
  }

  /* ================= NAVIGATION & 3D GSAP PAGE-FLIP ================= */
  function syncChrome(idx) {
    const s = SPREADS[idx];
    if (!s) return;
    topChapterLabel.textContent = s.short;
    topActPill.textContent = s.act;
    topCounter.textContent = `${s.pages === 'Okładka' ? 'Okładka' : 'str. ' + s.pages} · ${idx + 1} / ${SPREADS.length}`;
    dockPages.textContent = s.pages === 'Okładka' ? 'Okładka' : `str. ${s.pages}`;
    spreadRange.value = String(idx);
    const pct = (idx / Math.max(1, SPREADS.length - 1)) * 100;
    progressFill.style.width = `${pct.toFixed(1)}%`;

    btnPrev.disabled = idx === 0;
    btnNext.disabled = idx === SPREADS.length - 1;
    btnPrevSm.disabled = idx === 0;
    btnNextSm.disabled = idx === SPREADS.length - 1;
    curlPrev.disabled = idx === 0;
    curlNext.disabled = idx === SPREADS.length - 1;

    tocList.querySelectorAll('.toc-item').forEach((el) => {
      el.classList.toggle('is-active', Number(el.dataset.idx) === idx);
    });
    thumbStrip.querySelectorAll('.thumb-card').forEach((el) => {
      const act = Number(el.dataset.idx) === idx;
      el.classList.toggle('is-active', act);
      if (act && !thumbStrip.hidden && el.scrollIntoView) {
        try { el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); } catch {}
      }
    });

    applyMoodGlow(s.mood);

    try {
      localStorage.setItem(STORAGE_KEY_IDX, String(idx));
    } catch {}
    if (window.history && window.history.replaceState) {
      const targetHash = idx === 0 ? '' : `#s=${idx}`;
      if (window.location.hash !== targetHash) {
        window.history.replaceState(null, '', targetHash || window.location.pathname + window.location.search);
      }
    }
  }

  function finishMount(idx) {
    const s = SPREADS[idx];
    currentIdx = idx;
    bookShell.classList.toggle('is-cover', s.type === 'cover');
    spreadCurrent.innerHTML = renderSpreadHTML(s, idx);
    bindSpread(spreadCurrent);
    animateEntrance(spreadCurrent);
    syncChrome(idx);
    preloadSpread(idx + 1);
    preloadSpread(idx - 1);
  }

  function goTo(rawIdx, { animate = true, dir = null } = {}) {
    const idx = Math.max(0, Math.min(SPREADS.length - 1, rawIdx));
    closeNotePopover();

    // If currently in scroll mode, jump straight to that spread card
    const mode = html.getAttribute('data-mode');
    if (mode === 'scroll' || mode === 'slider') {
      const previousIdx = currentIdx;
      currentIdx = idx;
      syncChrome(idx);
      const card = scrollBook.querySelector(`[data-scroll-idx="${idx}"]`);
      if (mode === 'scroll') {
        card?.scrollIntoView({ behavior: animate && !prefersReduced ? 'smooth' : 'auto', block: 'start' });
      } else if (card) {
        const direction = idx >= previousIdx ? 'next' : 'prev';
        scrollBook.querySelectorAll('.scroll-spread-card').forEach((el) => {
          const active = el === card;
          el.classList.remove('enter-next', 'enter-prev');
          el.classList.toggle('is-active', active);
          el.setAttribute('aria-hidden', String(!active));
        });
        if (animate && !prefersReduced) {
          card.classList.add(direction === 'next' ? 'enter-next' : 'enter-prev');
          window.setTimeout(() => card.classList.remove('enter-next', 'enter-prev'), 650);
        }
      }
      return;
    }

    if (idx === currentIdx && spreadCurrent.children.length > 0) return;
    if (isFlipping) return;

    if (!hasTurnedOnce && idx !== 0) {
      hasTurnedOnce = true;
      stageHint?.classList.add('is-hidden');
    }

    if (activeClueStop) activeClueStop();

    const prevIdx = currentIdx;
    const prevS = SPREADS[prevIdx];
    const nextS = SPREADS[idx];
    const direction = dir || (idx > prevIdx ? 'next' : 'prev');

    const isMobileNarrow = window.innerWidth <= 780;
    const doAnimate = animate && hasGSAP && !prefersReduced && !isMobileNarrow && spreadCurrent.children.length > 0;

    if (!doAnimate) {
      finishMount(idx);
      return;
    }

    SoundFX.playFlip();

    // Hardcover open / close transition (cover <-> spread)
    if (prevS.type === 'cover' || nextS.type === 'cover') {
      isFlipping = true;
      const opening = prevS.type === 'cover';
      window.gsap.to(bookShell, {
        duration: 0.28,
        scale: opening ? 0.96 : 0.94,
        opacity: 0.72,
        ease: 'power2.in',
        onComplete: () => {
          finishMount(idx);
          window.gsap.fromTo(
            bookShell,
            { scale: 0.96, opacity: 0.78 },
            {
              duration: 0.45,
              scale: 1,
              opacity: 1,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
              onComplete: () => { isFlipping = false; },
            }
          );
        },
      });
      return;
    }

    // Authentic GSAP 3D double-page leaf flip!
    isFlipping = true;
    const isNext = direction === 'next';

    const outHTML = renderSpreadHTML(prevS, prevIdx, { staticClone: true });
    const inHTML = renderSpreadHTML(nextS, idx, { staticClone: true });

    flipUnderlay.className = `flip-underlay ${isNext ? 'is-right' : 'is-left'}`;
    flipUnderlay.innerHTML = `<div class="flip-face-inner">${inHTML}</div>`;

    flipShadowCast.className = `flip-shadow-cast ${isNext ? 'is-left' : 'is-right'}`;
    flipLeaf.className = `flip-leaf ${isNext ? 'is-next' : 'is-prev'}`;
    flipFrontInner.innerHTML = outHTML;
    flipBackInner.innerHTML = inHTML;

    flipStage.classList.add('is-active');

    const targetAngle = isNext ? -180 : 180;
    const tl = window.gsap.timeline({
      onComplete: () => {
        finishMount(idx);
        flipStage.classList.remove('is-active');
        flipUnderlay.innerHTML = '';
        flipFrontInner.innerHTML = '';
        flipBackInner.innerHTML = '';
        window.gsap.set(flipLeaf, { clearProps: 'transform' });
        window.gsap.set([flipShadowCast, flipSheenFront, flipSheenBack], { opacity: 0 });
        isFlipping = false;
      },
    });

    tl.set(flipLeaf, { rotationY: 0, z: 2 })
      .to(
        flipLeaf,
        {
          rotationY: targetAngle,
          duration: 0.72,
          ease: 'power2.inOut',
        },
        0
      )
      .fromTo(
        flipSheenFront,
        { opacity: 0 },
        { opacity: 0.9, duration: 0.35, ease: 'sine.in' },
        0
      )
      .to(flipSheenFront, { opacity: 0, duration: 0.02 }, 0.36)
      .fromTo(
        flipSheenBack,
        { opacity: 0.85 },
        { opacity: 0, duration: 0.36, ease: 'sine.out' },
        0.36
      )
      .fromTo(
        flipShadowCast,
        { opacity: 0 },
        { opacity: 0.72, duration: 0.36, ease: 'sine.in' },
        0
      )
      .to(
        flipShadowCast,
        { opacity: 0, duration: 0.36, ease: 'sine.out' },
        0.36
      );
  }

  /* ================= CINEMATIC SLIDER MODE ================= */
  function buildScrollBook() {
    if (isScrollBuilt) return;
    isScrollBuilt = true;
    const frag = document.createDocumentFragment();
    SPREADS.forEach((s, idx) => {
      const wrap = document.createElement('section');
      const isBleed = s.type === 'fullbleed' || s.type === 'act-divider' || s.type === 'motion-plate';
      wrap.className = `scroll-spread-card${isBleed ? ' is-bleed-card' : ''}${s.type === 'cover' ? ' is-cover-card' : ''}`;
      wrap.dataset.scrollIdx = String(idx);
      wrap.setAttribute('aria-hidden', String(idx !== currentIdx));
      if (idx === currentIdx) wrap.classList.add('is-active');
      wrap.innerHTML = renderSpreadHTML(s, idx) + (s.type !== 'cover' && !isBleed ? '<div class="spine-mini" aria-hidden="true"></div>' : '');
      bindSpread(wrap);
      frag.appendChild(wrap);
    });
    scrollBook.appendChild(frag);

  }

  function toggleMode() {
    const modes = ['book', 'scroll', 'slider'];
    const currentMode = html.getAttribute('data-mode') || 'book';
    const nextMode = modes[(modes.indexOf(currentMode) + 1) % modes.length];
    html.setAttribute('data-mode', nextMode);
    scrollBook.hidden = nextMode === 'book';
    lblMode.textContent = nextMode === 'book' ? 'Księga 3D' : nextMode === 'scroll' ? 'Przewijanie' : 'Slider';

    if (nextMode === 'scroll' || nextMode === 'slider') {
      buildScrollBook();
      requestAnimationFrame(() => {
        scrollBook.querySelectorAll('.scroll-spread-card').forEach((card) => {
          const active = Number(card.dataset.scrollIdx) === currentIdx;
          card.classList.toggle('is-active', active);
          card.setAttribute('aria-hidden', nextMode === 'slider' ? String(!active) : 'false');
        });
        if (nextMode === 'scroll') {
          scrollBook.querySelector(`[data-scroll-idx="${currentIdx}"]`)?.scrollIntoView({ behavior: 'auto', block: 'start' });
        }
      });
      showToast(nextMode === 'scroll' ? 'Tryb przewijania · cała księga pionowo' : 'Tryb kinowego slidera · strzałki lub gest przesunięcia');
    } else {
      window.scrollTo(0, 0);
      finishMount(currentIdx);
      showToast('Tryb interaktywnej księgi 3D');
    }
  }

  /* ================= TOC & THUMBNAIL STRIP ================= */
  function buildTocAndStrip() {
    spreadRange.max = String(SPREADS.length - 1);

    // Act divider markers on scrubber bar
    const tickHTML = SPREADS.map((s, i) =>
      s.type === 'act-divider'
        ? `<span class="dock-tick" style="left:${((i / (SPREADS.length - 1)) * 100).toFixed(2)}%" title="${esc(s.title)}"></span>`
        : ''
    ).join('');
    dockTicks.innerHTML = tickHTML;

    // Table of contents drawer
    let lastGroup = '';
    const tocFrag = document.createDocumentFragment();
    SPREADS.forEach((s, i) => {
      if (s.group !== lastGroup) {
        lastGroup = s.group;
        const g = document.createElement('div');
        g.className = 'toc-group';
        g.textContent = s.group;
        tocFrag.appendChild(g);
      }
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'toc-item';
      btn.dataset.idx = String(i);
      const badge =
        s.type === 'fullbleed'
          ? 'CAŁA STRONA · OBRAZ'
          : s.type === 'motion-plate'
            ? 'ŻYWA KARTA · WIDEO'
            : s.type === 'sequence'
              ? 'SEKWENCJA 4 KADRÓW'
              : s.type === 'sketchpad-back'
                ? 'INTERAKTYWNY SZKICOWNIK'
                : s.act;
      btn.innerHTML = `
        <span class="toc-idx">${String(i + 1).padStart(2, '0')}</span>
        <span class="toc-name">${esc(s.title)}<small>${esc(badge)}</small></span>
        <span class="toc-pg">${esc(s.pages)}</span>
      `;
      btn.addEventListener('click', () => {
        closeToc();
        goTo(i, { animate: true });
      });
      tocFrag.appendChild(btn);
    });
    tocList.appendChild(tocFrag);

    // Thumbnail scrubber strip
    const stFrag = document.createDocumentFragment();
    SPREADS.forEach((s, i) => {
      const c = document.createElement('button');
      c.type = 'button';
      c.className = 'thumb-card';
      c.dataset.idx = String(i);
      c.setAttribute('role', 'listitem');
      c.innerHTML = `<img src="${esc(s.thumb)}" alt="" loading="lazy" decoding="async" /><span>${String(i + 1).padStart(2, '0')} · ${esc(s.short)}</span>`;
      c.addEventListener('click', () => goTo(i, { animate: true }));
      stFrag.appendChild(c);
    });
    thumbStrip.appendChild(stFrag);
  }

  function openToc() {
    tocDrawer.hidden = false;
    tocBackdrop.hidden = false;
    btnToc.setAttribute('aria-expanded', 'true');
    if (hasGSAP && !prefersReduced) {
      window.gsap.fromTo(tocDrawer, { x: 40, opacity: 0 }, { x: 0, opacity: 1, duration: 0.28, ease: 'power3.out' });
    }
  }
  function closeToc() {
    tocDrawer.hidden = true;
    tocBackdrop.hidden = true;
    btnToc.setAttribute('aria-expanded', 'false');
  }

  /* ================= HOTSPOT NOTE POPOVER ================= */
  function openNotePopover(pin) {
    noteTag.textContent = pin.getAttribute('data-hs-tag') || '';
    noteTitle.textContent = pin.getAttribute('data-hs-title') || '';
    noteBody.textContent = pin.getAttribute('data-hs-body') || '';
    notePopover.hidden = false;

    const r = pin.getBoundingClientRect();
    const pw = Math.min(window.innerWidth * 0.88, 310);
    const left = Math.max(12, Math.min(window.innerWidth - pw - 12, r.left - pw / 2 + r.width / 2));
    const top = r.top > 200 ? Math.max(66, r.top - notePopover.offsetHeight - 12) : Math.min(window.innerHeight - 190, r.bottom + 12);
    notePopover.style.left = `${left}px`;
    notePopover.style.top = `${top}px`;

    if (hasGSAP && !prefersReduced) {
      window.gsap.fromTo(notePopover, { opacity: 0, scale: 0.93 }, { opacity: 1, scale: 1, duration: 0.22, ease: 'power2.out' });
    }
  }
  function closeNotePopover() {
    if (!notePopover.hidden) notePopover.hidden = true;
  }

  /* ================= FULL-RES LIGHTBOX ================= */
  function openLightbox(src, title, caption) {
    if (!src) return;
    lbImg.src = src;
    lbImg.alt = title || 'Ilustracja z księgi WARSZAWA MAPA';
    lbTitle.textContent = title || 'Ilustracja';
    lbCaption.textContent = caption || '';
    lbDownload.href = src;
    lightbox.hidden = false;
    if (hasGSAP && !prefersReduced) {
      window.gsap.fromTo(lbImg, { opacity: 0, scale: 0.96 }, { opacity: 1, scale: 1, duration: 0.26, ease: 'power2.out' });
    }
  }
  function closeLightbox() {
    lightbox.hidden = true;
  }

  /* ================= THEME & FONT PERSISTENCE ================= */
  const FONTS = ['sm', 'md', 'lg'];
  const FONT_LABELS = { sm: 'Małe pismo (S)', md: 'Średnie pismo (M)', lg: 'Duże pismo (L)' };

  function applyTheme(t, announce = false) {
    const next = t === 'paper' ? 'paper' : 'night';
    html.setAttribute('data-theme', next);
    lblTheme.textContent = next === 'night' ? 'Tusz' : 'Pergamin';
    try { localStorage.setItem(STORAGE_KEY_THEME, next); } catch {}
    if (announce) showToast(next === 'night' ? 'Edycja: Nocny Tusz' : 'Edycja: Ciepły Pergamin');
  }

  function applyFont(f, announce = false) {
    const next = FONTS.includes(f) ? f : 'md';
    html.setAttribute('data-font', next);
    try { localStorage.setItem(STORAGE_KEY_FONT, next); } catch {}
    if (announce) showToast(FONT_LABELS[next]);
  }

  /* ================= DRAG / TOUCH SWIPE PAGE TURN ================= */
  let dragStartX = null;
  let dragStartY = null;

  bookShell.addEventListener('pointerdown', (ev) => {
    if (ev.target.closest('button, a, input, canvas, .hotspot-pin, [data-clue]')) return;
    dragStartX = ev.clientX;
    dragStartY = ev.clientY;
  });
  bookShell.addEventListener('pointerup', (ev) => {
    if (dragStartX === null) return;
    const dx = ev.clientX - dragStartX;
    const dy = ev.clientY - dragStartY;
    dragStartX = null;
    dragStartY = null;
    if (Math.abs(dx) > 58 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0 && currentIdx < SPREADS.length - 1) goTo(currentIdx + 1, { animate: true, dir: 'next' });
      if (dx > 0 && currentIdx > 0) goTo(currentIdx - 1, { animate: true, dir: 'prev' });
    }
  });

  /* ================= INTERACTIVE STORY GAME ================= */
  const GAME_SAVE_KEY = 'wf-book02-story-game-v1';
  const GAME_SCENES = {
    intro: {
      title: 'Ulica, której nie ma', scene: 'ROZDZIAŁ 1 · 01:17 · ŚRÓDMIEŚCIE', audio: 'https://adrianmikigo-cloud.github.io/05/book02/audio/game-intro.mp3', art: 'https://adrianmikigo-cloud.github.io/04/assets/img-webp/keyframes/keyframe-14-the-ghost-stop.webp', spread: 'prolog-bleed', progress: 12,
      shots: [
        { src: 'https://adrianmikigo-cloud.github.io/04/assets/img-webp/keyframes/keyframe-14-the-ghost-stop.webp', title: 'Przystanek widmo', caption: 'Szeroki plan: przystanek pojawia się dopiero w mgle.', clueId: 'intro-stop', clue: 'Na słupku został bilet z numerem nieistniejącej linii.', item: 'Skasowany bilet' },
        { src: 'https://adrianmikigo-cloud.github.io/04/assets/img-webp/keyframes/keyframe-02-the-erased-street.webp', title: 'Ulica wymazana z mapy', caption: 'Najazd na linię, której nie ma w miejskim atlasie.', clueId: 'intro-line', clue: 'Pod warstwą tuszu widać starą nazwę: Ślepa 4.', item: 'Nazwa ulicy' },
        { src: 'https://adrianmikigo-cloud.github.io/04/assets/img-webp/keyframes/keyframe-11-the-fog-on-the-vistula.webp', title: 'Mgła nad Wisłą', caption: 'Punkt widzenia z mostu; światła układają się w strzałkę.', clueId: 'intro-river', clue: 'Odbicie świateł wskazuje na zachód, ku dawnej zajezdni.' },
      ],
      paragraphs: ['01:17. Na szkicowniku Zosi sama pojawia się nowa ulica. Mosiężny żeton wskazuje dwie drogi: archiwum albo starą zajezdnię.'],
      choices: [{ label: 'Iść do archiwum i sprawdzić żeton', next: 'archive', effects: { time: -1, clues: 1 } }, { label: 'Wejść do starej zajezdni', next: 'depot', effects: { time: -1, clues: 1 } }],
    },
    archive: {
      title: 'Archiwum, które nie śpi', scene: 'ROZDZIAŁ 2A · CZYTELNIA NA Miodowej'.toLocaleUpperCase('pl'), audio: 'https://adrianmikigo-cloud.github.io/05/book02/audio/game-archive.mp3', art: 'https://adrianmikigo-cloud.github.io/04/assets/img-webp/keyframes/keyframe-16-the-archive-ladders.webp', spread: 'ch04-archive', progress: 48,
      shots: [
        { src: 'https://adrianmikigo-cloud.github.io/04/assets/img-webp/keyframes/keyframe-16-the-archive-ladders.webp', title: 'Drabiny archiwum', caption: 'Plan ogólny: jedną z szuflad wysunięto przed chwilą.', clueId: 'archive-drawer', clue: 'Na uchwycie zostało świeże włókno czerwonej wełny.' },
        { src: 'https://adrianmikigo-cloud.github.io/04/assets/img-webp/scenes/scene-08-the-archive.webp', title: 'Czytelnia po godzinach', caption: 'Półzbliżenie Haliny przy zielonej lampie.', clueId: 'archive-lamp', clue: 'Światło lampy odbija się w szybie ukrytej gabloty.', item: 'Odbity znak' },
        { src: 'https://adrianmikigo-cloud.github.io/04/assets/img-webp/scenes/scene-14-the-old-photograph.webp', title: 'Fotografia sprzed 70 lat', caption: 'Zbliżenie na piąte dziecko na zdjęciu.', clueId: 'archive-photo', clue: 'Na rewersie ktoś dopisał datę jutrzejszego dnia.', item: 'Data z fotografii' },
      ],
      paragraphs: ['Archiwista otwiera zamkniętą szufladę. W środku: plan zaginionej ulicy i fotografia pięciorga dzieci. Na odwrocie widnieje jutrzejsza data.'],
      choices: [{ label: 'Zabrać fotografię — może ostrzega przed jutrem', next: 'puzzle', result: 'photo', effects: { item: 'Stara fotografia', clues: 2, time: -1 } }, { label: 'Przepisać plan i zostawić zdjęcie', next: 'puzzle', result: 'map', effects: { item: 'Kopia planu', clues: 1, trust: 1 } }],
    },
    depot: {
      title: 'Zajezdnia pod mgłą', scene: 'ROZDZIAŁ 2B · ZA BRAMĄ STAREJ ZAJEZDNI', audio: 'https://adrianmikigo-cloud.github.io/05/book02/audio/game-depot.mp3', art: 'https://adrianmikigo-cloud.github.io/04/assets/img-webp/keyframes/keyframe-01-the-depot-at-dawn.webp', spread: 'ch13-depot', progress: 48,
      shots: [
        { src: 'https://adrianmikigo-cloud.github.io/04/assets/img-webp/keyframes/keyframe-01-the-depot-at-dawn.webp', title: 'Brama zajezdni', caption: 'Szeroki plan: świt jeszcze nie dotarł do wnętrza hali.', clueId: 'depot-gate', clue: 'Zamek jest otwarty od środka.', item: 'Odprysk mosiądzu' },
        { src: 'https://adrianmikigo-cloud.github.io/04/assets/img-webp/scenes/scene-27-the-last-tram.webp', title: 'Ostatni tramwaj', caption: 'Niski kąt kamery prowadzi wzrok ku dzwonkowi.', clueId: 'depot-bell', clue: 'Na dzwonku wyryto rytm: trzy, pauza, dwa, pauza, cztery.' },
        { src: 'https://adrianmikigo-cloud.github.io/04/assets/img-webp/keyframes/keyframe-13-the-underpass-echo.webp', title: 'Echo w tunelu', caption: 'Perspektywa torów znika w ciemności.', clueId: 'depot-tunnel', clue: 'Trzy uderzenia wracają z tunelu jako dwa — ktoś odpowiada.' },
      ],
      paragraphs: ['W pustej hali czeka tramwaj. Dzwonek odpowiada echem z tunelu, a tory na szkicowniku rozchodzą się w pięć stron — po jednej dla każdego z was.'],
      choices: [{ label: 'Odpowiedzieć dzwonkiem: trzy krótkie sygnały', next: 'puzzle', result: 'bell', effects: { item: 'Rytm tramwaju', clues: 2, trust: 1 } }, { label: 'Położyć żeton na torach i zaczekać', next: 'puzzle', result: 'token', effects: { item: 'Ślad pod torami', clues: 1, time: 1 } }],
    },
    puzzle: {
      title: 'Szyfr pod brukiem', scene: 'ZAGADKA · RYTM STAREJ CZWÓRKI', audio: 'https://adrianmikigo-cloud.github.io/05/book02/audio/game-puzzle.mp3', art: 'https://adrianmikigo-cloud.github.io/04/assets/img-webp/keyframes/keyframe-13-the-underpass-echo.webp', spread: 'ch01-tram', progress: 76,
      shots: [
        { src: 'https://adrianmikigo-cloud.github.io/04/assets/img-webp/keyframes/keyframe-13-the-underpass-echo.webp', title: 'Tunel, który słucha', caption: 'Punkt zbiegu torów prowadzi do zamkniętych drzwi.', clueId: 'puzzle-echo', clue: 'Echo ma trzy dźwięki, dwie pauzy i cztery odbicia.' },
        { src: 'https://adrianmikigo-cloud.github.io/04/assets/img-webp/keyframes/keyframe-04-the-clock-face.webp', title: 'Zegar na ścianie', caption: 'Zbliżenie: wskazówki zatrzymały się na 3:24.', clueId: 'puzzle-clock', clue: 'Zegar podpowiada kolejność cyfr: 3 — 2 — 4.', item: 'Kod z zegara' },
        { src: 'https://adrianmikigo-cloud.github.io/04/assets/img-webp/keyframes/keyframe-18-the-bricked-archway.webp', title: 'Zamurowany łuk', caption: 'Za cegłami widać wąską szczelinę światła.', clueId: 'puzzle-arch', clue: 'Zaprawa jest świeża tylko w trzech miejscach.' },
      ],
      paragraphs: ['Trzy uderzenia. Pauza. Dwa. Pauza. Cztery. Powtórz rytm i otwórz przejście.'],
      choices: [
        { label: '3 — 2 — 4 · rytm z kasety Niny', next: 'ending', effects: { solved: true, clues: 2, trust: 1 } },
        { label: '3 — 4 — 2 · spróbujmy odwrócić kolejność', next: 'ending', effects: { solved: false, time: -2, trust: -1 } },
      ],
    },
    ending: {
      title: 'Ulica Pięciu Głosów', scene: 'FINAŁ · PRZED ŚWITEM', audio: 'https://adrianmikigo-cloud.github.io/05/book02/audio/game-ending.mp3', art: 'https://adrianmikigo-cloud.github.io/04/assets/img-webp/scenes/scene-22-the-bridge-at-dawn.webp', spread: 'epilog-dawn', progress: 100,
      shots: [
        { src: 'https://adrianmikigo-cloud.github.io/04/assets/img-webp/scenes/scene-22-the-bridge-at-dawn.webp', title: 'Most o świcie', caption: 'Finałowy szeroki plan: pięć sylwetek na moście.', clueId: 'ending-bridge', clue: 'Pięć cieni łączy się w jedną linię na mapie.', item: 'Wspólna trasa' },
        { src: 'https://adrianmikigo-cloud.github.io/04/assets/img-webp/scenes/scene-12-the-second-map.webp', title: 'Druga mapa', caption: 'Widok z góry na linię, która zostaje na papierze.', clueId: 'ending-map', clue: 'Nowa ulica pojawiła się także na współczesnym planie.' },
        { src: 'https://adrianmikigo-cloud.github.io/04/assets/img-webp/scenes/scene-07-the-rooftop-goodbye.webp', title: 'Pożegnanie na dachu', caption: 'Ostatnie zbliżenie: szkicownik zamyka się o świcie.', clueId: 'ending-roof', clue: 'Na ostatniej stronie czeka puste miejsce na następną przygodę.' },
      ],
      paragraphs: ['Żeton dotyka mapy. Tusz rozlewa się światłem, a dwie drogi łączą w Ulicę Pięciu Głosów.', '{outcome} {puzzle}'],
      choices: [{ label: 'Zagraj jeszcze raz — wybierz inną drogę', restart: true }, { label: 'Wróć do księgi', close: true }],
    },
  };
  const GAME_OUTCOMES = {
    photo: 'fotografia trafia do Zosi i ujawnia, kogo trzeba odnaleźć przed świtem.',
    map: 'przepisany plan pozwala odnaleźć pięć bezpiecznych przejść.',
    bell: 'odpowiedź dzwonka przywołuje motorniczego, który pamięta prawdziwy przebieg trasy.',
    token: 'żeton odsłania zejście do tunelu, którego nie ma na żadnym planie.',
  };
  const GAME_ENDING_AUDIO = {
    photo: 'https://adrianmikigo-cloud.github.io/05/book02/audio/ending-photo.mp3', map: 'https://adrianmikigo-cloud.github.io/05/book02/audio/ending-map.mp3',
    bell: 'https://adrianmikigo-cloud.github.io/05/book02/audio/ending-bell.mp3', token: 'https://adrianmikigo-cloud.github.io/05/book02/audio/ending-token.mp3',
  };
  const GAME_CAPTION_TRACKS = {
    'https://adrianmikigo-cloud.github.io/05/book02/audio/game-intro.mp3': [
      'Jest pierwsza siedemnaście.',
      'W starym szkicowniku Zosi pojawia się nowa linia, choć nikt nie dotykał ołówka.',
      'Prowadzi od nieczynnego przystanku wprost pod zamkniętą bramę dawnej zajezdni.',
      'Z kieszeni wypada mosiężny żeton. Na odwrocie ktoś wyrył: „Nie szukaj ulicy. Zapytaj tych, którzy ją pamiętają”.',
      'Zosia słyszy za sobą kroki. To Antek i Nina. Macie tylko kilka minut, zanim mgła zasłoni ślad. Co robicie?',
    ],
    'https://adrianmikigo-cloud.github.io/05/book02/audio/game-archive.mp3': [
      'Wybieracie archiwum. W czytelni pachnie kurzem i mokrym papierem.',
      'Starszy archiwista rozpoznaje żeton, ale nie chce powiedzieć skąd.',
      'Dopiero gdy Nina nuci melodię zapisaną na starej kasecie, mężczyzna otwiera szufladę.',
      'W środku leży plan zaginionej ulicy i fotografia pięciorga dzieci.',
      'Jedno z nich ma twarz archiwisty. Na odwrocie zdjęcia widnieje data: jutro.',
      'Zosia rozumie, że mapa nie pokazuje przeszłości. Ostrzega przed tym, co dopiero nadejdzie.',
    ],
    'https://adrianmikigo-cloud.github.io/05/book02/audio/game-depot.mp3': [
      'Wybieracie zajezdnię. Brama ustępuje pod naciskiem, choć od lat nie ma tu prądu.',
      'W środku stoi tramwaj z mokrymi liśćmi na dachu.',
      'Kuba znajduje na pulpicie świeży odcisk dłoni.',
      'Antek uruchamia dzwonek, a z tunelu odpowiadają trzy uderzenia.',
      'Zosia rysuje tory, które rozchodzą się w pięć stron. Każda prowadzi do domu jednego z was.',
      'Miasto nie chce, żebyście odnaleźli jedną ulicę. Chce, żebyście zdecydowali, komu najpierw zaufać.',
    ],
    'https://adrianmikigo-cloud.github.io/05/book02/audio/game-puzzle.mp3': [
      'W bębnie tramwaju ktoś wystukał tajny rytm: trzy uderzenia, pauza, dwa uderzenia, pauza i cztery.',
      'To ten sam znak, który Zosia znalazła na planie.',
      'W tunelu odpowiadają jednak tylko dwa razy.',
      'Jak powtórzycie sygnał, żeby otworzyć przejście?',
    ],
    'https://adrianmikigo-cloud.github.io/05/book02/audio/game-ending.mp3': [
      'Wkładacie żeton na środku mapy. Tusz rozlewa się jak światło pod skórą papieru.',
      'Dwie drogi łączą się w jedną, a pod nimi pojawia się nowa nazwa: Ulica Pięciu Głosów.',
      'Zosia zamyka szkicownik. Tym razem linia nie znika.',
      'Nad ranem Warszawa wygląda zupełnie zwyczajnie, ale każde z was pamięta tę samą rzecz:',
      'Miasto odpowiedziało dopiero wtedy, gdy zaczęliście słuchać siebie nawzajem.',
      'Historia na dziś się kończy. Mapa jeszcze nie.',
    ],
    'https://adrianmikigo-cloud.github.io/05/book02/audio/ending-photo.mp3': [
      'Zosia odwraca fotografię ku światłu. Na odwrocie pojawia się piąte nazwisko — jej własne, zapisane atramentem sprzed siedemdziesięciu lat.',
      'Zdjęcie nie pokazuje, kto zniknie jutro.',
      'Pokazuje, kogo musicie odnaleźć dziś.',
    ],
    'https://adrianmikigo-cloud.github.io/05/book02/audio/ending-map.mp3': [
      'Przepisany plan rozkładacie na pięć części. Każda wskazuje inne przejście, lecz tylko razem tworzą drogę do domu.',
      'Warszawa nie zgubiła ulicy.',
      'Czekała, aż ktoś odtworzy ją z pamięci wszystkich mieszkańców.',
    ],
    'https://adrianmikigo-cloud.github.io/05/book02/audio/ending-bell.mp3': [
      'Trzy sygnały odbijają się w tunelu. Odpowiada im dzwonek, potem głos motorniczego: „Wsiadajcie, zanim miasto zmieni zdanie”.',
      'Na tablicy zapala się numer cztery.',
      'Tramwaj rusza trasą, której nie ma na mapie.',
    ],
    'https://adrianmikigo-cloud.github.io/05/book02/audio/ending-token.mp3': [
      'Żeton wpada między szyny, a tory rozświetlają się bursztynową linią.',
      'Pod brukiem otwiera się wąskie zejście. Z głębi dochodzi szelest ołówka.',
      'Ktoś rysuje dalszy ciąg drogi, czekając na wasz następny krok.',
    ],
  };
  const NEW_GAME_STATE = { node: 'intro', result: '', history: [], time: 6, clues: 0, trust: 1, inventory: ['Mosiężny żeton'], puzzleSolved: null, foundShots: [] };
  let gameState = { ...NEW_GAME_STATE, inventory: [...NEW_GAME_STATE.inventory], foundShots: [] };
  try {
    const savedGame = JSON.parse(localStorage.getItem(GAME_SAVE_KEY) || 'null');
    if (savedGame && GAME_SCENES[savedGame.node]) {
      gameState = {
        ...NEW_GAME_STATE, ...savedGame,
        history: Array.isArray(savedGame.history) ? savedGame.history : [],
        inventory: Array.isArray(savedGame.inventory) ? savedGame.inventory : [...NEW_GAME_STATE.inventory],
        foundShots: Array.isArray(savedGame.foundShots) ? savedGame.foundShots : [],
      };
    }
  } catch {}

  function saveGameState() {
    try { localStorage.setItem(GAME_SAVE_KEY, JSON.stringify(gameState)); } catch {}
  }
  function gameSnapshot() {
    const { node, result, time, clues, trust, inventory, puzzleSolved, foundShots } = gameState;
    return { node, result, time, clues, trust, inventory: [...inventory], puzzleSolved, foundShots: [...foundShots] };
  }
  let activeGameFrame = null;
  function setGameBackdrop(source) {
    if (!source) return;
    const target = activeGameFrame === gameFrameA ? gameFrameB : gameFrameA;
    const fullUrl = new URL(source, document.baseURI).href;
    if (target.src === fullUrl && target.classList.contains('is-active')) return;
    const activateFrame = () => {
      if (activeGameFrame === target) return;
      const previous = activeGameFrame;
      target.classList.add('is-active');
      activeGameFrame = target;
      if (previous) previous.classList.remove('is-active');
    };
    target.onload = activateFrame;
    target.onerror = () => { target.classList.remove('is-active'); };
    target.src = fullUrl;
    if (target.complete && target.naturalWidth > 0) activateFrame();
  }
  let currentGameShots = [];
  let currentGameShotIndex = 0;
  let currentCaptionLines = [];
  let currentCaptionIndex = -1;
  function renderGameHud() {
    gameTime.textContent = String(gameState.time).padStart(2, '0');
    gameClues.textContent = String(gameState.clues);
    gameTrust.textContent = String(gameState.trust);
    gameInventory.replaceChildren();
    gameState.inventory.forEach((item) => {
      const badge = document.createElement('span');
      badge.className = 'story-game-item';
      badge.textContent = item;
      gameInventory.appendChild(badge);
    });
  }
  function renderGameShot({ clearFeedback = true } = {}) {
    const shot = currentGameShots[currentGameShotIndex];
    if (!shot) return;
    if (clearFeedback) gameShotFeedback.textContent = '';
    gameShotImage.src = shot.src;
    setGameBackdrop(shot.src);
    gameShotImage.alt = shot.title;
    gameShotCaption.textContent = `${shot.title} — ${shot.caption}`;
    gameShotCounter.textContent = `KADR ${currentGameShotIndex + 1}/${currentGameShots.length}`;
    gameShotStrip.querySelectorAll('.story-game-shot-thumb').forEach((button, index) => {
      button.classList.toggle('is-active', index === currentGameShotIndex);
    });
    const found = gameState.foundShots.includes(shot.clueId);
    gameShotInspect.textContent = found ? '✓ Kadr zbadany' : '⌕ Zbadaj kadr';
  }
  function buildGameShots(scene) {
    currentGameShots = scene.shots || [];
    currentGameShotIndex = 0;
    gameShotStrip.replaceChildren();
    gameShotFeedback.textContent = '';
    currentGameShots.forEach((shot, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'story-game-shot-thumb';
      button.setAttribute('aria-label', `Kadr ${index + 1}: ${shot.title}`);
      const img = document.createElement('img');
      img.src = shot.src;
      img.alt = '';
      img.loading = 'lazy';
      button.appendChild(img);
      button.addEventListener('click', () => {
        currentGameShotIndex = index;
        renderGameShot();
      });
      gameShotStrip.appendChild(button);
    });
    gameShotsPanel.hidden = true;
    if (currentGameShots.length) renderGameShot();
    else setGameBackdrop(scene.art);
  }
  function setGameCaption(index) {
    if (!currentCaptionLines.length) return;
    const nextIndex = Math.max(0, Math.min(currentCaptionLines.length - 1, index));
    if (nextIndex === currentCaptionIndex) return;
    currentCaptionIndex = nextIndex;
    gameText.classList.remove('is-entering');
    gameText.classList.add('is-exiting');
    gameText.replaceChildren();
    const caption = document.createElement('p');
    caption.textContent = currentCaptionLines[nextIndex];
    gameText.appendChild(caption);
    window.requestAnimationFrame(() => {
      gameText.classList.remove('is-exiting');
      gameText.classList.add('is-entering');
      window.setTimeout(() => gameText.classList.remove('is-entering'), 820);
    });
    if (currentGameShots.length) {
      const frameIndex = nextIndex % currentGameShots.length;
      if (frameIndex !== currentGameShotIndex) {
        currentGameShotIndex = frameIndex;
        renderGameShot({ clearFeedback: false });
      }
    }
  }
  function syncGameCaptionToAudio() {
    if (!currentCaptionLines.length || !Number.isFinite(gameAudio.duration) || gameAudio.duration <= 0) return;
    const weight = (line) => line.trim().split(/\s+/).length + (line.match(/[,.!?;:—]/g) || []).length * 0.22;
    const weights = currentCaptionLines.map(weight);
    const total = weights.reduce((sum, value) => sum + value, 0);
    let marker = (gameAudio.currentTime / gameAudio.duration) * total;
    let index = weights.length - 1;
    for (let i = 0; i < weights.length; i += 1) {
      if (marker < weights[i]) { index = i; break; }
      marker -= weights[i];
    }
    setGameCaption(index);
  }
  gameAudio.addEventListener('loadedmetadata', syncGameCaptionToAudio);
  gameAudio.addEventListener('timeupdate', syncGameCaptionToAudio);
  gameAudio.addEventListener('seeked', syncGameCaptionToAudio);
  function revealGameChoices() {
    gameChoices.hidden = false;
    gameChoices.classList.remove('is-waiting');
    gameChoices.querySelectorAll('button').forEach((button) => { button.disabled = false; });
  }
  gameAudio.addEventListener('ended', revealGameChoices);
  gameAudio.addEventListener('error', revealGameChoices);
  function playGameScene(audioPath, fallbackCaptions = []) {
    currentCaptionLines = GAME_CAPTION_TRACKS[audioPath] || fallbackCaptions;
    currentCaptionIndex = -1;
    gameAudio.pause();
    gameAudio.src = audioPath;
    gameAudio.load();
    gameAudio.playbackRate = Number(gameRate.value) || 0.9;
    gameAudio.preservesPitch = false;
    gameAudio.mozPreservesPitch = false;
    gameAudio.webkitPreservesPitch = false;
    setGameCaption(0);
    gameAudio.play().catch(() => { gameStatus.textContent = 'Narracja gotowa — sprawdź ustawienia dźwięku urządzenia.'; revealGameChoices(); });
  }
  function renderGameScene({ autoplay = true, direction = 'next' } = {}) {
    const scene = GAME_SCENES[gameState.node] || GAME_SCENES.intro;
    const panel = storyGame.querySelector('.story-game-panel');
    panel.classList.toggle('is-prev', direction === 'prev');
    gameTitle.textContent = scene.title;
    gameTitle.classList.remove('is-entering');
    window.requestAnimationFrame(() => {
      gameTitle.classList.add('is-entering');
      window.setTimeout(() => gameTitle.classList.remove('is-entering'), 900);
    });
    gameScene.textContent = scene.scene;
    gameProgress.style.width = `${scene.progress}%`;
    gameBack.disabled = !gameState.history.length;
    renderGameHud();
    buildGameShots(scene);
    gameText.classList.remove('is-entering');
    gameText.classList.add('is-exiting');
    gameText.replaceChildren();
    gameChoices.replaceChildren();
    gameChoices.hidden = autoplay;
    gameChoices.classList.toggle('is-waiting', autoplay);
    scene.choices.forEach((choice) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'story-game-choice';
      button.disabled = autoplay;
      button.textContent = choice.label;
      button.addEventListener('click', () => {
        if (choice.restart) { gameState = { ...NEW_GAME_STATE, history: [], inventory: [...NEW_GAME_STATE.inventory], foundShots: [] }; saveGameState(); renderGameScene(); return; }
        if (choice.close) { closeStoryGame(); return; }
        SoundFX.playFlip(0.24);
        const history = [...gameState.history, gameSnapshot()];
        gameState = { ...gameState, node: choice.next || 'ending', result: choice.result || gameState.result, history };
        if (choice.effects) {
          gameState.time = Math.max(0, Math.min(6, gameState.time + (choice.effects.time || 0)));
          gameState.clues += choice.effects.clues || 0;
          gameState.trust += choice.effects.trust || 0;
          if (choice.effects.item && !gameState.inventory.includes(choice.effects.item)) gameState.inventory.push(choice.effects.item);
          if (typeof choice.effects.solved === 'boolean') gameState.puzzleSolved = choice.effects.solved;
        }
        saveGameState();
        renderGameScene({ direction: 'next' });
      });
      gameChoices.appendChild(button);
    });
    gameStatus.textContent = scene.progress === 100
      ? `Zakończenie zapisane · ${gameState.clues} wskazówki · ${gameState.inventory.length} przedmioty.`
      : `Wskazówki ${gameState.clues} · postęp zapisywany automatycznie.`;
    const audioPath = gameState.node === 'ending' ? (GAME_ENDING_AUDIO[gameState.result] || scene.audio) : scene.audio;
    if (autoplay) playGameScene(audioPath, scene.paragraphs);
    else {
      currentCaptionLines = GAME_CAPTION_TRACKS[audioPath] || scene.paragraphs;
      currentCaptionIndex = -1;
      gameAudio.src = audioPath;
      gameAudio.load();
      setGameCaption(0);
    }
  }
  function goBackInStory() {
    if (!gameState.history.length) return;
    const history = [...gameState.history];
    const previous = history.pop();
    gameState = { ...previous, history, foundShots: Array.isArray(previous.foundShots) ? previous.foundShots : [] };
    saveGameState();
    renderGameScene({ direction: 'prev' });
  }
  gameBack.addEventListener('click', goBackInStory);
  const moveGameShot = (step) => {
    if (!currentGameShots.length) return;
    currentGameShotIndex = (currentGameShotIndex + step + currentGameShots.length) % currentGameShots.length;
    renderGameShot();
    SoundFX.playFlip(0.12);
  };
  gameShotPrev.addEventListener('click', () => moveGameShot(-1));
  gameShotNext.addEventListener('click', () => moveGameShot(1));
  gameShotImage.addEventListener('click', () => {
    const shot = currentGameShots[currentGameShotIndex];
    if (shot) openLightbox(shot.src, shot.title, shot.caption);
  });
  gameShotZoom.addEventListener('click', () => {
    const shot = currentGameShots[currentGameShotIndex];
    if (shot) openLightbox(shot.src, shot.title, shot.caption);
  });
  gameShotInspect.addEventListener('click', () => {
    const shot = currentGameShots[currentGameShotIndex];
    if (!shot) return;
    if (!gameState.foundShots.includes(shot.clueId)) {
      gameState.foundShots.push(shot.clueId);
      gameState.clues += 1;
      if (shot.item && !gameState.inventory.includes(shot.item)) gameState.inventory.push(shot.item);
      saveGameState();
      renderGameHud();
      SoundFX.playFlip(0.2);
    }
    renderGameShot({ clearFeedback: false });
    gameShotFeedback.textContent = `${shot.clue}${shot.item ? ` · Znaleziono: ${shot.item}.` : ''}`;
  });
  gameReadSpread.addEventListener('click', () => {
    const linkedSpread = GAME_SCENES[gameState.node]?.spread;
    const idx = SPREADS.findIndex((spread) => spread.id === linkedSpread);
    if (idx < 0) { gameStatus.textContent = 'Nie znaleziono rozkładówki dla tej sceny.'; return; }
    closeStoryGame();
    if (html.getAttribute('data-mode') !== 'slider') {
      html.setAttribute('data-mode', 'slider');
      scrollBook.hidden = false;
      lblMode.textContent = 'Slider';
      buildScrollBook();
    }
    goTo(idx, { animate: true, dir: idx >= currentIdx ? 'next' : 'prev' });
  });
  gameRestart.addEventListener('click', () => {
gameState = { ...NEW_GAME_STATE, history: [], inventory: [...NEW_GAME_STATE.inventory], foundShots: [] };
    saveGameState();
    renderGameScene({ direction: 'prev' });
  });
  function syncGameAmbienceButton() {
    gameAmbience.setAttribute('aria-pressed', String(SoundFX.enabled));
    gameAmbience.textContent = SoundFX.enabled ? 'Wycisz klimat nocy' : 'Włącz klimat nocy';
  }
  function openStoryGame() {
    storyGame.hidden = false;
    document.body.classList.add('story-game-open');
    syncGameAmbienceButton();
    renderGameScene();
    gameClose.focus();
  }
  function closeStoryGame() {
    storyGame.hidden = true;
    document.body.classList.remove('story-game-open');
    gameAudio.pause();
    btnGame.focus();
  }
  btnGame.addEventListener('click', () => { window.location.href = 'game/'; });
  const storyGamePanel = storyGame.querySelector('.story-game-panel');
  let gameSwipeX = null;
  storyGamePanel.addEventListener('pointerdown', (ev) => {
    if (ev.target.closest('button, audio, select, input')) return;
    gameSwipeX = ev.clientX;
  });
  storyGamePanel.addEventListener('pointerup', (ev) => {
    if (gameSwipeX === null) return;
    const delta = ev.clientX - gameSwipeX;
    gameSwipeX = null;
    if (delta > 70) goBackInStory();
  });
  storyGamePanel.addEventListener('pointercancel', () => { gameSwipeX = null; });
  gameClose.addEventListener('click', closeStoryGame);
  storyGame.querySelector('[data-game-close]').addEventListener('click', closeStoryGame);
  gameRate.addEventListener('change', () => {
    gameAudio.playbackRate = Number(gameRate.value) || 0.9;
    gameAudio.preservesPitch = false;
    gameAudio.mozPreservesPitch = false;
    gameAudio.webkitPreservesPitch = false;
  });
  gameAmbience.addEventListener('click', () => {
    const enabled = !SoundFX.enabled;
    SoundFX.enabled = enabled;
    if (enabled) SoundFX.startAmbient(); else SoundFX.stopAmbient();
    btnSound.setAttribute('aria-pressed', String(enabled));
    iconSoundOff.hidden = enabled;
    iconSoundOn.hidden = !enabled;
    lblSound.textContent = enabled ? 'Dźwięk' : 'Cisza';
    syncGameAmbienceButton();
  });

  /* ================= GLOBAL EVENTS ================= */
  btnPrev.addEventListener('click', () => goTo(currentIdx - 1, { animate: true, dir: 'prev' }));
  btnNext.addEventListener('click', () => goTo(currentIdx + 1, { animate: true, dir: 'next' }));
  btnPrevSm.addEventListener('click', () => goTo(currentIdx - 1, { animate: true, dir: 'prev' }));
  btnNextSm.addEventListener('click', () => goTo(currentIdx + 1, { animate: true, dir: 'next' }));
  btnFirst.addEventListener('click', () => goTo(0, { animate: true, dir: 'prev' }));
  curlPrev.addEventListener('click', () => goTo(currentIdx - 1, { animate: true, dir: 'prev' }));
  curlNext.addEventListener('click', () => goTo(currentIdx + 1, { animate: true, dir: 'next' }));

  brandHome.addEventListener('click', () => goTo(0, { animate: true, dir: 'prev' }));
  brandHome.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goTo(0, { animate: true, dir: 'prev' }); }
  });

  spreadRange.addEventListener('change', () => goTo(Number(spreadRange.value), { animate: true }));
  spreadRange.addEventListener('input', () => {
    const s = SPREADS[Number(spreadRange.value)];
    if (s) dockPages.textContent = s.pages === 'Okładka' ? 'Okładka' : `str. ${s.pages}`;
  });

  btnStripToggle.addEventListener('click', () => {
    const open = thumbStrip.hidden;
    thumbStrip.hidden = !open;
    btnStripToggle.setAttribute('aria-expanded', String(open));
  });

  btnToc.addEventListener('click', () => (tocDrawer.hidden ? openToc() : closeToc()));
  btnTocClose.addEventListener('click', closeToc);
  tocBackdrop.addEventListener('click', closeToc);

  btnMode.addEventListener('click', toggleMode);

  let sliderPointerX = null;
  scrollBook.addEventListener('pointerdown', (ev) => {
    if (ev.pointerType === 'mouse' && ev.button !== 0) return;
    sliderPointerX = ev.clientX;
  });
  scrollBook.addEventListener('pointerup', (ev) => {
    if (sliderPointerX === null) return;
    const delta = ev.clientX - sliderPointerX;
    sliderPointerX = null;
    if (Math.abs(delta) > 55) goTo(currentIdx + (delta < 0 ? 1 : -1), { animate: true });
  });
  scrollBook.addEventListener('pointercancel', () => { sliderPointerX = null; });
  btnTheme.addEventListener('click', () => applyTheme(html.getAttribute('data-theme') === 'night' ? 'paper' : 'night', true));
  btnFont.addEventListener('click', () => {
    const cur = html.getAttribute('data-font') || 'md';
    applyFont(FONTS[(FONTS.indexOf(cur) + 1) % FONTS.length], true);
  });
  btnSound.addEventListener('click', () => SoundFX.toggle());
  btnFx.addEventListener('click', () => {
    fxEnabled = !fxEnabled;
    btnFx.setAttribute('aria-pressed', String(fxEnabled));
    fxCanvas.classList.toggle('is-off', !fxEnabled);
    showToast(fxEnabled ? 'Efekty cząsteczek PixiJS: WŁ.' : 'Efekty cząsteczek: WYŁ.');
  });
  btnFullscreen.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  });

  noteClose.addEventListener('click', closeNotePopover);
  document.addEventListener('click', (ev) => {
    const tgt = ev.target && typeof ev.target.closest === 'function' ? ev.target : null;
    if (!notePopover.hidden && !notePopover.contains(ev.target) && !tgt?.closest('.hotspot-pin')) {
      closeNotePopover();
    }
  });

  lbClose.addEventListener('click', closeLightbox);
  lightbox.addEventListener('click', (ev) => {
    if (ev.target === lightbox || ev.target.classList.contains('lb-stage')) closeLightbox();
  });

  document.addEventListener('keydown', (ev) => {
    const tgt = ev.target && typeof ev.target.closest === 'function' ? ev.target : null;
    if (tgt?.closest('input, textarea')) return;
    if (ev.key === 'Escape' && !storyGame.hidden) {
      closeStoryGame();
      return;
    }
    if (!storyGame.hidden) {
      if (ev.key === 'ArrowLeft' || ev.key === 'Backspace') { ev.preventDefault(); goBackInStory(); }
      return;
    }
    if (ev.key === 'Escape') {
      closeLightbox();
      closeToc();
      closeNotePopover();
      return;
    }
    if (!lightbox.hidden || !tocDrawer.hidden) return;
    const isBook = html.getAttribute('data-mode') === 'book';
    if (ev.key === 'ArrowRight' || ev.key === 'PageDown' || (ev.key === ' ' && isBook)) {
      ev.preventDefault();
      goTo(currentIdx + 1, { animate: true, dir: 'next' });
    } else if (ev.key === 'ArrowLeft' || ev.key === 'PageUp') {
      ev.preventDefault();
      goTo(currentIdx - 1, { animate: true, dir: 'prev' });
    } else if (ev.key === 'Home') {
      ev.preventDefault();
      goTo(0, { animate: true, dir: 'prev' });
    } else if (ev.key === 'End') {
      ev.preventDefault();
      goTo(SPREADS.length - 1, { animate: true, dir: 'next' });
    } else if (ev.key === 't' || ev.key === 'T') {
      openToc();
    } else if (ev.key === 's' || ev.key === 'S') {
      toggleMode();
    } else if (ev.key === 'm' || ev.key === 'M') {
      SoundFX.toggle();
    } else if (ev.key === 'f' || ev.key === 'F') {
      btnFullscreen.click();
    }
  });

  /* ================= BOOT ================= */
  try {
    const savedT = localStorage.getItem(STORAGE_KEY_THEME);
    if (savedT) applyTheme(savedT);
    const savedF = localStorage.getItem(STORAGE_KEY_FONT);
    if (savedF) applyFont(savedF);
  } catch {}

  buildTocAndStrip();

  // Check hash deep link (#s=12) or offer saved bookmark inside TOC
  const hashMatch = window.location.hash.match(/s=(\d+)/);
  let startIdx = 0;
  if (hashMatch) {
    startIdx = Math.max(0, Math.min(SPREADS.length - 1, Number(hashMatch[1])));
  } else {
    try {
      const bm = Number(localStorage.getItem(STORAGE_KEY_IDX));
      if (bm > 0 && bm < SPREADS.length) {
        tocResume.hidden = false;
        btnResumeBookmark.textContent = `str. ${SPREADS[bm].pages} · ${SPREADS[bm].short}`;
        btnResumeBookmark.addEventListener('click', () => {
          closeToc();
          goTo(bm, { animate: true });
        });
      }
    } catch {}
  }

  finishMount(startIdx);
  initMoodFX();
})();
