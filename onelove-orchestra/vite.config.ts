import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Exposes the gallery originals that were actually downloaded into
 * public/media/orig/ (see scripts/fetch-gallery.mjs). The UI then serves real
 * local photographs instead of hotlinking the Wix bucket.
 */
function galleryOriginals(): Plugin {
  const virtualId = 'virtual:gallery-originals';
  const resolvedId = `\0${virtualId}`;
  return {
    name: 'gallery-originals',
    resolveId: (id) => (id === virtualId ? resolvedId : null),
    load(id) {
      if (id !== resolvedId) return null;
      const dir = resolve(__dirname, 'public/media/orig');
      const files = existsSync(dir)
        ? readdirSync(dir).filter((f) => /\.(jpe?g|png|webp)$/i.test(f)).sort()
        : [];
      return `export const GALLERY_ORIGINALS = ${JSON.stringify(files)};`;
    },
  };
}

// Relative base keeps the build portable: it works on Vercel (root) and on
// GitHub Pages under /05/onelove-orchestra/ without any per-host config.
export default defineConfig({
  plugins: [react(), galleryOriginals()],
  base: './',
  server: {
    host: '0.0.0.0',
    allowedHosts: true,
  },
});
