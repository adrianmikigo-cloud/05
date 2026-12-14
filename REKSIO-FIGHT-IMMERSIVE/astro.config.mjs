import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

const base = process.env.BASE || '/';
const site = process.env.SITE_URL || 'https://example.com';

export default defineConfig({
  site,
  base,
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [react()],
  server: { host: true, allowedHosts: true },
});
