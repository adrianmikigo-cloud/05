// A one-shot reggae "sting" played when a video card is opened, so the page
// feels musical even before YouTube loads (and on networks where the embed is
// blocked). Synthesised, no samples.

let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const Ctor: typeof AudioContext =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = ctx ?? new Ctor();
    void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

export function playSting() {
  const ac = getCtx();
  if (!ac) return;
  const now = ac.currentTime + 0.02;
  const master = ac.createGain();
  master.gain.value = 0.5;
  master.connect(ac.destination);

  const notes = [196.0, 246.94, 293.66]; // G3 B3 D4 — a warm open G-ish lift
  notes.forEach((freq, i) => {
    const osc = ac.createOscillator();
    osc.type = i === 0 ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, now + i * 0.03);
    const g = ac.createGain();
    const t = now + i * 0.05;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.16 / (i + 1), t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
    osc.connect(g).connect(master);
    osc.start(t);
    osc.stop(t + 0.8);
  });

  // soft rim click
  const length = Math.floor(ac.sampleRate * 0.08);
  const buf = ac.createBuffer(1, length, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 2;
  const src = ac.createBufferSource();
  src.buffer = buf;
  const bp = ac.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 2600;
  bp.Q.value = 4;
  const g = ac.createGain();
  g.gain.value = 0.18;
  src.connect(bp).connect(g).connect(master);
  src.start(now + 0.12);
}
