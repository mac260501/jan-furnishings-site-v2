/** sitemap.xml: every page, at the address its canonical link gives. Add a page here when the site gains one. */
import type { APIRoute } from 'astro';
import { links } from '../content/site';
import { productPages } from '../content/products';

const pages = [links.home, ...productPages.map((p) => `/${p.slug}`), links.contact, links.partners, links.privacy];

export const GET: APIRoute = ({ site }) => {
  const urls = pages.map((p) => `  <url><loc>${new URL(p, site)}</loc></url>`).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(xml, { headers: { 'content-type': 'application/xml; charset=utf-8' } });
};
