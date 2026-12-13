/**
 * FRIGHT WORLD — generator plansz (4K brand sheets).
 * Usage:
 *   node build.mjs            -> all pages
 *   node build.mjs p02 p05    -> selected pages
 * Output:
 *   ../plansze/4k/Pxx_slug_4K.jpg     (3840x2160, graded)
 *   ../media/thumbs/Pxx_slug.jpg      (1280 wide preview)
 *   out/svg/Pxx_slug.svg              (source vectors)
 */
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
import * as K from './lib/kit.mjs';
import { PAGES } from './pages/index.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const outSvg = path.join(here, 'out/svg');
const outPng = path.join(here, 'out/png');
const out4k = path.join(here, '../plansze/4k');
const outThumb = path.join(here, '../media/thumbs');
const outSvgPub = path.join(here, '../plansze/svg');
for (const d of [outSvg, outPng, out4k, outThumb, outSvgPub]) fs.mkdirSync(d, { recursive: true });

const only = process.argv.slice(2);
const list = only.length ? PAGES.filter((p) => only.some((o) => p.meta.id.includes(o))) : PAGES;
const report = [];
const t0 = Date.now();

for (const page of list) {
  const { id, num, slug } = page.meta;
  const name = `${id.toUpperCase()}_${slug}`;
  const t = Date.now();
  let svg;
  try {
    svg = page.build();
    if (typeof svg !== 'string') svg = svg.svg;
  } catch (e) {
    console.error(`\n✖ ${name}: ${e.message}\n${e.stack.split('\n').slice(0, 4).join('\n')}`);
    process.exitCode = 1;
    continue;
  }
  const head = svg.slice(0, 400);
  const m = head.match(/width="(\d+)" height="(\d+)"/);
  const w = m ? +m[1] : 3840;
  const h = m ? +m[2] : 2160;
  fs.writeFileSync(path.join(outSvg, `${name}.svg`), svg);
  fs.writeFileSync(path.join(outSvgPub, `${name}.svg`), svg);

  // 4K render
  const png4k = path.join(outPng, `${name}.png`);
  try {
    K.renderPNG(svg, png4k, 3840);
  } catch (e) {
    console.error(`\n✖ render ${name}: ${e.message}`);
    process.exitCode = 1;
    continue;
  }
  // grade + jpeg (4K) — comment is injected as a JPEG COM segment (no re-encode)
  const jpg4k = path.join(out4k, `${name}_4K.jpg`);
  const opts = page.grade || {};
  const comment = `FRIGHT WORLD STUDIO — plansza ${id.toUpperCase()}: ${page.meta.note || slug}. Brand sheet 2026, 3840x2160.`;
  execFileSync('python3', [
    path.join(here, 'lib/grade.py'), png4k, jpg4k,
    String(opts.bloom ?? 0.30), String(opts.grain ?? 4.5), String(opts.vignette ?? 0.34),
    String(opts.q ?? 93), String(opts.sharpen ?? 1.1), String(opts.sat ?? 1.0), String(opts.contrast ?? 1.0), comment,
  ], { stdio: 'pipe' });
  const kb = Math.round(fs.statSync(jpg4k).size / 1024);

  // preview thumb (1280 wide)
  const thumb = path.join(outThumb, `${id.toUpperCase()}_${slug}.jpg`);
  const thumbPng = path.join(outPng, `.thumb-${id}.png`);
  K.renderPNG(svg, thumbPng, 1280);
  execFileSync('python3', [path.join(here, 'lib/grade.py'), thumbPng, thumb, String(opts.bloom ?? 0.25), '3', '0.2', '84', '0.8'], { stdio: 'pipe' });
  fs.unlinkSync(thumbPng);

  const ms = Date.now() - t;
  console.log(`✔ ${name}  ${w}x${h}  ${kb} KB  (${ms} ms)`);
  report.push({ id, num, slug, name, kb, ms, note: page.meta.note || '' });
}

const total = ((Date.now() - t0) / 1000).toFixed(1);
console.log(`\n${list.length} plansz • ${total}s • wyjście: ${path.relative(here, out4k)}/`);
fs.writeFileSync(path.join(here, 'out/report.json'), JSON.stringify(report, null, 2));
