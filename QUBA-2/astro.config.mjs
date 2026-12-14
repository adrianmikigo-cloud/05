// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
const base = process.env.BASE || '/';
const site = process.env.SITE_URL || 'https://example.com';
export default defineConfig({
  site,
  base,
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [sitemap()],
  server: { host: true, allowedHosts: true },
  preview: { host: true, allowedHosts: true },
});
