/** robots.txt: everything may be crawled. Previews carry noindex instead (BaseLayout), which a crawler must be able to read. */
import type { APIRoute } from 'astro';

export const GET: APIRoute = ({ site }) =>
  new Response(`User-agent: *\nAllow: /\n\nSitemap: ${new URL('/sitemap.xml', site)}\n`, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
