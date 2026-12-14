import type { APIRoute } from 'astro';
const base = import.meta.env.BASE_URL;
export const GET: APIRoute = ({ site }) => {
  const origin = site ?? new URL('https://example.com');
  const sitemap = new URL(`${base.replace(/\/$/, '')}/sitemap-index.xml`, origin);
  return new Response(`User-agent: *\nAllow: /\n\nSitemap: ${sitemap}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
