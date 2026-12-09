// Reveal engine — staggered text entrance that cooperates with narration,
// auto-advance and screen readers.
//
// The words stay in the document from the first frame (opacity is animated with
// CSS), so assistive technology reads the whole line at once, the layout does
// not jump, and "skip" is a single class switch instead of a timer storm.

export const REVEAL = { maxMs: 1650, minStagger: 9, maxStagger: 95, tailMs: 420 };

export function tokenize(text = '') {
  return String(text).trim().split(/\s+/).filter(Boolean);
}

// Turns a word count into a per-word delay capped so a long scene never takes
// longer than maxMs to appear, no matter how much text the author wrote.
export function planReveal(count, { maxMs = REVEAL.maxMs, minStagger = REVEAL.minStagger, maxStagger = REVEAL.maxStagger, tailMs = REVEAL.tailMs } = {}) {
  if (!count || count < 1) return { count: 0, stagger: 0, durationMs: 0 };
  if (count === 1) return { count, stagger: 0, durationMs: tailMs };
  const budget = Math.max(0, maxMs - tailMs);
  const stagger = Math.min(maxStagger, Math.max(minStagger, Math.round(budget / (count - 1))));
  return { count, stagger, durationMs: stagger * (count - 1) + tailMs };
}

export class Reveal {
  constructor({ reducedMotion = () => false, timers = null } = {}) {
    this.reducedMotion = reducedMotion;
    this.timers = timers || {
      set: (fn, ms) => setTimeout(fn, ms),
      clear: id => clearTimeout(id),
    };
    this.el = null;
    this.pending = null;
    this.timer = 0;
    this.words = 0;
  }

  get isTyping() {
    return Boolean(this.pending);
  }

  // Resolves with the number of revealed words once the line is fully visible —
  // either naturally, or because the player skipped it.
  play(el, text, { maxMs } = {}) {
    this.cancel();
    if (!el) return Promise.resolve(0);
    this.el = el;
    const words = tokenize(text);
    this.words = words.length;
    if (!words.length || this.reducedMotion()) {
      el.textContent = text || '';
      el.classList.remove('is-revealing');
      el.classList.add('is-complete');
      el.style.setProperty('--reveal-step', '0ms');
      return Promise.resolve(words.length);
    }

    const plan = planReveal(words.length, maxMs ? { ...REVEAL, maxMs } : REVEAL);
    const doc = el.ownerDocument;
    const fragment = doc.createDocumentFragment();
    words.forEach((word, index) => {
      const span = doc.createElement('span');
      span.className = 'word';
      span.style.setProperty('--i', String(index));
      span.textContent = word;
      fragment.append(span);
      if (index < words.length - 1) fragment.append(doc.createTextNode(' '));
    });

    el.textContent = '';
    el.append(fragment);
    el.style.setProperty('--reveal-step', `${plan.stagger}ms`);
    el.classList.remove('is-complete');
    el.classList.add('is-revealing');

    return new Promise(resolve => {
      const token = {};
      this.pending = { token, resolve };
      this.timer = this.timers.set(() => {
        if (this.pending?.token === token) this.finish();
      }, plan.durationMs);
    });
  }

  finish() {
    if (!this.pending) return;
    const { resolve } = this.pending;
    this.pending = null;
    this.timers.clear(this.timer);
    this.el?.classList.remove('is-revealing');
    this.el?.classList.add('is-complete');
    resolve(this.words);
  }

  cancel() {
    if (!this.pending) return;
    const { resolve } = this.pending;
    this.pending = null;
    this.timers.clear(this.timer);
    resolve(0);
  }
}
