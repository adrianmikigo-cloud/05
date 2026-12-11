// Visualisers.
//
// Sixteen effects, all drawn on Canvas 2D from the analyser plus the sequencer's
// beat clock. Each one receives the same `frame` object, so adding an effect is
// a single function in this file.
//
//   frame = {
//     pen, w, h,            canvas + context (already scaled for DPR)
//     accent, secondary,    track palette
//     bass, mid, high,      smoothed 0..1 band energy
//     wave,                 Uint8Array time-domain data (128 = silence)
//     spectrum,             Uint8Array frequency data
//     beat,                 kicks since the track started
//     phase,                0..1 position inside the current bar
//     punch,                0..1 envelope that decays after every kick
//     playing,              whether audio is running
//   }

const TAU = Math.PI * 2;

const band = (spectrum, from, to) => {
  let sum = 0;
  const start = Math.floor(from * spectrum.length);
  const end = Math.max(start + 1, Math.floor(to * spectrum.length));
  for (let i = start; i < end; i++) sum += spectrum[i] / 255;
  return sum / (end - start);
};

/** Draws a signal-shaped line between two radii — shared by several effects. */
function radialWave(pen, x, y, radius, wave, { sides = 180, gain = 0.35, rotation = 0 } = {}) {
  pen.beginPath();
  for (let i = 0; i <= sides; i++) {
    const t = i / sides;
    const angle = t * TAU + rotation;
    const sample = (wave[Math.floor(t * (wave.length - 1))] - 128) / 128;
    const r = radius + sample * radius * gain;
    const px = x + Math.cos(angle) * r;
    const py = y + Math.sin(angle) * r;
    if (i === 0) pen.moveTo(px, py);
    else pen.lineTo(px, py);
  }
  pen.stroke();
}

export const EFFECTS = {
  trail: {
    name: 'Ślad dźwięku',
    hint: 'Pierścień basu i fala w środku — domyślny efekt.',
    draw({ pen, w, h, accent, secondary, bass, wave, punch, playing }) {
      const x = w / 2;
      const y = h / 2;
      const radius = Math.min(w, h) * (0.26 + 0.05 * bass + 0.04 * punch);
      for (let ring = 1; ring <= 5; ring++) {
        pen.beginPath();
        pen.globalAlpha = 0.2 - ring * 0.028;
        pen.strokeStyle = ring % 2 ? accent : secondary;
        pen.lineWidth = 1;
        pen.arc(x, y, radius * (0.55 + ring * 0.16), 0, TAU);
        pen.stroke();
      }
      pen.globalAlpha = 0.9;
      pen.strokeStyle = accent;
      pen.lineWidth = 1.8;
      radialWave(pen, x, y, radius, wave, { gain: 0.42 });
      for (let i = 0; i < 72; i++) {
        const angle = (i / 72) * TAU;
        const level = playing ? bass * Math.abs(Math.sin(i * 1.7)) : 0;
        pen.beginPath();
        pen.globalAlpha = 0.2 + level * 0.7;
        pen.strokeStyle = i % 2 ? secondary : accent;
        pen.lineWidth = 1.6;
        pen.moveTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
        pen.lineTo(x + Math.cos(angle) * radius * (1.06 + level * 0.5), y + Math.sin(angle) * radius * (1.06 + level * 0.5));
        pen.stroke();
      }
      pen.globalAlpha = 1;
    },
  },

  spectrum: {
    name: 'Widmo',
    hint: 'Słupki energii — widać, które pasma grają w danej chwili.',
    draw({ pen, w, h, accent, secondary, spectrum, playing }) {
      const bars = 64;
      const gap = 3;
      const width = (w - 80) / bars;
      for (let i = 0; i < bars; i++) {
        const value = playing ? spectrum[Math.floor((i / bars) * 240) + 2] / 255 : 0.02;
        const height = Math.max(2, value * h * 0.62);
        const x = 40 + i * width;
        const gradient = pen.createLinearGradient(0, h - 50, 0, h - 50 - height);
        gradient.addColorStop(0, i % 3 === 0 ? secondary : accent);
        gradient.addColorStop(1, i % 3 === 0 ? accent : secondary);
        pen.fillStyle = gradient;
        pen.globalAlpha = 0.35 + value * 0.65;
        pen.fillRect(x, h - 50 - height, width - gap, height);
      }
      pen.globalAlpha = 1;
      pen.strokeStyle = accent;
      pen.globalAlpha = 0.25;
      pen.beginPath();
      pen.moveTo(30, h - 50);
      pen.lineTo(w - 30, h - 50);
      pen.stroke();
      pen.globalAlpha = 1;
    },
  },

  waveform: {
    name: 'Fala',
    hint: 'Przebieg sygnału w czasie — dokładnie to, co słychać.',
    draw({ pen, w, h, accent, secondary, wave, playing, high }) {
      const mid = h / 2;
      for (let layer = 0; layer < 3; layer++) {
        pen.beginPath();
        pen.globalAlpha = 0.9 - layer * 0.26;
        pen.strokeStyle = layer === 1 ? secondary : accent;
        pen.lineWidth = layer === 0 ? 2 : 1;
        for (let i = 0; i <= 240; i++) {
          const t = i / 240;
          const sample = playing ? (wave[Math.floor(t * (wave.length - 1))] - 128) / 128 : 0.06 * Math.sin(t * 18);
          const x = 30 + t * (w - 60);
          const y = mid + sample * (h * 0.34) * (1 + layer * 0.25) * (1 + high * 0.4);
          if (i === 0) pen.moveTo(x, y);
          else pen.lineTo(x, y);
        }
        pen.stroke();
      }
      pen.globalAlpha = 1;
    },
  },

  rings: {
    name: 'Rezonans',
    hint: 'Współśrodkowe kręgi rozchodzą się z każdym uderzeniem stopy.',
    draw({ pen, w, h, accent, secondary, bass, punch, playing }) {
      const x = w / 2;
      const y = h / 2;
      const base = Math.min(w, h) * 0.18;
      for (let i = 0; i < 9; i++) {
        const radius = base + i * (base * 0.34) + punch * base * 0.6;
        pen.beginPath();
        pen.globalAlpha = playing ? Math.max(0.04, 0.5 - i * 0.05) * (0.5 + punch) : 0.08;
        pen.strokeStyle = i % 2 ? secondary : accent;
        pen.lineWidth = 1 + (9 - i) * 0.22 + bass * 2;
        pen.arc(x, y, radius, 0, TAU);
        pen.stroke();
      }
      pen.globalAlpha = 1;
    },
  },

  ribbons: {
    name: 'Wstęgi',
    hint: 'Trzy warstwy kreślą różne odcinki fali.',
    draw({ pen, w, h, accent, secondary, wave, playing, mid }) {
      for (let layer = 0; layer < 5; layer++) {
        pen.beginPath();
        pen.globalAlpha = 0.18 + layer * 0.14;
        pen.strokeStyle = layer % 2 ? secondary : accent;
        pen.lineWidth = 1.4;
        for (let i = 0; i <= 200; i++) {
          const t = i / 200;
          const sample = playing ? (wave[Math.floor(t * (wave.length - 1)) + layer * 40] - 128) / 128 : Math.sin(t * 9 + layer) * 0.12;
          const x = 24 + t * (w - 48);
          const y = h * (0.22 + layer * 0.14) + sample * h * 0.16 * (1 + mid);
          if (i === 0) pen.moveTo(x, y);
          else pen.lineTo(x, y);
        }
        pen.stroke();
      }
      pen.globalAlpha = 1;
    },
  },

  constellation: {
    name: 'Konstelacja',
    hint: 'Pasma częstotliwości wypychają punkty na zewnątrz.',
    draw({ pen, w, h, accent, secondary, spectrum, playing, phase }) {
      const x = w / 2;
      const y = h / 2;
      const count = 120;
      const radius = Math.min(w, h) * 0.32;
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * TAU + phase * 0.6;
        const energy = playing ? spectrum[Math.floor((i / count) * 200) + 4] / 255 : 0.1;
        const r = radius * (0.55 + energy * 1.1);
        const px = x + Math.cos(angle) * r;
        const py = y + Math.sin(angle) * r;
        pen.beginPath();
        pen.globalAlpha = 0.25 + energy * 0.75;
        pen.fillStyle = i % 3 ? accent : secondary;
        pen.arc(px, py, 1.2 + energy * 3.2, 0, TAU);
        pen.fill();
      }
      // a few connecting lines between neighbours, like a star chart
      pen.globalAlpha = 0.16;
      pen.strokeStyle = accent;
      pen.beginPath();
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * TAU + phase * 0.3;
        const energy = playing ? spectrum[Math.floor((i / 18) * 160) + 6] / 255 : 0.1;
        const r = radius * (0.6 + energy);
        pen.moveTo(x, y);
        pen.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      }
      pen.stroke();
      pen.globalAlpha = 1;
    },
  },

  tunnel: {
    name: 'Tunel',
    hint: 'Obręcze jadą w głąb — tempa dodaje im bas i pozycja w takcie.',
    draw({ pen, w, h, accent, secondary, bass, phase, playing }) {
      const x = w / 2;
      const y = h / 2;
      const depth = 16;
      for (let i = 0; i < depth; i++) {
        const t = (i / depth + phase) % 1;
        const scale = 0.16 + t * t * 1.25;
        const radius = Math.min(w, h) * 0.5 * scale;
        const alpha = Math.max(0, 1 - t) * (playing ? 0.45 + bass * 0.5 : 0.2);
        pen.beginPath();
        pen.globalAlpha = alpha;
        pen.strokeStyle = i % 2 ? secondary : accent;
        pen.lineWidth = 1 + t * 2.4;
        pen.arc(x, y, radius, 0, TAU);
        pen.stroke();
      }
      pen.globalAlpha = 1;
    },
  },

  terrain: {
    name: 'Krajobraz',
    hint: 'Widmo układa się w nakładające się grzbiety.',
    draw({ pen, w, h, accent, secondary, spectrum, playing }) {
      const rows = 7;
      for (let row = 0; row < rows; row++) {
        const baseline = h * (0.4 + row * 0.075);
        pen.beginPath();
        pen.globalAlpha = 0.22 + row * 0.1;
        pen.strokeStyle = row % 2 ? secondary : accent;
        pen.lineWidth = 1.2;
        for (let i = 0; i <= 80; i++) {
          const t = i / 80;
          const bin = Math.min(255, Math.floor(t * t * 120) + row * 12);
          const energy = playing ? spectrum[bin] / 255 : 0.06;
          const x = 20 + t * (w - 40);
          const y = baseline - energy * h * 0.3 * (1 - row * 0.06);
          if (i === 0) pen.moveTo(x, y);
          else pen.lineTo(x, y);
        }
        pen.stroke();
      }
      pen.globalAlpha = 1;
    },
  },

  matrix: {
    name: 'Matryca',
    hint: 'Pola rozświetlają się wraz ze wzrostem energii w kolejnych pasmach.',
    draw({ pen, w, h, accent, secondary, spectrum, playing, phase }) {
      const cols = 24;
      const rows = 10;
      const cellW = w / cols;
      const cellH = h / rows;
      for (let col = 0; col < cols; col++) {
        for (let row = 0; row < rows; row++) {
          const bin = Math.floor((col / cols) * 180) + 2;
          const energy = playing ? spectrum[bin] / 255 : 0;
          const wave = Math.max(0, 1 - Math.abs((row + 0.5) / rows - (phase * 0.7 + 0.15)) * 4);
          const level = Math.max(0, energy * wave);
          if (level < 0.02) continue;
          pen.globalAlpha = 0.1 + level * 0.9;
          pen.fillStyle = level > 0.55 ? accent : secondary;
          pen.fillRect(col * cellW + 2, row * cellH + 2, cellW - 4, cellH - 4);
        }
      }
      pen.globalAlpha = 1;
    },
  },

  orbitals: {
    name: 'Orbity',
    hint: 'Trzy elipsy: bas, średnica i góra grają własnymi torami.',
    draw({ pen, w, h, accent, secondary, bass, mid, high, phase, playing }) {
      const x = w / 2;
      const y = h / 2;
      const r = Math.min(w, h) * 0.3;
      const energies = [bass, mid, high];
      for (let i = 0; i < 3; i++) {
        const tilt = -0.6 + i * 0.6;
        const squeeze = 0.34 + energies[i] * 0.5;
        pen.beginPath();
        pen.globalAlpha = playing ? 0.35 + energies[i] * 0.55 : 0.18;
        pen.strokeStyle = i === 1 ? secondary : accent;
        pen.lineWidth = 1.4 + energies[i] * 2;
        pen.ellipse(x, y, r * (1 + i * 0.12), r * squeeze, tilt + phase * 0.4 * (i % 2 ? -1 : 1), 0, TAU);
        pen.stroke();
        // a planet riding each orbit
        const angle = phase * TAU * (1 + i * 0.5);
        const px = x + Math.cos(angle) * r * (1 + i * 0.12) * Math.cos(tilt) - Math.sin(angle) * r * squeeze * Math.sin(tilt);
        const py = y + Math.cos(angle) * r * (1 + i * 0.12) * Math.sin(tilt) + Math.sin(angle) * r * squeeze * Math.cos(tilt);
        pen.beginPath();
        pen.globalAlpha = 0.9;
        pen.fillStyle = i === 1 ? secondary : accent;
        pen.arc(px, py, 2.2 + energies[i] * 3.6, 0, TAU);
        pen.fill();
      }
      pen.globalAlpha = 1;
    },
  },

  /* ---------------------------------------------------------- new effects --- */

  bars3d: {
    name: 'Głębia',
    hint: 'Słupki w perspektywie — widać szerokość widma, nie tylko wysokość.',
    draw({ pen, w, h, accent, secondary, spectrum, playing }) {
      const rows = 26;
      const mid = h * 0.45;
      for (let row = rows - 1; row >= 0; row--) {
        const t = row / rows;
        const y = mid + t * h * 0.42;
        const scale = 1 + t * 0.65;
        const bars = 28;
        for (let i = 0; i < bars; i++) {
          const energy = playing ? spectrum[Math.floor((i / bars) * 200) + 2] / 255 : 0;
          const height = energy * h * 0.24 * scale;
          const x = w / 2 + (i - bars / 2) * (w / bars) * (0.55 + t * 0.5);
          pen.globalAlpha = (0.1 + energy * 0.7) * (1 - t * 0.65);
          pen.fillStyle = i % 2 ? accent : secondary;
          pen.fillRect(x - (w / bars) * 0.22, y - height, (w / bars) * 0.38, Math.max(1, height));
        }
      }
      pen.globalAlpha = 1;
    },
  },

  sunburst: {
    name: 'Rozbłysk',
    hint: 'Promienie wychodzą z centrum w rytm stopy — efekt „verse drop”.',
    draw({ pen, w, h, accent, secondary, bass, punch, phase, playing }) {
      const x = w / 2;
      const y = h / 2;
      const rays = 64;
      const inner = Math.min(w, h) * (0.13 + punch * 0.05);
      for (let i = 0; i < rays; i++) {
        const angle = (i / rays) * TAU + phase * 0.35;
        const length = Math.min(w, h) * (0.2 + (playing ? bass * 0.35 : 0.08) + punch * 0.16) * (i % 2 ? 0.7 : 1);
        pen.beginPath();
        pen.globalAlpha = playing ? 0.25 + bass * 0.55 : 0.12;
        pen.strokeStyle = i % 3 ? accent : secondary;
        pen.lineWidth = i % 4 === 0 ? 2.4 : 1.1;
        pen.moveTo(x + Math.cos(angle) * inner, y + Math.sin(angle) * inner);
        pen.lineTo(x + Math.cos(angle) * (inner + length), y + Math.sin(angle) * (inner + length));
        pen.stroke();
      }
      pen.beginPath();
      pen.globalAlpha = 0.85;
      pen.fillStyle = accent;
      pen.arc(x, y, inner * 0.7, 0, TAU);
      pen.fill();
      pen.globalAlpha = 1;
    },
  },

  helix: {
    name: 'Helisa',
    hint: 'Fala biegnie jak dwie nici — dobrze widać bas i górę osobno.',
    draw({ pen, w, h, accent, secondary, wave, bass, high, phase, playing }) {
      const mid = h / 2;
      for (let strand = 0; strand < 2; strand++) {
        pen.beginPath();
        pen.globalAlpha = 0.75 - strand * 0.2;
        pen.strokeStyle = strand ? secondary : accent;
        pen.lineWidth = 1.6;
        for (let i = 0; i <= 160; i++) {
          const t = i / 160;
          const sample = playing ? (wave[Math.floor(t * (wave.length - 1))] - 128) / 128 : 0;
          const x = 30 + t * (w - 60);
          const sway = Math.sin(t * 14 + phase * TAU + strand * Math.PI) * (24 + bass * 60);
          const y = mid + sway + sample * h * (0.18 + high * 0.2) * (strand ? -1 : 1);
          if (i === 0) pen.moveTo(x, y);
          else pen.lineTo(x, y);
        }
        pen.stroke();
      }
      pen.globalAlpha = 1;
    },
  },

  pulse: {
    name: 'Puls',
    hint: 'Rytm jako tarcza: kropka rośnie przy każdym uderzeniu, widać fazę taktu.',
    draw({ pen, w, h, accent, secondary, bass, punch, phase, playing }) {
      const x = w / 2;
      const y = h / 2;
      const size = Math.min(w, h);
      pen.beginPath();
      pen.globalAlpha = 0.28;
      pen.strokeStyle = secondary;
      pen.lineWidth = 1;
      pen.arc(x, y, size * 0.4, 0, TAU);
      pen.stroke();
      pen.beginPath();
      pen.globalAlpha = 0.9;
      pen.strokeStyle = accent;
      pen.lineWidth = 3;
      pen.arc(x, y, size * 0.4, -Math.PI / 2, -Math.PI / 2 + TAU * phase);
      pen.stroke();
      for (let i = 0; i < 4; i++) {
        const angle = -Math.PI / 2 + (i / 4) * TAU;
        const active = Math.floor(phase * 4) === i;
        pen.beginPath();
        pen.globalAlpha = active ? 0.95 : 0.3;
        pen.fillStyle = active ? accent : secondary;
        pen.arc(x + Math.cos(angle) * size * 0.4, y + Math.sin(angle) * size * 0.4, active ? 5 : 2.5, 0, TAU);
        pen.fill();
      }
      const core = size * (0.1 + bass * 0.12 + punch * 0.08);
      pen.beginPath();
      const glow = pen.createRadialGradient(x, y, 0, x, y, core);
      glow.addColorStop(0, accent);
      glow.addColorStop(1, 'transparent');
      pen.globalAlpha = playing ? 0.95 : 0.3;
      pen.fillStyle = glow;
      pen.arc(x, y, core, 0, TAU);
      pen.fill();
      pen.globalAlpha = 1;
    },
  },

  particles: {
    name: 'Iskry',
    hint: 'Cząstki wyrywają się z dołu przy każdym uderzeniu i opadają jak iskry.',
    particles: [],
    reset() {
      this.particles = [];
    },
    draw({ pen, w, h, accent, secondary, bass, high, punch, playing, wave, dt }) {
      const energy = playing
        ? Math.abs((wave[Math.floor(Math.random() * wave.length)] - 128) / 128)
        : 0;
      if (playing && (punch > 0.4 || energy > 0.12 || this.particles.length < 30)) {
        const count = Math.round(3 + bass * 16 + energy * 26);
        for (let i = 0; i < count; i++) {
          this.particles.push({
            x: Math.random() * w,
            y: h * 0.72 + Math.random() * h * 0.1,
            vx: (Math.random() - 0.5) * 90,
            vy: -(60 + Math.random() * 190) * (0.5 + bass),
            life: 1,
            hue: Math.random() > 0.5 ? accent : secondary,
            size: 0.8 + Math.random() * 2.4 + high * 2,
          });
        }
      }
      // particles are drawn as short comet tails
      pen.globalAlpha = 1;
      this.particles = this.particles.filter((p) => {
        const step = Math.min(dt, 0.05);
        p.vy += 260 * step;
        p.x += p.vx * step;
        p.y += p.vy * step;
        p.life -= step * 0.75;
        if (p.life <= 0) return false;
        pen.beginPath();
        pen.globalAlpha = p.life;
        pen.strokeStyle = p.hue;
        pen.lineWidth = p.size;
        pen.lineCap = 'round';
        pen.moveTo(p.x, p.y);
        pen.lineTo(p.x - p.vx * 0.02, p.y - p.vy * 0.02);
        pen.stroke();
        return true;
      });
      if (this.particles.length > 900) this.particles.splice(0, this.particles.length - 900);
      pen.globalAlpha = 1;
      pen.lineCap = 'butt';
    },
  },

  scope: {
    name: 'Oscyloskop',
    hint: 'Klasyczny oscyloskop: siatka, fala i wygaszanie.',
    draw({ pen, w, h, accent, secondary, wave, high, playing, phase }) {
      pen.globalAlpha = 0.16;
      pen.strokeStyle = secondary;
      pen.lineWidth = 1;
      for (let i = 1; i < 10; i++) {
        pen.beginPath();
        pen.moveTo(0, (i / 10) * h);
        pen.lineTo(w, (i / 10) * h);
        pen.stroke();
      }
      for (let i = 1; i < 16; i++) {
        pen.beginPath();
        pen.moveTo((i / 16) * w, 0);
        pen.lineTo((i / 16) * w, h);
        pen.stroke();
      }
      pen.beginPath();
      pen.globalAlpha = 0.95;
      pen.strokeStyle = accent;
      pen.lineWidth = 2;
      for (let i = 0; i <= 320; i++) {
        const t = i / 320;
        const sample = playing ? (wave[Math.floor(t * (wave.length - 1))] - 128) / 128 : Math.sin(t * 20 + phase * 8) * 0.1;
        const x = t * w;
        const y = h / 2 + sample * h * 0.4 * (1 + high * 0.5);
        if (i === 0) pen.moveTo(x, y);
        else pen.lineTo(x, y);
      }
      pen.stroke();
      pen.globalAlpha = 1;
    },
  },

  bounce: {
    name: 'Odbicia',
    hint: 'Kule spadają na linię w rytm kroków sekwencera.',
    draw({ pen, w, h, accent, secondary, punch, phase, playing }) {
      const lanes = 4;
      for (let lane = 0; lane < lanes; lane++) {
        const x = w * (0.2 + lane * 0.2);
        const active = Math.floor(phase * lanes) === lane;
        const drop = playing ? (active ? punch : 0) : 0;
        const ground = h * 0.78;
        const y = ground - h * 0.42 * drop;
        pen.beginPath();
        pen.globalAlpha = active ? 0.9 : 0.3;
        pen.strokeStyle = lane % 2 ? secondary : accent;
        pen.lineWidth = 1;
        pen.moveTo(x - 26, ground);
        pen.lineTo(x + 26, ground);
        pen.stroke();
        pen.beginPath();
        pen.globalAlpha = 0.55 + drop * 0.45;
        pen.fillStyle = lane % 2 ? secondary : accent;
        pen.arc(x, y, 6 + drop * 10, 0, TAU);
        pen.fill();
      }
      pen.globalAlpha = 1;
    },
  },
};

export const EFFECT_ORDER = Object.keys(EFFECTS);

export const DEFAULT_EFFECT = 'trail';

/** Band levels with a little smoothing so the picture doesn't jitter. */
export function readBands(spectrum, previous = {}) {
  const bass = band(spectrum, 0.0, 0.1);
  const mid = band(spectrum, 0.1, 0.45);
  const high = band(spectrum, 0.45, 1);
  const lerp = (a, b) => (a === undefined ? b : a * 0.72 + b * 0.28);
  return {
    bass: lerp(previous.bass, bass),
    mid: lerp(previous.mid, mid),
    high: lerp(previous.high, high),
  };
}
