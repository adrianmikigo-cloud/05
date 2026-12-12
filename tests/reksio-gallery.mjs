// Lightweight interaction test; run with `node tests/reksio-gallery.mjs`.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

function element(properties = {}) {
  return {
    ...properties,
    handlers: {},
    addEventListener(type, fn) { this.handlers[type] = fn; },
    dispatch(type, event = {}) { this.handlers[type]?.({ currentTarget: this, ...event }); },
    setAttribute(name, value) { this[name] = value; },
    focus() { this.focused = true; },
  };
}
const parts = Object.fromEntries(['.viewer-image', '#viewer-title', '.viewer-counter', '.viewer-download', '.viewer-prev', '.viewer-next', '.viewer-close'].map(s => [s, element()]));
const viewer = element({
  querySelector: selector => parts[selector],
  showModal() { this.open = true; },
  close() { this.open = false; this.dispatch('close'); },
});
const links = [0, 1, 2].map(i => element({ href: `grafiki/${i}.png`, querySelector: () => ({ alt: `Grafika ${i}` }) }));
const cards = links.map((link, i) => ({ querySelector: selector => selector === '.card-image' ? link : { textContent: `Tytuł ${i}` } }));
const document = { querySelector: () => viewer, querySelectorAll: () => cards };
runInNewContext(readFileSync('ReksioProms/gallery.js', 'utf8'), { document });
let prevented = false;
links[0].dispatch('click', { button: 0, preventDefault() { prevented = true; } });
assert.equal(prevented, true); assert.equal(viewer.open, true); assert.equal(parts['.viewer-counter'].textContent, '01 / 03');
parts['.viewer-prev'].dispatch('click');
assert.equal(parts['.viewer-image'].src, 'grafiki/2.png'); assert.equal(parts['#viewer-title'].textContent, 'Tytuł 2');
parts['.viewer-next'].dispatch('click'); assert.equal(parts['.viewer-image'].src, 'grafiki/0.png');
viewer.dispatch('keydown', { key: 'ArrowRight', preventDefault() {} });
assert.equal(parts['.viewer-download'].href, 'grafiki/1.png'); assert.equal(parts['.viewer-image'].alt, 'Grafika 1');
parts['.viewer-close'].dispatch('click'); assert.equal(viewer.open, false); assert.equal(links[0].focused, true);
console.log('REKSIO gallery: opening, navigation, wraparound, keyboard, download and close OK');
