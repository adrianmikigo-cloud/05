// Seeded randomness shared by the generators.
//
// Everything that produces repeatable output (beat sheets, prompt variations)
// goes through these, so the same seed and inputs always give the same result.

/** mulberry32 — small, fast, and good enough for text selection. */
export function rng(seed) {
  let a = Number(seed) >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pick(random, list) {
  if (!list?.length) return undefined;
  return list[Math.floor(random() * list.length) % list.length];
}

export function shuffle(random, list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function newSeed() {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  return bytes.reduce((acc, b) => acc * 256 + b, 0) % 1_000_000;
}
