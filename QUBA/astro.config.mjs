// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// The `base` path is required when publishing to GitHub Pages under a
// sub-path (project sites). For a user/org site (username.github.io) leave it
// as '/'. For a project site use e.g. '/<repo>/QUBA/' or set BASE env var.
const base = process.env.BASE || '/';

// Public site URL (used for canonical links, sitemap and Open Graph).
// Override with SITE_URL env var when deploying, e.g.
//   SITE_URL=https://user.github.io/repo BASE=/repo/QUBA/ npm run build
const site = process.env.SITE_URL || 'https://example.com';

// https://astro.build/config
export default defineConfig({
  site,
  base,
  trailingSlash: 'always',
  build: {
    format: 'directory',
  },
  integrations: [
    sitemap(),
  ],
  // Allow the Astro preview server to be reached from the e2b preview proxy.
  server: { host: true, allowedHosts: true },
  preview: { host: true, allowedHosts: true },
  vite: {
    build: {
      cssCodeSplit: true,
      assetsInlineLimit: 4096,
    },
  },
});
