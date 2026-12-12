// Additional, bounded Canvas 2D effects. Everything is drawn with transparency
// so uploaded photographs and videos remain visible beneath the visualisation.
const TAU = Math.PI * 2;
const fract = n => n - Math.floor(n);
const noise = n => fract(Math.sin(n * 127.1 + 311.7) * 43758.5453);
const color = (frame, i) => [frame.accent, frame.secondary, frame.third][i % 3];
const circle = (p, x, y, r) => { p.beginPath(); p.arc(x, y, Math.max(0, r), 0, TAU); };

export const EXTRA_EFFECTS = {
  galaxy: {
    name: 'Galaktyka', pack: 'Kosmos',
    hint: 'Spiralne ramiona i gwiazdy wirują szybciej wraz z basem.',
    draw(f) {
      const { pen: p, w, h, bass, high, time } = f, size = Math.min(w, h);
      const x = w / 2, y = h / 2;
      for (let i = 0; i < 240; i++) {
        const arm = i % 3, d = 0.08 + 0.42 * noise(i + 3);
        const a = arm * TAU / 3 + d * 12 + time * (0.1 + bass * 0.12);
        const spread = (noise(i + 290) - 0.5) * size * d * 0.34;
        p.globalAlpha = 0.24 + noise(i + 80) * 0.62;
        p.fillStyle = color(f, arm);
        circle(p, x + Math.cos(a) * d * size + spread, y + Math.sin(a) * d * size * 0.68 + spread, 0.7 + noise(i + 60) * 1.7 + high * 1.6);
        p.fill();
      }
      const halo = p.createRadialGradient(x, y, 0, x, y, size * 0.14);
      halo.addColorStop(0, f.accent); halo.addColorStop(1, 'transparent');
      p.globalAlpha = 0.5 + bass * 0.3; p.fillStyle = halo; circle(p, x, y, size * 0.14); p.fill();
    },
  },
  eclipse: {
    name: 'Zaćmienie', pack: 'Kosmos',
    hint: 'Świetlista korona pulsuje z basem, a promienie odpowiadają na wysokie tony.',
    draw(f) {
      const { pen: p, w, h, bass, high, punch, time } = f;
      const x = w / 2, y = h / 2, r = Math.min(w, h) * (0.20 + bass * 0.035 + punch * 0.025);
      for (let i = 0; i < 96; i++) {
        const a = i * TAU / 96 + time * 0.06;
        const len = r * (0.22 + noise(i + 8) * 0.42 + high * 0.7);
        p.globalAlpha = 0.17 + noise(i + 15) * 0.45; p.strokeStyle = color(f, i); p.lineWidth = 1 + high * 2;
        p.beginPath(); p.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); p.lineTo(x + Math.cos(a) * (r + len), y + Math.sin(a) * (r + len)); p.stroke();
      }
      for (let i = 4; i >= 0; i--) {
        p.globalAlpha = 0.12 + (4 - i) * 0.12; p.strokeStyle = color(f, i); p.lineWidth = 2 + i * 3;
        circle(p, x, y, r + i * 4); p.stroke();
      }
    },
  },
  meteor: {
    name: 'Deszcz meteorów', pack: 'Kosmos',
    hint: 'Ukośne smugi przecinają gwiezdne niebo; wysokie dźwięki dodają iskier.',
    draw(f) {
      const { pen: p, w, h, time, high, bass } = f;
      for (let i = 0; i < 80; i++) {
        const x = noise(i + 1) * w, y = noise(i + 91) * h;
        p.globalAlpha = 0.12 + 0.4 * (0.5 + 0.5 * Math.sin(time * (1 + noise(i)) + i));
        p.fillStyle = color(f, i); circle(p, x, y, 0.6 + high); p.fill();
      }
      for (let i = 0; i < 12; i++) {
        const travel = fract(time * (0.1 + noise(i + 2) * 0.1 + bass * 0.05) + noise(i + 40));
        const x = (noise(i + 70) * 1.4 - 0.2 + travel * 0.45) * w;
        const y = (travel * 1.4 - 0.2) * h, len = (0.07 + noise(i + 4) * 0.09 + high * 0.1) * Math.min(w, h);
        p.strokeStyle = color(f, i); p.globalAlpha = 0.3 + high * 0.4; p.lineWidth = 1 + high * 2;
        p.beginPath(); p.moveTo(x - len * 0.6, y - len); p.lineTo(x, y); p.stroke();
      }
    },
  },
  nebula: {
    name: 'Mgławica', pack: 'Kosmos',
    hint: 'Półprzezroczyste obłoki rozkwitają wraz z akordami.',
    draw(f) {
      const { pen: p, w, h, bass, mid, high, time } = f, size = Math.min(w, h);
      for (let i = 0; i < 12; i++) {
        const x = w * (0.5 + 0.24 * Math.sin(i * 2.4 + time * 0.12));
        const y = h * (0.5 + 0.25 * Math.cos(i * 1.6 - time * 0.1));
        const r = size * (0.12 + noise(i + 9) * 0.12 + mid * 0.10 + bass * 0.04);
        const g = p.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, color(f, i)); g.addColorStop(1, 'transparent');
        p.globalAlpha = 0.07 + mid * 0.07; p.fillStyle = g; circle(p, x, y, r); p.fill();
      }
      for (let i = 0; i < 50; i++) {
        p.globalAlpha = 0.2 + 0.4 * noise(i + 22); p.fillStyle = color(f, i);
        circle(p, noise(i + 11) * w, noise(i + 71) * h, 0.6 + high * 1.5); p.fill();
      }
    },
  },
  neoncity: {
    name: 'Neonowe miasto', pack: 'Neon i rytm',
    hint: 'Światła wieżowców migają do rytmu, a bas porusza horyzontem.',
    draw(f) {
      const { pen: p, w, h, bass, high, time } = f, base = h * 0.8;
      p.lineWidth = 1.3;
      for (let i = 0; i < 24; i++) {
        const bw = w / 22, x = i * bw - bw, bh = h * (0.12 + noise(i + 5) * 0.4 + bass * 0.04);
        p.strokeStyle = color(f, i); p.globalAlpha = 0.4; p.strokeRect(x, base - bh, bw * 0.83, bh);
        for (let j = 0; j < 5; j++) for (let k = 0; k < 3; k++) {
          p.globalAlpha = 0.1 + noise(i * 23 + j * 5 + k + Math.floor(time * 2)) * (0.25 + high * 0.5);
          p.fillStyle = color(f, i + j); p.fillRect(x + bw * (0.14 + k * 0.2), base - bh + (j + 0.7) * bh / 6, Math.max(1, bw * 0.08), 2);
        }
      }
      p.strokeStyle = f.accent; p.globalAlpha = 0.55; p.beginPath(); p.moveTo(0, base); p.lineTo(w, base); p.stroke();
    },
  },
  laser: {
    name: 'Lasery', pack: 'Neon i rytm',
    hint: 'Ruchome wiązki przecinają scenę, reagując na bas i perkusję.',
    draw(f) {
      const { pen: p, w, h, time, bass, high, punch } = f;
      for (let i = 0; i < 14; i++) {
        const startX = i % 2 ? w * 0.08 : w * 0.92;
        const endX = w * (0.5 + 0.55 * Math.sin(time * (0.3 + i * 0.015) + i));
        p.strokeStyle = color(f, i); p.globalAlpha = 0.12 + bass * 0.2 + punch * 0.16; p.lineWidth = 1 + high * 2;
        p.beginPath(); p.moveTo(startX, h * 0.92); p.lineTo(endX, h * 0.05); p.stroke();
      }
    },
  },
  fractal: {
    name: 'Fraktal', pack: 'Neon i rytm',
    hint: 'Geometryczna rozeta obraca się i rozrasta w takt muzyki.',
    draw(f) {
      const { pen: p, w, h, time, bass, mid } = f, r = Math.min(w, h) * (0.2 + bass * 0.07);
      const cx = w / 2, cy = h / 2;
      for (let ring = 0; ring < 5; ring++) {
        const radius = r * (0.4 + ring * 0.32);
        p.strokeStyle = color(f, ring); p.globalAlpha = 0.28 + mid * 0.4; p.lineWidth = 1.1 + bass;
        for (let j = 0; j < 8; j++) {
          const a = j * TAU / 8 + time * (ring % 2 ? -0.12 : 0.12);
          const x = cx + Math.cos(a) * radius, y = cy + Math.sin(a) * radius;
          circle(p, x, y, radius * 0.38); p.stroke();
        }
      }
    },
  },
  disco: {
    name: 'Dyskoteka', pack: 'Neon i rytm',
    hint: 'Pulsująca kula i refleksy migają w rytm muzyki.',
    draw(f) {
      const { pen: p, w, h, time, bass, high } = f, x = w / 2, y = h * 0.42, r = Math.min(w, h) * (0.15 + bass * 0.04);
      for (let row = -4; row <= 4; row++) {
        const yy = row / 5, maxX = Math.sqrt(1 - yy * yy);
        for (let col = -5; col <= 5; col++) {
          const xx = col / 6;
          if (Math.abs(xx) > maxX) continue;
          const flash = 0.5 + 0.5 * Math.sin(time * 2 + row * 2 + col * 1.4);
          p.fillStyle = color(f, Math.abs(row + col)); p.globalAlpha = 0.18 + flash * (0.35 + high * 0.3);
          p.fillRect(x + xx * r - r * 0.07, y + yy * r - r * 0.07, r * 0.13, r * 0.13);
        }
      }
      for (let i = 0; i < 35; i++) {
        const a = noise(i + 3) * TAU + time * 0.12, d = r * (1.5 + noise(i + 55) * 2.5);
        p.globalAlpha = 0.2 + high * 0.5; p.fillStyle = color(f, i);
        circle(p, x + Math.cos(a) * d, y + Math.sin(a) * d, 1 + noise(i + 99) * 2); p.fill();
      }
    },
  },
  flames: {
    name: 'Płomienie', pack: 'Żywioły',
    hint: 'Języki ognia tańczą pod wpływem basu i uderzeń.',
    draw(f) {
      const { pen: p, w, h, time, bass, punch } = f;
      for (let i = 0; i < 30; i++) {
        const x = w * (i + 0.5) / 30, width = w / 30 * (1.2 + noise(i) * 0.5);
        const height = h * (0.12 + noise(i + 19) * 0.22 + bass * 0.3 + punch * 0.13);
        const bend = Math.sin(time * (1.2 + noise(i)) + i) * width * 1.4;
        p.fillStyle = color(f, i); p.globalAlpha = 0.13 + noise(i + 4) * 0.16;
        p.beginPath(); p.moveTo(x - width, h); p.quadraticCurveTo(x - width, h - height * 0.55, x + bend, h - height);
        p.quadraticCurveTo(x + width + bend * 0.5, h - height * 0.45, x + width, h); p.closePath(); p.fill();
      }
    },
  },
  rain: {
    name: 'Deszcz', pack: 'Żywioły',
    hint: 'Świetliste krople przyspieszają przy mocniejszym rytmie.',
    draw(f) {
      const { pen: p, w, h, time, high, bass } = f;
      for (let i = 0; i < 120; i++) {
        const x = noise(i + 12) * w, y = fract(noise(i + 75) + time * (0.12 + noise(i + 19) * 0.2 + bass * 0.08)) * h;
        const len = h * (0.02 + noise(i + 30) * 0.05 + high * 0.06);
        p.strokeStyle = color(f, i); p.globalAlpha = 0.12 + noise(i + 8) * 0.4; p.lineWidth = 0.8 + high;
        p.beginPath(); p.moveTo(x, y); p.lineTo(x - len * 0.15, y + len); p.stroke();
      }
    },
  },
  water: {
    name: 'Woda', pack: 'Żywioły',
    hint: 'Warstwy fal unoszą się i falują wraz z melodią.',
    draw(f) {
      const { pen: p, w, h, time, bass, mid, high } = f;
      for (let layer = 0; layer < 10; layer++) {
        p.strokeStyle = color(f, layer); p.globalAlpha = 0.16 + layer * 0.035; p.lineWidth = 1 + high * 1.5; p.beginPath();
        for (let i = 0; i <= 100; i++) {
          const x = w * i / 100;
          const y = h * (0.2 + layer * 0.065) + Math.sin(i * 0.12 + time * 0.9 + layer * 0.8) * h * (0.012 + mid * 0.025 + bass * 0.02) + Math.sin(i * 0.045 - time * 0.5) * h * 0.02;
          if (i === 0) p.moveTo(x, y); else p.lineTo(x, y);
        }
        p.stroke();
      }
    },
  },
  leaves: {
    name: 'Liście na wietrze', pack: 'Żywioły',
    hint: 'Kolorowe liście unoszą się na wietrze i przyspieszają z muzyką.',
    draw(f) {
      const { pen: p, w, h, time, mid, high } = f;
      for (let i = 0; i < 45; i++) {
        const x = fract(noise(i + 80) + time * (0.02 + noise(i + 9) * 0.035 + mid * 0.025)) * w;
        const y = fract(noise(i + 30) + time * (0.035 + noise(i + 2) * 0.04)) * h;
        const r = Math.min(w, h) * (0.008 + noise(i + 7) * 0.012 + high * 0.008);
        p.save(); p.translate(x, y); p.rotate(time * (0.4 + noise(i)) + i); p.fillStyle = color(f, i); p.globalAlpha = 0.3 + noise(i + 14) * 0.45;
        p.beginPath(); p.moveTo(-r, 0); p.quadraticCurveTo(0, -r * 1.5, r, 0); p.quadraticCurveTo(0, r * 1.5, -r, 0); p.fill(); p.restore();
      }
    },
  },
};
