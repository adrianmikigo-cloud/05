// Shared helpers for the QUBA portfolio.
// `import.meta.env.BASE_URL` is injected by Astro and already ends with '/'.
export const BASE = import.meta.env.BASE_URL;

/** Build a public asset URL that respects the configured `base` path. */
export function asset(path: string): string {
  const clean = path.replace(/^\/+/, '');
  return BASE + clean;
}

/** Build an internal route URL respecting the configured `base` path.
 *  Always returns a trailing slash (e.g. route('pl/portfolio') -> '/pl/portfolio/'). */
export function route(path: string): string {
  const clean = path.replace(/^\/+/, '').replace(/\/+$/, '');
  return BASE + clean + '/';
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function classList(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}
