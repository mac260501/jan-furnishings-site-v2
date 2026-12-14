/**
 * The hero posters as responsive image sets: AVIF and WebP, the desktop poster from 700px up and the
 * phone poster below. A hero that will animate opens on the opening poster (prefers-reduced-motion:
 * no-preference); one that will not shows the settled poster. Media queries pick one, so only one is
 * downloaded. Built once per page by ProductPage, which preloads the matching one and hands them to
 * ProductHero.
 */
import { getImage } from 'astro:assets';
import { photo } from '../../content/media';
import type { ProductContent } from '../../content/products';

export const POSTER_PHONE = '(max-width: 699.98px)';
export const POSTER_WIDE = '(min-width: 700px)';
export const MOTION = '(prefers-reduced-motion: no-preference)';
export const STILL = '(prefers-reduced-motion: reduce)';

export async function heroPosters(h: ProductContent['hero']) {
  const desktop = photo(h.posters.desktop.replace(/\.jpg$/, ''));
  const phone = photo(h.posters.phone.replace(/\.jpg$/, ''));
  const openDesktop = photo(h.openPosters.desktop.replace(/\.jpg$/, ''));
  const openPhone = photo(h.openPosters.phone.replace(/\.jpg$/, ''));
  const set = (src: typeof desktop, widths: number[], format: 'avif' | 'webp') => getImage({ src, widths, format });
  return {
    desktop,
    phone,
    wide: { avif: await set(desktop, [960, 1440], 'avif'), webp: await set(desktop, [960, 1440], 'webp') },
    narrow: { avif: await set(phone, [390, 780], 'avif'), webp: await set(phone, [390, 780], 'webp') },
    openWide: { avif: await set(openDesktop, [960, 1440], 'avif'), webp: await set(openDesktop, [960, 1440], 'webp') },
    openNarrow: { avif: await set(openPhone, [390, 780], 'avif'), webp: await set(openPhone, [390, 780], 'webp') },
    fallback: await getImage({ src: desktop, width: 1440, format: 'jpg' }),
  };
}

export type HeroPosters = Awaited<ReturnType<typeof heroPosters>>;
