// Layered, audio-reactive Canvas 2D visualisations. Geometry is projected to
// the existing canvas (not WebGL), so backgrounds and PNG alpha still work.
const TAU = Math.PI * 2;
const fract = n => n - Math.floor(n);
const rand = n => fract(Math.sin(n * 127.1 + 311.7) * 43758.5453123);
const palette = (f, i) => [f.accent, f.secondary, f.third][((i % 3) + 3) % 3];
const energy = (f, n) => (f.spectrum[Math.min(f.spectrum.length - 1, Math.max(0, Math.floor(n)))] || 0) / 255;
const dot = (p, x, y, r) => { p.beginPath(); p.arc(x, y, Math.max(0, r), 0, TAU); p.fill(); };

// A bounded perspective camera: z is always in front of the camera.
function project(f, x, y, z, scale = 0.36) {
  const size = Math.min(f.w, f.h) * scale, depth = 3.2 / Math.max(1.1, 3.2 + z);
  return [f.w / 2 + x * size * depth, f.h / 2 + y * size * depth, depth];
}
function rotate(x, y, z, a, b) {
  const x1 = x * Math.cos(a) - z * Math.sin(a), z1 = x * Math.sin(a) + z * Math.cos(a);
  return [x1, y * Math.cos(b) - z1 * Math.sin(b), y * Math.sin(b) + z1 * Math.cos(b)];
}
function line(p, a, b) { p.moveTo(a[0], a[1]); p.lineTo(b[0], b[1]); }

export const ADVANCED_EFFECTS = {
  hypercube: {
    name: 'Hiperkostka 4D', pack: 'Wymiar 3D',
    hint: 'Obracająca się projekcja czterowymiarowej kostki, której krawędzie pulsują z basem.',
    draw(f) {
      const p = f.pen, vertices = [];
      for (let i = 0; i < 16; i++) {
        let x = i & 1 ? 1 : -1, y = i & 2 ? 1 : -1, z = i & 4 ? 1 : -1, q = i & 8 ? 1 : -1;
        const a = f.time * 0.22, b = f.time * 0.16;
        [x, q] = [x * Math.cos(a) - q * Math.sin(a), x * Math.sin(a) + q * Math.cos(a)];
        [y, z] = [y * Math.cos(b) - z * Math.sin(b), y * Math.sin(b) + z * Math.cos(b)];
        const d = (1.8 + f.bass * 0.5 + f.punch * 0.25) / (3.8 - q * 0.55);
        vertices.push(project(f, ...rotate(x * d, y * d, z * d, f.time * 0.18, 0.45), 0.55));
      }
      for (let bit = 0; bit < 4; bit++) {
        p.beginPath(); p.strokeStyle = palette(f, bit); p.globalAlpha = 0.38 + f.mid * 0.35; p.lineWidth = 1 + f.high * 1.8;
        for (let i = 0; i < 16; i++) if (!(i & (1 << bit))) line(p, vertices[i], vertices[i | (1 << bit)]);
        p.stroke();
      }
      vertices.forEach((v, i) => { p.fillStyle = palette(f, i); p.globalAlpha = 0.6; dot(p, v[0], v[1], 1.4 + f.high * 3); });
    },
  },
  crystal3d: {
    name: 'Kryształ 3D', pack: 'Wymiar 3D',
    hint: 'Wielowarstwowy kryształ wiruje i otwiera się w odpowiedzi na pasma dźwięku.',
    draw(f) {
      const p = f.pen, sides = 10, vertices = [], top = [], bottom = [];
      const r = 0.8 + f.bass * 0.25 + f.punch * 0.18;
      for (let i = 0; i < sides; i++) {
        const a = i * TAU / sides, spike = 1 + energy(f, 10 + i * 10) * 0.4;
        vertices.push(project(f, ...rotate(Math.cos(a) * r * spike, 0, Math.sin(a) * r * spike, f.time * 0.4, 0.5)));
      }
      for (const y of [-1.6 - f.mid * 0.4, 1.6 + f.mid * 0.4]) {
        const v = project(f, ...rotate(0, y, 0, f.time * 0.4, 0.5)); (y < 0 ? top : bottom).push(...v);
      }
      for (let i = 0; i < sides; i++) {
        const a = vertices[i], b = vertices[(i + 1) % sides];
        p.beginPath(); p.moveTo(top[0], top[1]); p.lineTo(a[0], a[1]); p.lineTo(bottom[0], bottom[1]); p.lineTo(b[0], b[1]); p.closePath();
        p.fillStyle = palette(f, i); p.globalAlpha = 0.035 + (i % 3) * 0.025 + f.mid * 0.06; p.fill();
        p.strokeStyle = palette(f, i); p.globalAlpha = 0.25 + f.high * 0.3; p.lineWidth = 1; p.stroke();
      }
      p.globalAlpha = 0.75; p.strokeStyle = f.accent; p.beginPath(); line(p, top, bottom); p.stroke();
    },
  },
  harmonicsphere: {
    name: 'Sfera harmoniczna', pack: 'Wymiar 3D',
    hint: 'Siatka kuli odkształca się przestrzennie pod wpływem widma i basu.',
    draw(f) {
      const p = f.pen;
      for (let row = 1; row < 14; row++) {
        const lat = -Math.PI / 2 + Math.PI * row / 14;
        p.beginPath(); p.strokeStyle = palette(f, row); p.globalAlpha = 0.18 + f.mid * 0.35; p.lineWidth = 0.8 + f.high;
        for (let i = 0; i <= 64; i++) {
          const a = i * TAU / 64, e = energy(f, 4 + (i % 64) * 3);
          const r = 1 + f.bass * 0.22 + e * 0.35 + 0.05 * Math.sin(a * 5 + f.time * 2 + lat * 4);
          const v = project(f, ...rotate(Math.cos(lat) * Math.cos(a) * r, Math.sin(lat) * r, Math.cos(lat) * Math.sin(a) * r, f.time * 0.28, 0.38));
          if (i === 0) p.moveTo(v[0], v[1]); else p.lineTo(v[0], v[1]);
        }
        p.stroke();
      }
      for (let i = 0; i < 18; i++) {
        const a = i * TAU / 18 + f.time * 0.25;
        p.globalAlpha = 0.45 + f.high * 0.4; p.fillStyle = palette(f, i);
        const v = project(f, Math.cos(a) * (1.35 + f.bass * 0.2), Math.sin(a * 3) * 0.15, Math.sin(a) * 1.35);
        dot(p, v[0], v[1], 1.5 + f.high * 2.5);
      }
    },
  },
  spectraltorus: {
    name: 'Torus spektralny', pack: 'Wymiar 3D',
    hint: 'Wirujący przestrzenny pierścień zbudowany z pasm widma.',
    draw(f) {
      const p = f.pen, rings = 40, sides = 14, points = [];
      for (let i = 0; i < rings; i++) {
        const u = i * TAU / rings, amp = energy(f, 3 + i * 5), row = [];
        for (let j = 0; j < sides; j++) {
          const v = j * TAU / sides, tube = 0.27 + amp * 0.24 + f.mid * 0.08;
          row.push(project(f, ...rotate((0.85 + tube * Math.cos(v)) * Math.cos(u), tube * Math.sin(v), (0.85 + tube * Math.cos(v)) * Math.sin(u), f.time * 0.24, 0.85)));
        }
        points.push(row);
      }
      for (let i = 0; i < rings; i++) {
        p.beginPath(); p.strokeStyle = palette(f, i); p.globalAlpha = 0.25 + energy(f, 3 + i * 5) * 0.5; p.lineWidth = 1;
        for (let j = 0; j < sides; j++) { line(p, points[i][j], points[i][(j + 1) % sides]); if (j % 2 === 0) line(p, points[i][j], points[(i + 1) % rings][j]); }
        p.stroke();
      }
    },
  },
  lifetree: {
    name: 'Drzewo życia', pack: 'Żywe struktury',
    hint: 'Rozgałęzione drzewo oddycha muzyką, a jego liście lśnią do rytmu.',
    draw(f) {
      const p = f.pen, size = Math.min(f.w, f.h), wind = Math.sin(f.time * 0.7) * 0.12 + f.mid * 0.12;
      function branch(x, y, length, angle, depth, id) {
        const nx = x + Math.sin(angle) * length, ny = y - Math.cos(angle) * length;
        p.beginPath(); p.moveTo(x, y); p.lineTo(nx, ny); p.strokeStyle = palette(f, depth); p.globalAlpha = 0.25 + depth * 0.07; p.lineWidth = 0.5 + depth * 0.65; p.stroke();
        if (!depth) {
          p.globalAlpha = 0.35 + f.high * 0.5; p.fillStyle = palette(f, id); dot(p, nx, ny, 1 + rand(id) * 2 + f.high * 3); return;
        }
        const spread = 0.43 + f.bass * 0.13 + wind * (depth % 2 ? 1 : -1);
        branch(nx, ny, length * 0.72, angle - spread, depth - 1, id * 2 + 1);
        branch(nx, ny, length * 0.72, angle + spread, depth - 1, id * 2 + 2);
      }
      branch(f.w / 2, f.h * 0.9, size * (0.23 + f.punch * 0.025), 0, 7, 1);
      for (let i = 0; i < 30; i++) {
        p.globalAlpha = 0.15 + f.high * 0.35; p.fillStyle = palette(f, i);
        dot(p, f.w * rand(i + 10), f.h * fract(rand(i + 40) - f.time * 0.03), 0.8 + f.high * 2);
      }
    },
  },
  flowfield: {
    name: 'Pole przepływu', pack: 'Żywe struktury',
    hint: 'Setki cząstek płyną po zakrzywionych liniach pola reagującego na muzykę.',
    draw(f) {
      const p = f.pen, size = Math.min(f.w, f.h);
      for (let i = 0; i < 180; i++) {
        let x = rand(i + 1) * f.w, y = rand(i + 201) * f.h;
        const t = f.time * (0.15 + f.mid * 0.15), phase = rand(i + 500) * TAU;
        p.beginPath(); p.moveTo(x, y); p.strokeStyle = palette(f, i); p.globalAlpha = 0.13 + rand(i + 800) * 0.32 + f.high * 0.15; p.lineWidth = 0.7 + f.bass * 1.2;
        for (let j = 0; j < 7; j++) {
          const a = Math.sin(x / size * 5 + t + phase) * 1.7 + Math.cos(y / size * 6 - t) * 1.5;
          x += Math.cos(a) * size * (0.008 + f.mid * 0.006); y += Math.sin(a) * size * (0.008 + f.mid * 0.006); p.lineTo(x, y);
        }
        p.stroke();
      }
    },
  },
  jellyfish: {
    name: 'Meduza', pack: 'Żywe struktury',
    hint: 'Świecąca meduza pulsuje, a jej macki falują wraz z dźwiękiem.',
    draw(f) {
      const p = f.pen, size = Math.min(f.w, f.h), x = f.w / 2 + Math.sin(f.time * 0.5) * f.w * 0.07, y = f.h * (0.37 + Math.sin(f.time * 0.9) * 0.035);
      const r = size * (0.18 + f.bass * 0.04 + f.punch * 0.03), height = r * (0.7 + f.mid * 0.2);
      for (let i = 0; i < 22; i++) {
        const start = x + (i / 21 * 2 - 1) * r * 0.88;
        p.beginPath(); p.moveTo(start, y); p.strokeStyle = palette(f, i); p.globalAlpha = 0.2 + f.high * 0.35; p.lineWidth = 0.8 + f.mid;
        for (let j = 1; j <= 30; j++) {
          const t = j / 30, drift = Math.sin(f.time * 1.4 + t * 7 + i * 0.7) * r * t * (0.2 + f.mid * 0.25);
          p.lineTo(start + drift + (start - x) * t * 0.18, y + t * size * (0.35 + rand(i) * 0.16));
        }
        p.stroke();
      }
      p.beginPath(); p.moveTo(x - r, y); p.bezierCurveTo(x - r, y - height * 1.6, x + r, y - height * 1.6, x + r, y);
      p.quadraticCurveTo(x, y + r * 0.22, x - r, y); p.closePath();
      const g = p.createRadialGradient(x, y - height * 0.5, 0, x, y - height * 0.5, r);
      g.addColorStop(0, f.accent); g.addColorStop(1, 'transparent'); p.fillStyle = g; p.globalAlpha = 0.24 + f.mid * 0.25; p.fill();
      p.strokeStyle = f.secondary; p.globalAlpha = 0.7; p.lineWidth = 1.5; p.stroke();
    },
  },
  marble: {
    name: 'Płynny marmur', pack: 'Żywe struktury',
    hint: 'Splatające się kolorowe smugi tworzą organiczny, płynny wzór.',
    draw(f) {
      const p = f.pen;
      for (let layer = 0; layer < 32; layer++) {
        p.beginPath(); p.strokeStyle = palette(f, layer); p.globalAlpha = 0.1 + (layer % 5) * 0.03 + f.mid * 0.08; p.lineWidth = 0.8 + f.high * 2;
        for (let i = 0; i <= 90; i++) {
          const t = i / 90, x = f.w * t;
          const base = f.h * (0.15 + layer * 0.022);
          const y = base + f.h * (0.04 + f.bass * 0.05) * Math.sin(t * 8 + f.time * 0.7 + layer * 0.33) + f.h * (0.035 + f.mid * 0.04) * Math.sin(t * 17 - f.time * 0.35 + layer * 0.12);
          if (!i) p.moveTo(x, y); else p.lineTo(x, y);
        }
        p.stroke();
      }
    },
  },
  starflight: {
    name: 'Przelot przez kosmos', pack: 'Kosmiczne podróże',
    hint: 'Gwiezdny lot w perspektywie przyspiesza, gdy rośnie energia basu.',
    draw(f) {
      const p = f.pen, size = Math.min(f.w, f.h);
      for (let i = 0; i < 220; i++) {
        const angle = rand(i + 9) * TAU, distance = 0.25 + rand(i + 70) * 1.5;
        const z = 0.12 + fract(rand(i + 501) - f.time * (0.08 + f.bass * 0.05)) * 1.8;
        const x = Math.cos(angle) * distance * size / z, y = Math.sin(angle) * distance * size / z;
        const tx = f.w / 2 + x, ty = f.h / 2 + y;
        if (tx < -20 || tx > f.w + 20 || ty < -20 || ty > f.h + 20) continue;
        const trail = Math.min(0.16, (0.015 + f.bass * 0.04) / z);
        p.strokeStyle = palette(f, i); p.globalAlpha = Math.min(0.85, 0.12 + (2 - z) * 0.25 + f.high * 0.3); p.lineWidth = 0.7 + (2 - z) * 0.5;
        p.beginPath(); p.moveTo(tx - x * trail, ty - y * trail); p.lineTo(tx, ty); p.stroke();
      }
      p.fillStyle = f.accent; p.globalAlpha = 0.35; dot(p, f.w / 2, f.h / 2, 2 + f.punch * 7);
    },
  },
  portal3d: {
    name: 'Portal przestrzenny', pack: 'Kosmiczne podróże',
    hint: 'Wielowarstwowy tunel wciąga w głąb; pierścienie pulsują do uderzeń.',
    draw(f) {
      const p = f.pen, size = Math.min(f.w, f.h), cx = f.w / 2, cy = f.h / 2;
      for (let ring = 0; ring < 18; ring++) {
        const depth = fract(ring / 18 + f.time * (0.07 + f.bass * 0.025)), radius = size * (0.03 + depth * depth * 0.65 + f.punch * 0.025);
        p.strokeStyle = palette(f, ring); p.globalAlpha = 0.08 + depth * 0.42 + f.high * 0.12; p.lineWidth = 0.8 + depth * (1 + f.mid * 2); p.beginPath();
        for (let i = 0; i <= 48; i++) {
          const a = i * TAU / 48, wave = 1 + 0.12 * Math.sin(a * 6 + f.time * 1.3 + ring * 0.6) + energy(f, 3 + i * 4) * 0.25;
          const x = cx + Math.cos(a + depth * 0.7) * radius * wave, y = cy + Math.sin(a + depth * 0.7) * radius * wave * 0.78;
          if (!i) p.moveTo(x, y); else p.lineTo(x, y);
        }
        p.stroke();
      }
    },
  },
  neural: {
    name: 'Sieć neuronowa', pack: 'Kosmiczne podróże',
    hint: 'Węzły i świetlne impulsy tworzą żywą sieć reagującą na wysokie tony.',
    draw(f) {
      const p = f.pen, points = [], count = 65, limit = Math.min(f.w, f.h) * 0.24;
      for (let i = 0; i < count; i++) {
        const x = f.w * (0.08 + rand(i + 19) * 0.84) + Math.sin(f.time * 0.45 + i) * f.w * 0.025;
        const y = f.h * (0.08 + rand(i + 91) * 0.84) + Math.cos(f.time * 0.35 + i * 1.7) * f.h * 0.025;
        points.push([x, y]);
      }
      for (let i = 0; i < count; i++) {
        for (let j = i + 1; j < count; j++) {
          const dx = points[i][0] - points[j][0], dy = points[i][1] - points[j][1], d = Math.hypot(dx, dy);
          if (d > limit) continue;
          p.strokeStyle = palette(f, i + j); p.globalAlpha = (1 - d / limit) * (0.12 + f.mid * 0.28); p.lineWidth = 0.8;
          p.beginPath(); line(p, points[i], points[j]); p.stroke();
          if ((i * 7 + j) % 7 === 0) {
            const t = fract(f.time * (0.12 + f.high * 0.2) + rand(i * 97 + j));
            p.fillStyle = palette(f, i + j); p.globalAlpha = (1 - d / limit) * (0.3 + f.high * 0.6);
            dot(p, points[i][0] * (1 - t) + points[j][0] * t, points[i][1] * (1 - t) + points[j][1] * t, 1.1 + f.high * 2);
          }
        }
        p.fillStyle = palette(f, i); p.globalAlpha = 0.45 + f.high * 0.4; dot(p, points[i][0], points[i][1], 1.3 + f.bass * 2);
      }
    },
  },
  spectralmandala: {
    name: 'Mandala widma', pack: 'Kosmiczne podróże',
    hint: 'Wielowarstwowa mandala obraca się i rozkwita w rytm częstotliwości.',
    draw(f) {
      const p = f.pen, size = Math.min(f.w, f.h), cx = f.w / 2, cy = f.h / 2;
      for (let ring = 0; ring < 6; ring++) {
        const radius = size * (0.06 + ring * 0.055 + f.bass * 0.02);
        p.beginPath(); p.strokeStyle = palette(f, ring); p.globalAlpha = 0.24 + f.mid * 0.35; p.lineWidth = 0.8 + f.high * 1.4;
        for (let i = 0; i <= 144; i++) {
          const a = i * TAU / 144, e = energy(f, 4 + (i % 24) * 6);
          const r = radius * (1 + 0.16 * Math.cos(a * (6 + ring * 2) + f.time * (ring % 2 ? -0.35 : 0.35)) + e * 0.3);
          const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
          if (!i) p.moveTo(x, y); else p.lineTo(x, y);
        }
        p.stroke();
        for (let i = 0; i < 12; i++) {
          const a = i * TAU / 12 + f.time * 0.1 * (ring % 2 ? -1 : 1);
          p.fillStyle = palette(f, ring + i); p.globalAlpha = 0.3 + f.high * 0.35;
          dot(p, cx + Math.cos(a) * radius, cy + Math.sin(a) * radius, 1 + f.punch * 3 + energy(f, i * 10) * 3);
        }
      }
    },
  },
};
