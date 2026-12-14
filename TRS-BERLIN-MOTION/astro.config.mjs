// @ts-check
import { defineConfig } from 'astro/config';

const base = process.env.BASE || '/';
const site = process.env.SITE_URL || 'https://example.com';

export default defineConfig({
  site,
  base,
  trailingSlash: 'always',
  build: { format: 'directory' },
  // Astro uses this config for both dev and preview servers.
  server: { host: true, allowedHosts: true },
});
