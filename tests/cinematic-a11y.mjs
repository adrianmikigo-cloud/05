// Accessibility budget for `cinematic/`, checked statically: contrast of every
// text colour, focus etiquette of the modal layers and the poster frame that
// keeps a clip from flashing black before its first frame arrives.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const css = fs.readFileSync('cinematic/cinematic.css', 'utf8');
const app = fs.readFileSync('cinematic/js/app.js', 'utf8');
const slider = fs.readFileSync('cinematic/js/engines/slider-engine.js', 'utf8');
const html = fs.readFileSync('cinematic/index.html', 'utf8');

const BASE = [8, 11, 17]; // --ink, the background of the stage

const luminance = color => {
  const channel = value => {
    const v = value / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const [r, g, b] = color.map(channel);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const parseColor = hex => {
  let value = hex.replace('#', '');
  if (value.length === 3) value = [...value].map(character => character + character).join('');
  return {
    rgb: [parseInt(value.slice(0, 2), 16), parseInt(value.slice(2, 4), 16), parseInt(value.slice(4, 6), 16)],
    alpha: value.length === 8 ? parseInt(value.slice(6, 8), 16) / 255 : 1,
  };
};

const composite = ({ rgb, alpha }, background = BASE) => rgb.map((value, index) => value * alpha + background[index] * (1 - alpha));

const contrastOnBase = color => {
  const foreground = luminance(composite(color));
  const background = luminance(BASE);
  return (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05);
};

// Rules that paint their own light background are judged against that colour
// elsewhere (the skip link and the primary button), so they are skipped here.
const paintsItsOwnBackground = body => /background(-color)?\s*:\s*(#f|#e|var\(--paper\)|var\(--accent\)|rgba\(232)/i.test(body);

test('every muted label still reaches 4.5:1 against the stage', () => {
  const failures = [];
  for (const match of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const [selector, body] = [match[1].trim(), match[2]];
    if (paintsItsOwnBackground(body)) continue;
    for (const color of body.matchAll(/(?<![-\w])color\s*:\s*(#[0-9a-fA-F]{6,8})/g)) {
      const ratio = contrastOnBase(parseColor(color[1]));
      if (ratio < 4.5) failures.push(`${selector.slice(0, 48)} — ${color[1]} is ${ratio.toFixed(2)}:1`);
    }
  }
  assert.deepEqual(failures, [], 'small text on the stage must stay readable');
});

test('light buttons keep their dark ink on a light face', () => {
  const primary = css.match(/\.button-primary\s*\{([^}]*)\}/i)?.[1] || '';
  assert.match(primary, /background\s*:\s*var\(--accent\)/, 'the primary button keeps the accent face');
  const skip = css.match(/\.skip-link\s*\{([^}]*)\}/i)?.[1] || '';
  assert.match(skip, /background\s*:\s*#f0b35b/i);
  assert.match(skip, /color\s*:\s*#101216/i, 'the skip link stays dark on gold');
});

test('modal layers take the background out of the tab order and the screen reader', () => {
  assert.match(app, /function syncModalState\(\)/, 'the app must own the modal state');
  assert.match(app, /region\.setAttribute\('inert', ''\)/, 'background regions must be inert while a layer is open');
  assert.match(app, /#introScreen, #storyScreen/, 'both screens are part of the backdrop list');
  assert.match(app, /const inside = Boolean\(modal\) && \(region === modal \|\| region\.contains\(modal\)\)/, 'a drawer inside the story screen must not inert itself');
  assert.match(app, /function trapTab\(modal, event\)/, 'Tab must be trapped');
  assert.match(app, /modalReturnFocus/, 'closing a layer must return focus to its opener');
  for (const call of ['openDrawer', 'closeDrawer']) {
    const body = app.slice(app.indexOf(`function ${call}(`), app.indexOf(`function ${call}(`) + 700);
    assert.match(body, /syncModalState\(\)/, `${call} must refresh the modal state`);
  }
});

test('the modal layers announce themselves as dialogs', () => {
  for (const id of ['creditsScreen', 'trailerScreen']) {
    const tag = html.match(new RegExp(`<section[^>]*id="${id}"[^>]*>`));
    assert.ok(tag, `${id} must exist`);
    assert.match(tag[0], /role="dialog"/, `${id} needs role=dialog`);
    assert.match(tag[0], /aria-modal="true"/, `${id} needs aria-modal`);
    assert.match(tag[0], /aria-label="/, `${id} needs a name`);
  }
  const chapter = html.match(/<div class="chapter-card"[^>]*>/);
  assert.match(chapter[0], /role="status"/, 'the chapter card is announced, not navigated');
});

test('a clip never flashes black: the still becomes its poster', () => {
  assert.match(slider, /this\.el\.video\.poster = image \|\| ''/, 'the authored still must become the poster frame');
  const video = html.match(/<video[^>]*id="sceneVideo"[^>]*>/)?.[0] || '';
  for (const attribute of ['muted', 'playsinline', 'preload="none"', 'aria-hidden="true"']) {
    assert.ok(video.includes(attribute), `the stage video needs ${attribute}`);
  }
});

test('motion can be limited everywhere the film moves', () => {
  const reduced = css.match(/@media \(prefers-reduced-motion: reduce\)/g) || [];
  assert.ok(reduced.length >= 3, `only ${reduced.length} reduced-motion blocks`);
  assert.match(app, /prefersReducedMotion\(\)/, 'the app must ask before animating');
  assert.match(css, /\.reduced-motion /, 'the in-app switch must have styles of its own');
});
