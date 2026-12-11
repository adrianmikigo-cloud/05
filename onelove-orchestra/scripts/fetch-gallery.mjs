// Downloads the band's original gallery photos into public/media/orig/ so the
// built site serves real photographs from its own origin — no CDN dependency,
// works offline and on every network.
//
// Runs in CI on the GitHub Pages workflow (runners have open internet). Locally
// it simply exits quietly when storage.googleapis.com is unreachable; the site
// then keeps the band's remote URLs plus the bundled real photos as fallbacks.
//
// Usage: node scripts/fetch-gallery.mjs [--force]

import { readdir, mkdir, writeFile, readFile, access, rename, stat } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const outDir = join(root, 'public', 'media', 'orig');
const force = process.argv.includes('--force');
// Test hook: point the script at a local mirror (e.g. a tiny static server)
// instead of the band's bucket.
const baseOverride = process.env.GALLERY_SOURCE_BASE;
const source = (url) => (baseOverride ? `${baseOverride}/${url.split('/').pop()}` : url);

// The 17 photographs published in the band's gallery, in page order.
const URLS = [
  'https://storage.googleapis.com/production-domaincom-v1-0-1/201/2049201/P8wQqmMX/702424a953054de796772a286f5cbb0f',
  'https://storage.googleapis.com/production-domaincom-v1-0-1/201/2049201/P8wQqmMX/b056739900214195a63dc7b74b67e321',
  'https://storage.googleapis.com/production-domaincom-v1-0-1/201/2049201/P8wQqmMX/d1edce4664f045aba77e30f10a3729ed',
  'https://storage.googleapis.com/production-domaincom-v1-0-1/201/2049201/P8wQqmMX/f6661ca9477b435fa8bee63abc869258',
  'https://storage.googleapis.com/production-domaincom-v1-0-1/201/2049201/P8wQqmMX/fca746018a924f25b570ceda7b452f32',
  'https://storage.googleapis.com/production-domaincom-v1-0-1/201/2049201/P8wQqmMX/d148e00dc6e84391880be92f62448fc9',
  'https://storage.googleapis.com/production-domaincom-v1-0-0/080/707080/iCSaURXT/c3dc884a880647d099411621fa34683e',
  'https://storage.googleapis.com/production-domaincom-v1-0-0/080/707080/iCSaURXT/87b63a6954ac4a8a86bde6813fc819a5',
  'https://storage.googleapis.com/production-domaincom-v1-0-0/080/707080/iCSaURXT/5341b81aca3d4b9489e3366b7fd229a4',
  'https://storage.googleapis.com/production-domaincom-v1-0-0/080/707080/iCSaURXT/acf8a473f93c4120b13f73b55b7d5767',
  'https://storage.googleapis.com/production-domaincom-v1-0-0/080/707080/iCSaURXT/c548adb9961241459b7c9d0b4134e982',
  'https://storage.googleapis.com/production-domaincom-v1-0-0/080/707080/iCSaURXT/6513e881058942ae966775a7e59f0efa',
  'https://storage.googleapis.com/production-domaincom-v1-0-1/201/2049201/P8wQqmMX/1e0b4b3b5f9d42d3993ec9f7c40fc525',
  'https://storage.googleapis.com/production-domaincom-v1-0-0/080/707080/iCSaURXT/2026b65969584265908f3642bce2f421',
  'https://storage.googleapis.com/production-domaincom-v1-0-0/080/707080/iCSaURXT/03e9ca94211142cd9dc6586496b0384f',
  'https://storage.googleapis.com/production-domaincom-v1-0-1/201/2049201/P8wQqmMX/c734a84582294455b1595bc3d9d0b3bc',
  'https://storage.googleapis.com/production-domaincom-v1-0-0/080/707080/iCSaURXT/9f8169786873498b927c95ef9db10382',
];

const isImage = (buf) =>
  (buf[0] === 0xff && buf[1] === 0xd8) || // JPEG
  buf.slice(0, 8).toString('hex') === '89504e470d0a1a0a' || // PNG
  buf.slice(0, 4).toString('ascii') === 'RIFF'; // WebP

const extensionOf = (buf) => {
  if (buf[0] === 0xff) return 'jpg';
  if (buf.slice(0, 8).toString('hex') === '89504e470d0a1a0a') return 'png';
  return 'webp';
};

async function alreadyDownloaded() {
  try {
    const files = await readdir(outDir);
    return URLS.every((_, i) =>
      files.some((f) => f.startsWith(`photo-${String(i + 1).padStart(2, '0')}.`)),
    );
  } catch {
    return false;
  }
}

// Diagnostics travel with the deployed site (public/media/orig/build-report.json)
// so a build can be inspected from the live URL without runner log access.
const report = { startedAt: new Date().toISOString(), optimiser: null, notes: [], failures: 0 };

let sharp = null;

/**
 * Wix serves some of these photos at 7 MB. Shrink anything heavy to a crisp
 * 2200 px JPEG — the photo wall and the lightbox never need more, and the
 * whole gallery lands around 4 MB.
 */
async function optimise(path, file) {
  if (sharp === null) {
    try {
      sharp = (await import('sharp')).default;
      report.optimiser = `sharp ${sharp.versions.sharp}`;
    } catch (error) {
      sharp = false;
      report.notes.push(`sharp unavailable: ${error.message.split('\n')[0]}`);
    }
  }
  if (!sharp) return;

  const meta = await sharp(path).metadata();
  const tmp = `${path}.tmp.jpg`;
  try {
    await sharp(path)
      .rotate()
      .resize({ width: 2200, height: 2200, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 82, progressive: true, mozjpeg: true })
      .toFile(tmp);
    await rename(tmp, path);
    const { size } = await stat(path);
    console.log(`     optimised ${file} ${meta.width}x${meta.height} → ${(size / 1024).toFixed(0)} KB`);
  } catch (error) {
    report.notes.push(`optimise failed for ${file}: ${error.message.split('\n')[0]}`);
    console.log(`     optimise skipped for ${file} (${error.message.split('\n')[0]})`);
  }
}

async function download(url) {
  const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(45000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 1024 || !isImage(buf)) throw new Error(`not an image (${buf.length} B)`);
  return buf;
}

async function main() {
  if (!force && (await alreadyDownloaded())) {
    console.log('gallery: all 17 originals already present');
    return;
  }

  try {
    await access(join(root, 'public', 'media'));
  } catch {
    await mkdir(join(root, 'public', 'media'), { recursive: true });
  }
  await mkdir(outDir, { recursive: true });

  const manifest = [];
  let failures = 0;

  for (const [index, url] of URLS.entries()) {
    const name = `photo-${String(index + 1).padStart(2, '0')}`;
    try {
      const buf = await download(source(url));
      const file = `${name}.${extensionOf(buf)}`;
      const path = join(outDir, file);
      await writeFile(path, buf);
      await optimise(path, file);
      const bytes = (await readFile(path)).length;
      manifest.push({ file, bytes, source: url });
      console.log(`ok   ${file}  ${(bytes / 1024).toFixed(0)} KB`);
    } catch (error) {
      failures += 1;
      report.failures = failures;
      report.notes.push(`${name}: ${error.message}`);
      console.log(`skip ${name}  (${error.message})`);
    }
  }

  await writeFile(join(outDir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  await writeFile(
    join(outDir, 'build-report.json'),
    `${JSON.stringify({ ...report, downloaded: manifest.length, bytes: manifest.reduce((sum, m) => sum + m.bytes, 0) }, null, 2)}\n`,
  );
  console.log(`gallery: ${manifest.length} downloaded, ${failures} skipped`);
  if (manifest.length === 0) {
    console.log('gallery: bucket unreachable from this network — remote URLs + bundled photos stay in use');
  }
}

await main();
