import type { APIRoute } from 'astro';
import { BASE } from '../utils';

export const GET: APIRoute = ({ site }) => {
  const origin = site ?? new URL('https://example.com');
  const sitemapPath = `${BASE.replace(/\/$/, '')}/sitemap-index.xml`;
  const sitemapUrl = new URL(sitemapPath, origin).toString();
  const body = `User-agent: *\nAllow: /\n\nSitemap: ${sitemapUrl}\n`;
  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
