// Seeded randomness.
//
// The groove is jittered and the melody is generated, but both have to be
// reproducible: the WAV export renders the same bars offline, and it must sound
// like what you just heard. Every random decision therefore comes from a seed,
// never from Math.random().

/** mulberry32 — small, fast, good enough for musical noise. */
export function rng(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Stable pseudo-random value in 0..1 for a tuple of integers.
 * Same inputs → same output, in any browser and in the offline render.
 */
export function noise(seed, a, b = 0, c = 0) {
  let h = (seed ^ Math.imul(a | 0, 0x9e3779b1) ^ Math.imul(b | 0, 0x85ebca6b) ^ Math.imul(c | 0, 0xc2b2ae35)) >>> 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d);
  h ^= h >>> 15;
  h = Math.imul(h, 0x846ca68b);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** A fresh seed for "give me another one" buttons. */
export const newSeed = () => Math.floor(Math.random() * 0xffffff) + 1;
