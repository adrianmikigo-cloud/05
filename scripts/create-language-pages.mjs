import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(fileURLToPath(import.meta.url));
const dist = path.resolve(root, '../dist');
const rootHtml = await readFile(path.join(dist, 'index.html'), 'utf8');

if (!rootHtml.includes('./assets/')) {
  throw new Error('Expected Vite to emit relative ./assets/ URLs in dist/index.html.');
}

// GitHub Pages has no SPA rewrite rule. Ship a static entry point for each
// locale and point it back to the shared app assets one directory above.
const localizedHtml = rootHtml.replaceAll('./assets/', '../assets/');
for (const language of ['en', 'pl', 'de']) {
  const languageDirectory = path.join(dist, language);
  await mkdir(languageDirectory, { recursive: true });
  await writeFile(path.join(languageDirectory, 'index.html'), localizedHtml, 'utf8');
}
