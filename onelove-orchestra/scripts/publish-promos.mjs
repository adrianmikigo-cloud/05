#!/usr/bin/env node
// Copies the finished promo graphics into the build so they ship with the site
// (and end up in the Pages artifact) at /onelove-orchestra/promos/.
//
// The graphics are rendered locally with `npm run promos` and committed to
// promos/ — rendering them in CI would mean shipping a Chromium build into the
// deploy pipeline for no benefit.

import { cp, mkdir, stat, readdir } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const from = join(root, 'promos');
const to = join(root, 'dist', 'promos');

try {
  const files = await readdir(from);
  const usable = files.filter((f) => /\.(jpe?g|png|html|json|md)$/i.test(f));
  if (usable.length === 0) {
    console.log('promos: nothing to publish');
    process.exit(0);
  }
  await mkdir(to, { recursive: true });
  let bytes = 0;
  for (const file of usable) {
    await cp(join(from, file), join(to, file));
    bytes += (await stat(join(from, file))).size;
  }
  console.log(`promos: ${usable.length} files → dist/promos (${(bytes / 1024 / 1024).toFixed(1)} MB)`);
} catch (error) {
  // Missing promos/ must never break a deploy.
  console.log(`promos: skipped (${error.code ?? error.message})`);
}
