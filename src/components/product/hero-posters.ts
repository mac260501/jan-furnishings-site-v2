/**
 * The hero posters as responsive image sets: AVIF and WebP, the desktop poster from 700px up and the
 * phone poster below. Built once per page by ProductPage, which preloads them in the head and hands them
 * to ProductHero.
 */
import { getImage } from 'astro:assets';
import { photo } from '../../content/media';
import type { ProductContent } from '../../content/products';

export const POSTER_PHONE = '(max-width: 699.98px)';
export const POSTER_WIDE = '(min-width: 700px)';

export async function heroPosters(h: ProductContent['hero']) {
  const desktop = photo(h.posters.desktop.replace(/\.jpg$/, ''));
  const phone = photo(h.posters.phone.replace(/\.jpg$/, ''));
  const set = (src: typeof desktop, widths: number[], format: 'avif' | 'webp') => getImage({ src, widths, format });
  return {
    desktop,
    phone,
    wide: { avif: await set(desktop, [960, 1440], 'avif'), webp: await set(desktop, [960, 1440], 'webp') },
    narrow: { avif: await set(phone, [390, 780], 'avif'), webp: await set(phone, [390, 780], 'webp') },
    fallback: await getImage({ src: desktop, width: 1440, format: 'jpg' }),
  };
}

export type HeroPosters = Awaited<ReturnType<typeof heroPosters>>;
